const runMillis={"v6/06":832949,"v2/01":244985,"v2/02":304858,"v2/03":215236,"v2/04":386024,"v2/05":369500,"v2/06":250296,"v2/07":160140,"v5/a01":204727,"v5/a06":183812,"v5/b01":240509,"v5/b06":239953,"v5/c01":1115140,"v5/c06":832580,"v4/01":1196476,"01":461992,"02":392155,"04":525076,"05":496616,"06":639616,"07":212538}
const elapsedMillis={"v6":832949,"v2":2002970,"v3":4942827,"v4":1196476,"v5":1350342,"a":204727,"b":241519,"c":1115140}
function duration(ms){
 const seconds=Math.round(ms/1000)
 return Math.floor(seconds/60)+' 分 '+String(seconds%60).padStart(2,'0')+' 秒'
}
function versionSummary(version,rows){
 const multi=version==='v5'
 const sets=multi?['a','b','c'].map(group=>rows.filter(row=>row.group===group)):[rows]
 const [maxRounds,maxActions,steps]=limits[version]
 const history=version==='v4'||version==='v6'||multi
 const model='GPT-6.3 Astra + Codex · 推理强度 medium'
 const size=sets.length
 const sum=(list,fn)=>list.reduce((total,item)=>total+fn(item),0)
 const millis=list=>sum(list,r=>runMillis[r.folder])
 const lines=[]
 function add(title,values,kind=''){
  const data=Array.isArray(values)?values.map(value=>'<td>'+value+'</td>').join(''):'<td colspan="'+size+'">'+values+'</td>'
  lines.push('<tr class="'+kind+'"><th scope="row">'+title+'</th>'+data+'</tr>')
 }
 const vision=history?'首轮 3 张，之后每轮 6 张，包含上一轮与当前轮画面。':'每轮输入当前 3 张画面，无历史图像。'
 const state='相机内外参、桌面高度、'+(history?'前后两轮':'当前')+'双臂末端位姿与夹爪状态、上一轮执行反馈及最近两轮动作计划。'
 const commands='输出 JSON，含动作意图 intent 和动作序列 moves。空序列表示停止。'
 add('控制方式',multi?['人工脚本，不调用模型',model,model]:model)
 add('任务与视觉输入',multi?['按脚本执行，摄像头仅作记录。','英文任务指令。'+vision,'英文任务指令。'+vision]:'英文任务指令。'+vision)
 add('状态与历史',multi?['脚本根据仿真实测位姿设计。',state,state]:state)
 add('物体真实位姿',multi?['可读取目标物体位姿。','提供物体底面中心坐标、旋转四元数及把手、盘面或槽位的局部偏移。','不提供物体位姿。']:'不提供物体坐标或旋转姿态。')
 if(version==='v6'){
  add('任务指令',goals['06'][0]+'<br>'+goals['06'][1])
  add('主动观察','系统允许任一机械臂通过普通动作移动腕部相机。模型自行决定是否观察、观察位置和时机，无预设观察轨迹。<details><summary>查看系统指令原文</summary><pre lang="en">'+inspectionSystem+'</pre></details>')
 }
 add('决策输出',multi?['脚本直接下发动作序列。',commands,commands]:commands)
 add('动作预算',maxRounds+' 轮 × 每轮最多 '+maxActions+' 个动作，每项最多 '+maxRounds*maxActions+' 个动作。双臂同步计一次。')
 add('执行与反馈','move_eef 控制左右臂的绝对位置、俯仰、横滚、偏航和夹爪。每组动作结束后重新观测，运动规划失败会提前结束本轮。')
 add('仿真与相机','RoboDojo · Isaac Sim · ARX X5 双臂。物理步长 4 ms，每项步数上限 '+steps.toLocaleString('en-US')+'。头部与双腕 RGB 图像 640 × 480，不输入深度图。')
 add('动作范围','世界坐标（米）X −0.55 至 0.55，Y −0.46 至 0.35，Z 0.773 至 1.18，桌面高度 0.765。俯仰和横滚 ±90°，偏航 ±180°，夹爪 0 关闭、1 全开。')
 add('运行结果',sets.map(list=>list.length+' 项 · '+sum(list,r=>r.rounds)+' 轮 · '+sum(list,r=>r.moves)+' 次动作请求，其中 '+sum(list,r=>rejected[r.folder])+' 次未执行'))
 if(version==='v6'){
  add('停止与复核','第 27 次决策返回空动作。模型判断三个数字均已入槽，离线测量显示 3、4、8 分别高出槽底 5.00、4.77、5.00 毫米，严格入槽 0/3。')
  add('记录核对','27 次请求的图片与存档一致，43 条控制指令与模型输出相符。物体位姿只用于离线复核。')
  add('首次请求至结束','12 分 59 秒，未计入仿真启动。','timing')
 }
 add('录像输出',sets.map(list=>list.length+' 段完整回放 + '+sum(list,r=>r.rounds)+' 段分轮录像。完整回放合计 '+(sum(list,r=>r.frames)/10).toFixed(1)+' 秒（10 FPS）。'))
 add('单项平均耗时',sets.map(list=>duration(millis(list)/list.length)),'timing')
 add('任务耗时合计',sets.map(list=>duration(millis(list))),'timing')
 add('首项启动至末项结束',sets.map(list=>duration(elapsedMillis[multi?list[0].group:version])),'timing')
 if(multi)add('三组合计','6 次运行累计 '+duration(millis(rows))+'，从首项启动到末项结束共 '+duration(elapsedMillis.v5)+'。A 组两项并行完成后，B、C 两组共四项并行。','timing')
 for(const id of [...new Set(rows.map(row=>row.task))]){
  add(id+' '+tasks[id],sets.map(list=>{
   const run=list.find(r=>r.task===id)
   return '<b>'+duration(runMillis[run.folder])+'</b> · '+run.rounds+' 轮 · '+run.moves+' 次动作请求'
  }),'taskTime')
 }
 const labels=multi?['A 组 · 脚本','B 组 · 视觉与真实位姿','C 组 · 视觉基线']:[version.toUpperCase()+' 实验配置与实测数据']
 const note={v6:'V6 单次运行，共 26 轮动作和 1 次停止决策。',v2:'七项串行运行，首尾时长包含任务切换间隔。',v3:'首尾时长含 05 中断及恢复前的等待，任务耗时合计只统计六次正式运行。',v4:'单项耗时包含 43 轮动作执行及末次停止决策。',v5:'各组仅各运行一次 01、06，首次中断的脚本记录未计入。'}[version]
 return '<div class="table-scroll" tabindex="0" role="region" aria-label="实验汇总"><table class="run-table'+(multi?' compare':'')+'"><caption>'+version.toUpperCase()+' · 输入、输出、参数与耗时</caption><thead><tr><th scope="col">项目</th>'+labels.map(title=>'<th scope="col">'+title+'</th>').join('')+'</tr></thead><tbody>'+lines.join('')+'</tbody></table></div><p class="footnote">耗时按仿真日志起止时间估算，含启动、模型与接口等待（如有）和动作执行，不含后期视频归档。先汇总再四舍五入到秒。'+note+'</p>'
}
