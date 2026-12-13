const goals={
 '01':['Hold the tray above the table and stack two blocks on it.','将托盘举在桌面上方，在托盘上叠放两块积木。'],
 '02':['Use the brush and dustpan to sweep the three tiles and pour them into the bowl.','用扫帚和簸箕清扫三张麻将牌，再将它们倒入碗中。'],
 '03':['Insert the stem of the rose into the vase and release it.','把玫瑰花茎插入花瓶，然后松开夹爪。'],
 '04':['Stack the six loose mahjong tiles flat into one stable tower.','将六张散放的麻将牌平叠成一座稳固的塔。'],
 '05':['Stand the three tiles on edge in a domino line and topple them in sequence.','将三张麻将牌立起来排成一列，再让它们像多米诺骨牌一样依次倒下。'],
 '06':['Fit digits 3, 4 and 8 into their corresponding recesses.','将数字 3、4、8 嵌入各自对应的凹槽。'],
 '07':['Use both arms to lift and relocate the basket while keeping the cup upright inside.','用双臂抬起篮子并移到另一处，保持篮内的杯子直立。']
}
const limits={v6:[80,3,40000,'80'],v2:[4,16,6000,'four'],v3:[10,32,40000,'ten'],v4:[50,3,40000,'50'],v5:[50,3,40000,'50']}
const rejected={
 'v6/06':2,
 'v2/01':1,'v2/02':3,'v2/03':2,'v2/04':0,'v2/05':1,'v2/06':2,'v2/07':0,
 '01':1,'02':5,'04':1,'05':4,'06':4,'07':0,'v4/01':8,
 'v5/a01':0,'v5/b01':1,'v5/c01':2,'v5/a06':0,'v5/b06':0,'v5/c06':0,
 'extra/v3/05':0,'extra/v5/01':0,'extra/v5/06':0
}
const inspectionSystem="Simulated robot controller. You may actively inspect the current scene before acting or when uncertain. Either arm may move its wrist camera with ordinary move_eef commands to obtain a different viewpoint without touching objects. This is optional. A short nonempty move batch returns fresh images before your next decision. Empty moves ends the task. In the brief intent field describe the purpose of the motion, including what you want to see if inspecting. Return only JSON as requested."
const controllerText="Act as the controller of a simulated RoboDojo dual arm robot. Only output a JSON object, no markdown or tools. Goal: TASK_INSTRUCTION You have {rounds} observation rounds with up to {limit} sequential actions each. You may command both arms simultaneously with a move of form {\"both\":[{\"arm\":\"left\",\"targets\":{...}},{\"arm\":\"right\",\"targets\":{...}}]}. Choose your own strategy from the images (head, left wrist, right wrist respectively, 640x480). Do not assume success. You may output multiple sequential move_eef calls before looking again. Reassess progress and correct errors. Output format {\"intent\":\"brief English description\",\"moves\":[{\"arm\":\"left\",\"targets\":{\"x\":0.0,\"y\":0.0,\"z\":0.9,\"pitch_deg\":0,\"roll_deg\":0,\"yaw_deg\":0,\"gripper\":1}}]}. Use either arm, absolute world meters, omit unchanged dimensions. Positions refer to gripping face center (finger depth 15mm); zero angles straight down, jaws close along world X at yaw 0, yaw positive around +Z. Gripper 1 fully open, 0 closed. Table z=0.765, command z >=0.773. Camera convention right down forward; K focal in px; camera_to_world maps camera to world. If a move did not execute the batch stopped there. Empty moves ends test. Do not report hidden reasoning. Recent actions and current state: "
function parameters(row){
 const [english,chinese]=goals[row.task]
 const [rounds,limit,steps,words]=limits[row.version]
 const script=row.group==='a'
 const history=rounds>=50
 const pose=row.group==='b'
 const failed=rejected[row.folder]
 const stop=row.partial?(script?'等待脚本超时':'接口响应中断'):script?'脚本结束':row.rounds===rounds?'达到轮数上限':'模型主动停止'
 const input=script?'脚本按仿真实测位姿设计动作，未调用模型。':history?'首轮 3 张图，之后每轮 6 张图。上一轮与当前轮各含头部、左腕、右腕 RGB 图像和双臂状态。':'每轮 3 张当前 RGB 图像，分别来自头部、左腕和右腕。'
 const fields=[
  ['控制方式',script?'人工脚本 · 原生动作接口':'GPT-6.3 Astra + Codex · 推理强度 medium'],
  ['预算上限',rounds+' 轮 × 每轮 '+limit+' 个动作，合计最多 '+rounds*limit+' 个'],
  ['实际运行',row.rounds+' 轮 · '+row.moves+' 次动作请求 · 已执行 '+(row.moves-failed)+' 次 · 未执行 '+failed+' 次'],
  ['结束原因',stop],
  ['观测输入',input],
  ...(!script?[
   ['状态反馈','相机内外参、桌面高度、双臂末端位姿和夹爪状态、上一轮执行反馈、最近两轮动作计划。'],
   ['物体真值',pose?'每轮额外提供目标物体底面中心的世界坐标、姿态四元数，以及'+(row.task==='01'?'托盘把手和盘面':'数字槽位')+'的局部几何偏移。':'不向模型提供物体真实位姿或深度图。']
  ]:[]),
  ['仿真设置','RoboDojo · ARX X5 双臂 · 物理步长 0.004 秒 · 步数上限 '+steps],
  ['图像与录像','RGB 640 × 480 · 回放 10 FPS · 完整片段 '+row.frames+' 帧'],
  ['动作控制','move_eef 绝对位姿，支持双臂同步。每组动作后重新观测，运动规划失败会提前结束本轮。'],
  ['空间限制','世界坐标（米） X −0.55 至 0.55，Y −0.46 至 0.35，Z 0.773 至 1.18。桌面高度 0.765。'],
  ['角度与夹爪','俯仰和横滚 ±90°，偏航 ±180°。夹爪 0 为闭合，1 为全开。']
 ]
 const prompt=controllerText.replace('TASK_INSTRUCTION',english).replace('{rounds}',words).replace('{limit}',limit)+'{recent_actions}{current_observation} Round {round} of '+rounds+'.'+(history?'\n\n[第 2 轮起追加]\n Images 1-3: previous observation. Images 4-6: current observation. Both sets are head, left wrist, right wrist. Previous arm states: {previous_arm_states}':'')
 return `<div class="goal"><strong>${script?'任务目标 · 脚本组未使用提示词':'任务提示词 · 英文原文'}</strong><p lang="en">${english}</p><p class="translation">${chinese}</p></div>
 <div class="budget"><span>上限 ${rounds} 轮 × ${limit} 动作</span><span>${script?'脚本控制':pose?'视觉 + 真实位姿':history?'前后两轮视觉':'当前三视角'}</span></div>
 <details class="spec"><summary>${script?'实验参数与执行记录':'实验参数与控制提示词'}</summary>
 <dl>${fields.map(([name,value])=>'<dt>'+name+'</dt><dd>'+value+'</dd>').join('')}</dl>
 ${script?'':'<details class="template"><summary>查看控制提示词模板</summary><p>英文为本次复现实验使用的固定文本。动态动作、观测、轮次和历史位姿以占位符表示。</p><strong>系统指令</strong><pre>'+(row.version==='v6'?inspectionSystem:'Simulated robot controller. Return only JSON as requested.')+'</pre><strong>每轮输入模板</strong><pre lang="en">'+prompt+'</pre></details>'}</details>`
}
