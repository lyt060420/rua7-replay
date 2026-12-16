const $=id=>document.getElementById(id), v=$('movie'), rows=trial.rows,r=trial.report
const reasons={round_limit:'达到决策轮数上限',tick_limit:'达到控制步上限',model_stop:'模型主动停止',native_success:'原生判定成功',native_stop:'环境终止',controller_interruption:'控制器中断'}
$('stats').textContent=trial.decisions+' 次模型决策 · '+rows.length+' 段程序 · '+r.ticks+' 个控制步'
$('clock').textContent=Math.floor(trial.seconds/60)+' 分 '+trial.seconds%60+' 秒（首次观测就绪至结束，含推理和执行） · 仿真时间 '+(r.ticks/30).toFixed(2)+' 秒'
$('outcome').textContent=(r.success?'插入成功':'未通过插入判定')+' · '+reasons[r.reason]+'。插销和底座首尾净位移分别为 '+trial.peg+' 和 '+trial.socket+' 毫米。'
$('prompt').textContent=trial.system+'\n\n'+trial.prompt+'{最近两轮程序}{当前状态} Round {当前轮次} of 80.\n\n[第 2 轮起追加] Images 1-3: previous observation. Images 4-6: current observation. Both sets are head, left wrist, right wrist. Previous arm states: {上轮双掌及手指状态}'
const positions=document.createElement('table')
$('motion').after(positions)
const xyz=a=>a.map(v=>v.toFixed(3)).join(' / ')
let selected=0
function show(i){
 selected=i
 renderTouch(i)
 let a=rows[i],key=$('view').value
 Array.from($('tabs').children).forEach((e,j)=>e.setAttribute('aria-pressed',String(i===j)))
 $('intent').textContent='第 '+a.round+' 轮 · '+a.intent
 $('before').src=i+'_cam_'+key+'.jpg'
 $('after').src=(i+1)+'_cam_'+key+'.jpg'
 $('motion').textContent=(a.end-a.start)+' 个控制步 · 左腕移动 '+a.left+' mm · 右腕移动 '+a.right+' mm · 插销净位移 '+a.peg+' mm · 底座净位移 '+a.socket+' mm · 插销最低点相对起点 '+a.clearance+' mm · 长轴偏离竖直 '+a.tilt+'° · '+orientation(a)+' · 径向误差 '+a.radial+' mm · 插入深度 '+a.depth+' mm'
 positions.innerHTML='<caption>轮末掌心 · 世界坐标 X / Y / Z（米）</caption><tbody>'+['left','right'].map(k=>{
 const p=a.palms[k]
 return '<tr><th>'+(k==='left'?'左掌':'右掌')+'<br>差 '+p.error+' mm</th><td>目标　'+xyz(p.target)+'<br>实测　'+xyz(p.actual)+'</td></tr>'
 }).join('')+'</tbody>'
 $('code').textContent=a.code
 $('stdout').textContent=a.stdout||'无输出'
 $('track').textContent=a.moves.length?'逐步位置误差峰值 · 左掌 '+Math.max(...a.tracking.left)+' mm · 右掌 '+Math.max(...a.tracking.right)+' mm':'本轮未推进仿真'
 $('moves').textContent=JSON.stringify({positionErrorMM:a.tracking,moves:a.moves,feedback:a.feedback},null,2)
}
rows.forEach((a,i)=>{let b=document.createElement('button');b.textContent=a.round;b.onclick=()=>show(i);$('tabs').append(b);$('part').add(new Option('第 '+a.round+' 轮',a.round))})
let pending,localURL,want=false,source
function resumeVideo(){
 v.playbackRate=Number($('speed').value)
 v.play().catch(()=>{if(!pending)$('again').textContent='点击播放'})
}
function direct(){
 pending?.abort()
 pending=null
 v.src=source
 $('buffer').textContent='在线播放中'
 $('again').textContent='重播'
 $('direct').hidden=true
 if(want)resumeVideo()
}
async function play(n,auto=true){
 pending?.abort()
 const request=new AbortController()
 pending=request
 want=auto
 v.pause()
 v.removeAttribute('src')
 v.load()
 if(localURL)URL.revokeObjectURL(localURL)
 localURL=null
 $('part').value=String(n)
 const file=n?'round_'+String(n).padStart(2,'0'):'full'
 source=file+$('quality').value+'.mp4'
 $('download').href=file+'.mp4'
 v.poster=(n?n-1:0)+'_cam_head.jpg'
 if(n)show(n-1)
 $('direct').hidden=false
 $('again').textContent=want?'取消自动播放':'加载完播放'
 $('buffer').textContent='正在缓冲…'
 const timer=setTimeout(()=>{if(pending===request)direct()},45000)
 try{
  const res=await fetch(source,{signal:request.signal})
  if(!res.ok||!res.body)throw Error()
  const total=Number(res.headers.get('content-length')),reader=res.body.getReader(),chunks=[]
  let bytes=0
  while(true){
   const {value,done}=await reader.read()
   if(pending!==request)return
   if(done)break
   chunks.push(value)
   bytes+=value.length
   $('buffer').textContent='正在缓冲 '+(total?Math.floor(bytes*100/total)+'%':Math.ceil(bytes/1024)+' KB')
  }
  if(!bytes||(total&&bytes!==total))throw Error()
  localURL=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}))
  pending=null
  v.src=localURL
  $('buffer').textContent='已完整缓冲 · '+(bytes/1000000).toFixed(2)+' MB'
  $('direct').hidden=true
  $('again').textContent='播放'
  if(want)resumeVideo()
 }catch(e){if(pending===request)direct()}
 finally{clearTimeout(timer)}
}
$('direct').onclick=()=>{want=true;direct()}
$('again').onclick=()=>{
 if(pending){want=!want;$('again').textContent=want?'取消自动播放':'加载完播放';return}
 v.currentTime=0;resumeVideo()
}
v.onplaying=()=>{$('again').textContent='重播'}
v.onloadedmetadata=()=>{v.playbackRate=Number($('speed').value)}
v.onerror=()=>{if(localURL&&v.src===localURL)direct();else if(!pending)$('buffer').textContent='无法播放，请下载原片'}
$('quality').onchange=()=>play(Number($('part').value),!v.paused||!!pending&&want)
for(const [id,delta] of [['prevFrame',-1],['nextFrame',1]]){
 $(id).onclick=()=>{
  if(!Number.isFinite(v.duration))return
  v.pause()
  v.currentTime=Math.max(0,Math.min(v.duration-.05,(Math.floor(v.currentTime*10+.001)+delta+.5)/10))
 }
}
play(0,false)
$('part').onchange=()=>play(Number($('part').value))
$('speed').onchange=()=>v.playbackRate=Number($('speed').value)
$('view').onchange=()=>show(selected)
$('watch').onclick=()=>{play(selected+1);$('replay').scrollIntoView()}
$('grasp').onclick=()=>play(43)
$('insert').onclick=()=>play(44)
$('view').value='left_wrist'


function orientation(a){return Math.abs(a.axisZ)<Math.sin(Math.PI/18)?'接近水平':a.axisZ>0?'窄端朝下':'手柄端朝下'}
rows.forEach((a,i)=>{
 const b=document.createElement('button')
 const name=orientation(a)
 b.style.cssText='height:32px;border:none;padding:0;border-radius:2px;background:'+({'窄端朝下':'#08776e','手柄端朝下':'#b84e25','接近水平':'#7c8990'}[name])
 b.title='第 '+a.round+' 轮 · '+name
 b.setAttribute('aria-label',b.title)
 b.onclick=()=>{show(i);$('rounds').scrollIntoView()}
 $('axes').append(b)
})
const graph=$('heights'),peak=Math.max(1,...rows.map(a=>a.clearance))
graph.style.gridTemplateColumns='repeat('+rows.length+',minmax(11px,1fr))'
rows.forEach((a,i)=>{
 const b=document.createElement('button')
 b.dataset.idx=i
 b.style.setProperty('--h',Math.max(1,100*a.clearance/peak)+'%')
 b.title='第 '+a.round+' 轮 · '+a.clearance+' mm · '+a.tilt+'° · '+orientation(a)+' · 径向误差 '+a.radial+' mm · 插入深度 '+a.depth+' mm'
 b.setAttribute('aria-label',b.title)
 b.onclick=()=>{show(i);$('rounds').scrollIntoView()}
 graph.append(b)
})
const sides=['left','right'], names=['拇指','食指','中指','无名指','小指','掌心']
const heat=$('heat'),maxN=Math.max(0.001,...rows.flatMap(r=>sides.flatMap(s=>r.touch_after[s].peak_N||[])))
heat.style.gridTemplateColumns='56px repeat('+rows.length+', minmax(11px,1fr))'
function label(t){const el=document.createElement('span');el.textContent=t;heat.append(el)}
label('轮次')
rows.forEach((r,i)=>label(!i||(i+1)%5===0?r.round:''))
for(const s of sides)names.forEach((name,j)=>{
 const channel=(s==='left'?'左':'右')+name
 label(channel)
 rows.forEach((r,i)=>{
  const v=r.touch_after[s].peak_N?.[j],btn=document.createElement('button')
  btn.title=channel+' · 第 '+r.round+' 轮峰值 '+(v==null?'—':v.toFixed(3)+' N')
  btn.setAttribute('aria-label',btn.title)
  btn.style.backgroundColor=v==null?'#e1e5ea':v?'rgba(0,111,99,'+(.12+.88*Math.log1p(v)/Math.log1p(maxN))+')':'white'
  btn.dataset.idx=i
  btn.onclick=()=>{$('view').value=s+'_wrist';show(i);$('rounds').scrollIntoView()}
  heat.append(btn)
 })
})
$('scale').textContent='峰值范围 0 – '+maxN.toFixed(3)+' N · 每列是一轮动作，横向滚动查看'
function renderTouch(i){
 const r=rows[i]
 document.querySelectorAll('#heat button,#heights button').forEach(b=>b.classList.toggle('sel',Number(b.dataset.idx)===i))
 let t='<table><caption>第 '+r.round+' 轮 · 接触力（N）</caption><tr><th>通道</th>'+names.map(n=>'<td>'+n+'</td>').join('')+'</tr>'
 for(const s of sides)for(const [side,key,name] of [['touch_before','current_N','输入时'],['touch_before','peak_N','上轮峰值'],['touch_after','current_N','动作后'],['touch_after','peak_N','本轮峰值']]){
  const v=r[side][s][key]
  t+='<tr><th>'+(s==='left'?'左手':'右手')+' · '+name+'</th>'+names.map((_,j)=>'<td>'+(v?v[j].toFixed(3):'—')+'</td>').join('')+'</tr>'
 }
 $('touch').innerHTML=t+'</table><small>程序执行期间每步可读取触觉。此表仅展示轮次交界处的读数和峰值。</small>'
}
show(0)

document.querySelectorAll('[data-round]').forEach(el=>el.onclick=()=>{show(+el.dataset.round-1);$('rounds').scrollIntoView()})
