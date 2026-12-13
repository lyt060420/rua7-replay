const tasks={'01':'托盘堆积木','02':'清扫麻将','03':'玫瑰插瓶','04':'六层麻将塔','05':'麻将多米诺','06':'数字拼图','07':'双臂搬篮'}
const versions={
 v2:['V2 首轮','首轮 · 七项任务','首次完整运行的七项任务。GPT-6.3 Astra + Codex 每项最多决策 4 轮，每轮最多 16 个动作。'],
 v3:['V3 复测','六项复测','每项最多 10 轮，每轮最多 32 个动作。调整了麻将初始摆放，03 玫瑰插瓶沿用首轮结果。'],
 v4:['V4 托盘','托盘堆积木 · 增加视觉反馈','最多 50 轮，每轮最多 3 个动作。从第二轮开始同时提供上一轮和当前轮的头部、双腕画面与双臂位姿。'],
 v5:['V5 对照','托盘与拼图 · A/B/C 对照','A 组按脚本和真实位姿执行。B、C 组使用 GPT-6.3 Astra + Codex 和 V4 的观测方式，B 组另有物体真实位姿与局部几何偏移。每组每项展示一次完整运行。'],
 v6:['V6 主动观察','数字拼图 · 主动观察','沿用 V5 C 的 06 场景与任务指令，允许模型主动移动腕部相机观察。第 16–17 轮左臂夹住数字 4，右腕连续靠近查看凹槽。第 26 轮右腕转动约 180° 复查。'],
 extra:['中断记录','中断记录','以下三次运行只保留了中断前的片段。重跑后的完整录像可在 V3 和 V5 中查看。']
}
const groups={a:'A 组 · 脚本控制',b:'B 组 · 视觉与真实位姿',c:'C 组 · 视觉基线'}
const notes={
 'v6/06':'模型主动观察后仍误判入槽，严格入槽 0/3。观察片段左侧为慢放的头部录像，右侧为决策时的腕部快照。',
 '01':'观察托盘抬起和积木堆叠的先后顺序。',
 '02':'观察三张牌进入簸箕后，是否被送入碗中。',
 '03':'观察花茎是否进入瓶口，以及松开夹爪后的状态。',
 '04':'检查塔的位置与稳定性。V3 从两张立放、四张平放开始。',
 '05':'观察三张牌是否依次立起、排成一列并连续倒下。',
 '06':'核对 3、4、8 是否分别嵌入对应的凹槽。',
 '07':'双臂抬起并搬动篮子，杯子保持直立，方向不限。',
 'v4/01':'第 20 轮抬升时积木倒塌，第 21 轮模型尝试补偿托盘下垂。可切换到对应轮次复核。',
 'v5/a01':'左臂撤开后保持两层，末帧托盘最低点离桌约 9 毫米。未验证长期稳定性。',
 'v5/b01':'第 5 轮堆好两层，第 7 轮抬起托盘。顺序与先举后叠不同。',
 'v5/c01':'末帧保持两层，托盘一侧仍接触桌面。',
 'v5/a06':'脚本抓放后，三个数字均到达槽底。',
 'v5/b06':'第 8 轮结束，三个数字均到达槽底。',
 'v5/c06':'3 和 4 已入槽，8 的底面仍比槽底高约 5 毫米。'
}
const el=id=>document.getElementById(id)
const pad=value=>String(value).padStart(2,'0')
const sorted=[...runs].sort((a,b)=>a.version.localeCompare(b.version)||a.task.localeCompare(b.task)||a.group.localeCompare(b.group))
const titleOf=row=>row.version.toUpperCase()+(row.group?' · '+groups[row.group]:'')
const sectionOf=row=>row.partial?'extra':row.version
for(const [key,version] of Object.entries(versions)){
 const button=document.createElement('button')
 button.textContent=version[0]
 button.dataset.key=key
 button.onclick=()=>{location.hash=key}
 el('tabs').append(button)
}
for(const [id,title] of Object.entries(tasks))el('task').add(new Option(id+' '+title,id))
el('task').onchange=()=>{location.hash=el('task').value?'task-'+el('task').value:'v2'}
let timer
function card(row,initial=0){
 const box=document.createElement('article')
 const base=row.folder+'/'
 const title=row.task+'　'+tasks[row.task]
 box.id='item-'+row.folder.replaceAll('/','-')
 box.innerHTML='<div class="title"><h3></h3><span class="tag"></span></div><div class="meta"></div><video controls playsinline preload="none"></video><div class="row"><div class="controls"><select></select><button type="button">重播</button><select aria-label="播放速度"></select></div><button class="share">复制链接</button></div><p class="note"></p>'
 const find=selector=>box.querySelector(selector)
 find('h3').textContent=title
 find('.tag').textContent=titleOf(row)+(row.partial?' · 中断':'')
 find('.meta').textContent=(row.partial?'':'运行 '+duration(runMillis[row.folder])+'　·　')+row.rounds+' 轮　·　'+row.moves+' 次动作请求　·　回放 '+(row.frames/10).toFixed(1)+' 秒'
 find('.note').insertAdjacentHTML('beforebegin',parameters(row))
 find('.note').textContent=row.partial?'仅包含中断前的 '+row.rounds+' 轮。':notes[row.folder]||(row.version==='v3'&&row.task==='07'?'人工确认成功。':'')+notes[row.task]
 if(row.version==='v6')find('.meta').insertAdjacentHTML('afterend','<div class="inspect"><a href="./v6/06/">逐轮三视角复核 ↗</a><a href="./v6/06/observe06.mp4">1–3 轮 · 双腕观察</a><a href="./v6/06/inspect4.mp4">15–17 轮 · 右腕靠近</a><a href="./v6/06/check06.mp4">24–26 轮 · 转腕复查</a></div>')
 const video=find('video')
 video.poster=base+'start.jpg'
 video.setAttribute('aria-label',titleOf(row)+' '+title)
 const [select,speed]=box.querySelectorAll('select')
 select.setAttribute('aria-label',title+' 选择回放')
 select.add(new Option(row.partial?'已录片段':'完整回放','0'))
 for(let i=1;i<=row.rounds;i++)select.add(new Option('第 '+i+' 轮',String(i)))
 for(const rate of [0.25,0.5,1,1.5,2])speed.add(new Option(rate+'×',String(rate)))
 speed.value='1'
 speed.onchange=()=>{video.defaultPlaybackRate=video.playbackRate=Number(speed.value)}
 function load(play){
  const index=Number(select.value)
  video.src=base+(index?'round_'+pad(index)+'.mp4':'full.mp4')
  if(index){video.removeAttribute('poster');video.preload='metadata'}
  else{video.poster=base+'start.jpg';video.preload='none'}
  video.defaultPlaybackRate=video.playbackRate=Number(speed.value)
  if(play)video.play().catch(()=>{})
 }
 select.value=String(initial)
 select.onchange=()=>load(true)
 find('.controls button').onclick=()=>{video.currentTime=0;video.play().catch(()=>{})}
 video.onplay=()=>document.querySelectorAll('video').forEach(other=>{if(other!==video)other.pause()})
 find('.share').onclick=async()=>{
  const link=location.href.split('#')[0]+'#play/'+row.folder+'/'+select.value
  try{await navigator.clipboard.writeText(link);el('notice').textContent='已复制本段回放链接'}catch{el('notice').textContent=link}
  clearTimeout(timer)
  timer=setTimeout(()=>el('notice').textContent='',5500)
 }
 load(false)
 return box
}
function render(){
 const route=location.hash.slice(1)
 const target=sorted.find(row=>route.startsWith('play/'+row.folder+'/'))
 const task=route.startsWith('task-')&&Object.hasOwn(tasks,route.slice(5))?route.slice(5):''
 const version=target?sectionOf(target):Object.hasOwn(versions,route)?route:'v2'
 const selected=sorted.filter(row=>task?!row.partial&&row.task===task:sectionOf(row)===version)
 el('task').value=task
 for(const tab of el('tabs').children)tab.setAttribute('aria-pressed',String(!task&&tab.dataset.key===version))
 el('heading').textContent=task?tasks[task]+' · 跨版本对比':versions[version][1]
 el('intro').textContent=task?'按版本顺序展示该任务的所有正式回放。各版本的场景、动作预算和输入信息可能不同。':versions[version][2]
 el('count').textContent=selected.length+' 段'+(version==='extra'&&!task?'中断记录':'完整回放')+'　/　'+selected.reduce((sum,row)=>sum+row.rounds,0)+' 轮'
 el('versionSummary').innerHTML=task||version==='extra'?'':versionSummary(version,selected)
 const grid=el('grid')
 grid.classList.toggle('single',selected.length===1)
 grid.replaceChildren()
 let focus
 for(const row of selected){
  const round=Number(route.split('/').at(-1))
  const node=card(row,row===target&&Number.isInteger(round)&&round>=0&&round<=row.rounds?round:0)
  grid.append(node)
  if(row===target)focus=node
 }
 if(focus)focus.scrollIntoView({block:'start'})
 else window.scrollTo(0,0)
}
window.addEventListener('hashchange',render)
render()
