const $=id=>document.getElementById(id), v=$('movie'), rows=trial.rows,r=trial.report
const reasons={round_limit:'达到决策轮数上限',tick_limit:'达到控制步上限',model_stop:'模型主动停止',native_success:'原生判定成功',native_stop:'环境终止',controller_interruption:'控制器中断'}
$('stats').textContent=trial.decisions+' 次模型决策 · '+rows.length+' 轮动作 · '+r.moves+' 次动作执行 · '+r.ticks+' 个控制步'
$('clock').textContent=Math.floor(trial.seconds/60)+' 分 '+trial.seconds%60+' 秒（首次观测就绪至结束，含推理和执行） · 仿真时间 '+(r.ticks/30).toFixed(2)+' 秒'
$('outcome').textContent=(r.success?'插入成功':'未通过插入判定')+' · '+reasons[r.reason]+'。插销和底座首尾净位移分别为 '+trial.peg+' 和 '+trial.socket+' 毫米。'
$('prompt').textContent=trial.system+'\n\n'+trial.prompt+'{最近两轮动作}{当前状态} Round {当前轮次} of 20.'
const positions=document.createElement('table')
$('motion').after(positions)
const xyz=a=>a.map(v=>v.toFixed(3)).join(' / ')
let selected=0
function show(i){
 selected=i
 let a=rows[i],key=$('view').value
 Array.from($('tabs').children).forEach((e,j)=>e.setAttribute('aria-pressed',String(i===j)))
 $('intent').textContent='第 '+a.round+' 轮 · '+a.intent
 $('before').src=i+'_cam_'+key+'.jpg'
 $('after').src=(i+1)+'_cam_'+key+'.jpg'
 $('motion').textContent=(a.end-a.start)+' 个控制步 · 左腕移动 '+a.left+' mm · 右腕移动 '+a.right+' mm · 插销净位移 '+a.peg+' mm · 底座净位移 '+a.socket+' mm'
 positions.innerHTML='<caption>轮末掌心 · 世界坐标 X / Y / Z（米）</caption><tbody>'+['left','right'].map(k=>{
 const p=a.palms[k]
 return '<tr><th>'+(k==='left'?'左掌':'右掌')+'<br>差 '+p.error+' mm</th><td>目标　'+xyz(p.target)+'<br>实测　'+xyz(p.actual)+'</td></tr>'
 }).join('')+'</tbody>'
 $('moves').textContent=JSON.stringify({moves:a.moves,feedback:a.feedback},null,2)
}
rows.forEach((a,i)=>{let b=document.createElement('button');b.textContent=a.round;b.onclick=()=>show(i);$('tabs').append(b);$('part').add(new Option('第 '+a.round+' 轮',a.round))})
function play(n){$('part').value=String(n);v.src=n?'round_'+String(n).padStart(2,'0')+'.mp4':'full.mp4';v.poster=(n?n-1:0)+'_cam_head.jpg';v.defaultPlaybackRate=v.playbackRate=Number($('speed').value);if(n)show(n-1);v.play().catch(()=>{})}
$('again').onclick=()=>{v.currentTime=0;v.play()}
$('part').onchange=()=>play(Number($('part').value))
$('speed').onchange=()=>v.playbackRate=Number($('speed').value)
$('view').onchange=()=>show(selected)
$('watch').onclick=()=>{play(selected+1);$('replay').scrollIntoView()}
$('grasp').onclick=()=>play(12)
$('insert').onclick=()=>play(15)
show(0)
