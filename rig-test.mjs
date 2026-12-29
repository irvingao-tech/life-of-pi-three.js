import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.route('http://rig.test/**',route=>{
  const path=new URL(route.request().url()).pathname.slice(1)
  if(!path)return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>'})
  route.fulfill({contentType:path.endsWith('.js')?'text/javascript':'model/gltf-binary',body:readFileSync(path==='whale.glb'?'public/whale.glb':path)})
 })
 await p.goto('http://rig.test/')
 const stats=await p.evaluate(async()=>{
  const T=await import('three'),{breach}=await import('/breach.js'),{pending}=await import('/assets.js')
  const scene=new T.Scene(),run=breach(scene)
  await Promise.all(pending)
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true)
  const {skinIndex,skinWeight}=mesh.geometry.attributes
  let maxError=0
  const used=new Set()
  for(let i=0;i<skinWeight.count;i++){
   let sum=0
   for(let j=0;j<4;j++){
    const w=skinWeight.getComponent(i,j)
    if(w>0)used.add(skinIndex.getComponent(i,j))
    sum+=w
   }
   maxError=Math.max(maxError,Math.abs(1-sum))
  }
  const state=t=>run(t).flatMap(f=>f.userData.world.flatMap(v=>v.toArray())).concat(mesh.skeleton.bones.flatMap(b=>b.matrixWorld.toArray()))
  const a=state(6.54)
  let maxStep=0,prev
  for(let i=0;i<=144;i++){
   const fins=run(3.3+i/24)
   const points=fins.flatMap(f=>f.userData.world.map(v=>v.clone()))
   if(prev)points.forEach((pt,k)=>maxStep=Math.max(maxStep,pt.distanceTo(prev[k])))
   prev=points
  }
  state(8.6)
  const b=state(6.54)
  run(8.36)
  const y=name=>mesh.skeleton.getBoneByName(name).matrixWorld.elements[13]
  const profile=['Cervical_8','Thorax','Spine_6','Spine_11','Spine_17'].map(y)
  const heights=[]
  for(let frame=0;frame<=16;frame++){
   run(7.45+.1*frame)
   const flukes=['Fluke_L_4','Spine_17','Fluke_R_4'].map(y)
   heights.push(flukes.map(v=>Math.round(v*100)/100))
  }
  return {heights,profile,bones:mesh.skeleton.bones.length,used:used.size,vertices:skinWeight.count,maxError,maxStep,repeat:a.every((n,i)=>Number.isFinite(n)&&n===b[i])}
 })
 console.log(stats)
 const [nose,shoulder,back,stock,tail]=stats.profile
 assert(nose<0&&shoulder>0&&Math.abs(shoulder-back)<.4&&stock<back&&tail<stock)
 assert(Math.max(...stats.heights.flat())<.55&&stats.heights.at(-1).every(h=>h<0))
 assert.equal(stats.bones,47)
 assert.equal(stats.used,47)
 assert(stats.maxError<1e-6&&stats.repeat&&stats.maxStep<1)
}finally{await browser.close()}
