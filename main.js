import {weather} from './surface.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createIcons,Orbit,SlidersHorizontal,Maximize,Play,Pause,RotateCcw,Repeat,Eye,Volume2,VolumeX} from 'lucide'
import {breach} from './breach.js'
import {pending} from './assets.js'
import {survivors,rand,V} from './model.js'
import {ocean,spray} from './ocean.js'
const $=s=>document.querySelector(s),icons={Orbit,SlidersHorizontal,Maximize,Play,Pause,RotateCcw,Repeat,Eye,Volume2,VolumeX}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.1,180)
const renderer=new T.WebGLRenderer({canvas:$('#sea'),antialias:true,powerPreference:'high-performance'})
renderer.localClippingEnabled=true
const controls=new OrbitControls(cam,renderer.domElement)
controls.enablePan=false;controls.minDistance=6;controls.maxDistance=58;controls.maxPolarAngle=1.61
scene.background=new T.Color(0x010712)
scene.add(new T.HemisphereLight(0xadcfff,0x03bfff,1.24))
function light(x,y,z,color,power){
 let l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)
}
light(-4,7,3,0xcfeaff,1.62);light(4,4,-5,0x79dfff,3.3)
let glow=new T.PointLight(0x0cdfff,100,11),warm=new T.PointLight(0xffba73,7,6)
glow.position.set(2,.14,2.15);warm.position.set(-4.35,1.75,2.3);scene.add(glow,warm)
let stars=[],colors=[]
for(let i=0;i<19000;i++){
 let v=V(rand()-.5,rand()-.5,rand()-.5).normalize().multiplyScalar(80)
 stars.push(...v.toArray());let c=rand()**6*.75+.012;colors.push(c*.61,c*.83,c)
}
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(stars,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
let sky=new T.Points(g,new T.PointsMaterial({size:.21,vertexColors:true,transparent:true,opacity:.77}));scene.add(sky)
const stage=new T.Group(),localEye=V()
scene.add(stage)
const animal=breach(stage),boat=survivors(stage),water=new T.Group(),sea=ocean(water),drops=spray(stage)
stage.add(water,glow,warm)
const mirror=new T.PerspectiveCamera()
const reflection=new T.WebGLRenderTarget(896,576,{depthBuffer:true})
const projection=new T.Matrix4()
function reflectOcean(){
 const aim=cam.getWorldDirection(V()).add(cam.position)
 aim.y*=-1
 mirror.position.copy(cam.position);mirror.position.y*=-1
 mirror.up.set(0,-1,0);mirror.lookAt(aim)
 mirror.projectionMatrix.copy(cam.projectionMatrix)
 mirror.updateMatrixWorld()
 projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse).multiply(stage.matrixWorld)
 water.visible=false
 renderer.setRenderTarget(reflection)
 renderer.render(scene,mirror)
 renderer.setRenderTarget(null)
 water.visible=true
}
weather(scene)
try{await Promise.all(pending)}
catch(error){document.querySelector('#begin').textContent='模型加载失败 · 重新载入';document.querySelector('#begin').onclick=()=>location.reload();throw error}
document.body.dataset.ready='yes'
let t=0,cover=true,playing=false,free=false,loop=true,sound=true,speed=1
const audio=new Audio('./tide.mp3');audio.preload='auto'
function resize(){
 cam.aspect=innerWidth/innerHeight;renderer.setPixelRatio(Math.min(+$('#quality').value,Math.sqrt(4300000/innerWidth/innerHeight)))
 renderer.setSize(innerWidth,innerHeight);cam.updateProjectionMatrix()
}
window.onresize=resize;$('#quality').onchange=resize;resize()
const smooth=T.MathUtils.smoothstep
const detail=new URLSearchParams(location.search).has('detail')
const spinSpeed=Math.PI/48
let spinOffset=-6.5*spinSpeed
function fixedView(){
 const aspect=cam.aspect
 const radius=Math.max(22.8,32/aspect)
 controls.target.set(0,.64,0)
 cam.position.set(0,.64+radius*Math.sin(.231),radius*Math.cos(.231))
 if(detail){
  controls.target.set(1.18,1.12,-.78)
  cam.position.set(-1.24,2.18,8.85)
 }
 cam.clearViewOffset()
}
function render(s){
 if(!free)fixedView()
 controls.update()
 stage.rotation.y=spinOffset+($('#spin').checked&&!cover?s*spinSpeed:0)
 stage.updateMatrixWorld(true)
 stage.worldToLocal(localEye.copy(cam.position))
 let lift=smooth(s,4.98,6.55)*(1-smooth(s,7.47,8.62))
 let power=smooth(s,3.86,4.56)*(1-smooth(s,7.42,8.72))
 let impact=smooth(s,7.89,8.95)*(1-smooth(s,9.4,12.42))
 let fins=animal(s)
 sea(s,power,impact,$('#jelly').checked,reflection.texture,projection,localEye)
 boat(s,(x,z)=>.029*Math.sin(2.7*x+3.1*z+s*1.9635)+.021*Math.cos(5*z-2*x-s*2.3562)+impact*.13*Math.sin(5*Math.hypot(x-1.3,z+1.35)-15*(s-8.36))*Math.exp(-.76*Math.abs(Math.hypot(x-1.3,z+1.35)-(s-8.36)*3)))
 drops(cover?6.5+.24*Math.sin(performance.now()*.001):s,lift,power,impact,renderer.getPixelRatio(),$('#spray').checked,fins)
 glow.position.set(2.65-smooth(s,4,8.6)*1.72,.18,-.31);glow.intensity=2+power*12+impact*27
 reflectOcean();renderer.render(scene,cam)
}
function sync(){
 audio.playbackRate=speed;audio.muted=!sound
 if(!playing||!sound)audio.pause()
 else {audio.currentTime=t;audio.play().catch(e=>{if(e.name==='NotAllowedError'){sound=false;ui()}})}
}
function ui(){
 $('section').hidden=!cover
 $('#play').innerHTML='<i data-lucide="'+(playing?'pause':'play')+'"></i>'
 $('#sound').innerHTML='<i data-lucide="'+(sound?'volume-2':'volume-x')+'"></i>'
 $('#mode span').textContent=free?'故事镜头':'自由探索'
 $('#loop').classList.toggle('active',loop)
 createIcons({icons})
}
function seek(time,run=playing){cover=false;t=time;playing=run;sync();ui()}
function toggle(){seek(t>=16?0:t,!playing)}
function orbit(on){
 if(cover){
  if($('#spin').checked)spinOffset-=6.5*spinSpeed
  cover=false;t=6.5
 }
 free=on;cam.clearViewOffset()
 controls.enabled=on
 ui()
}
controls.enabled=false
$('#begin').onclick=$('#play').onclick=toggle
$('#mode').onclick=()=>orbit(!free)
$('#reset').onclick=()=>orbit(false)
$('#again').onclick=()=>seek(0,true)
$('#seek').oninput=e=>seek(+e.target.value)
$('#loop').onclick=()=>{loop=!loop;ui()}
$('#sound').onclick=()=>{sound=!sound;sync();ui()}
$('#settings').onclick=()=>{$('aside').hidden=!$('aside').hidden}
$('#rate').onchange=e=>{speed=+e.target.value;sync()}
$('#spin').onchange=e=>{spinOffset=stage.rotation.y-(e.target.checked?(cover?0:t)*spinSpeed:0)}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function hide(){$('#ui').hidden=!$('#ui').hidden;$('#show').hidden=!$('#ui').hidden}
$('#hide').onclick=$('#show').onclick=hide
window.onkeydown=e=>{
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.code==='KeyH')hide()
 if(e.code==='KeyR')orbit(false)
 if(e.code==='Escape')$('aside').hidden=true
}
const chapters=[['夜海',0,1.7],['破水',3.5,4.75],['鲸跃',5.8,6.5],['回落',7.65,8.32]]
for(let [name,start,at] of chapters){
 let btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>seek(at);$('#chapters').append(btn)
}
ui()
let last=performance.now()
function frame(now){
 let dt=(now-last)/1000;last=now
 if(playing){
 t+=dt*speed
 if(t>=16){
  if(loop&&$('#spin').checked)spinOffset+=Math.floor(t/16)*16*spinSpeed
  seek(loop?t%16:16,loop)
 }
 else if(sound&&!audio.paused&&Math.abs(t-audio.currentTime)>.22)audio.currentTime=t
 }
 $('#seek').value=t;$('#seek').style.setProperty('--p',t/16*100+'%')
 $('time').textContent='00:'+String(Math.floor(t)).padStart(2,'0')
 let active=chapters.findLastIndex(c=>t>=c[1])
 Array.from($('#chapters').children).forEach((el,i)=>el.classList.toggle('active',!cover&&i===active))
 render(cover?6.5:t);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
