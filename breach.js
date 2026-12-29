import {bindWhale} from './whale-rig.js'
import {pose} from './motion.js'
import * as T from 'three'
import {group,V} from './model.js'
import {asset,pending} from './assets.js'
export function breach(scene){
 const body=group(scene)
 const whale=asset(body,'whale',[-Math.PI/2,0,0],15.8,[.5,1,.5],[0,6.75,0],true)
 const fins=[-1,1].map(()=>({userData:{edge:[],past:Array.from({length:21},()=>V()),world:Array.from({length:21},()=>V())}}))
 let rig
 pending.push(pending.at(-1).then(()=>{
 const o=whale.getObjectByProperty('isMesh',true)
 if(!o)throw Error('Missing whale geometry')


 const g=o.geometry,pos=g.attributes.position
 const coord=new Float32Array(pos.count*3),weight=new Float32Array(pos.count),mask=new Float32Array(pos.count)
 const v=V()
 for(let i=0;i<pos.count;i++){
 v.fromBufferAttribute(pos,i)
 // Weight the flippers below the lateral margins, keeping the spine rigid.
 const side=Math.sign(v.x)
 const w=T.MathUtils.smoothstep(Math.abs(v.x),.092,.148)*T.MathUtils.smoothstep(-v.y,.045,.121)*T.MathUtils.smoothstep(v.z,-.19,-.04)
 const x=Math.abs(v.x)-.096,y=v.y+.064,z=v.z-.165
 const a=.86*w,b=(side>0?1.03:1.26)*w
 const spread=x*Math.cos(a)-y*Math.sin(a)
 v.x=side*(.096+spread*Math.cos(b)-z*Math.sin(b))
 v.y=-.064+x*Math.sin(a)+y*Math.cos(a)
 v.z=.165+spread*Math.sin(b)+z*Math.cos(b)
 v.x*=1.11
 mask[i]=w;v.toArray(coord,3*i);weight[i]=w*Math.min(1,Math.hypot(x,y,z)*3.1)
 }
 g.setAttribute('position',new T.BufferAttribute(coord,3))
 const tri=[],idx=g.index.array
 for(let i=0;i<idx.length;i+=3){
 const j=idx[i]*3
 if(coord[j+2]<-.23&&coord[j+1]<-.08)continue
 tri.push(idx[i],idx[i+1],idx[i+2])
 }
 g.setIndex(tri)
 g.deleteAttribute('normal')
 g.computeVertexNormals()
 g.computeBoundingSphere()
 // Sample the lower edge directly from each posed flipper.
 for(let side of [-1,1]){
 const edge=fins[side>0?1:0].userData.edge
 let extent=0
 for(let i=0;i<pos.count;i++)if(weight[i]>.12)extent=Math.max(extent,side*coord[3*i])
 for(let k=0;k<21;k++){
 const at=.122+(extent-.128)*k/20
 let best=Infinity
 for(let j=0;j<pos.count;j++){
 if(weight[j]<.05)continue
 const x=coord[3*j],y=coord[3*j+1],z=coord[3*j+2]
 const score=z+Math.abs(side*x-at)*4
 if(score<best){best=score;edge[k]=j}
 }
 }
 }

 o.material.roughness=.82
 rig=bindWhale(o,mask)
 }))
 body.scale.setScalar(.4)
 const inverseStage=new T.Matrix4()
 function sample(t,field){
 const [,x,y,z,pitch,roll,lean]=pose(t)
 body.visible=t>3.2&&t<9.3
 body.position.set(x,.60*y,z)
 body.rotation.set(pitch,lean*.86,lean*.73,'YXZ')
 body.rotateY(roll-lean*.86)
 const dive=T.MathUtils.smoothstep(t,7.30,8.12)*(1-T.MathUtils.smoothstep(t,8.94,9.29))
 // Move the shoulder joint through the waterline ahead of the tail.
 const targetY=1.14-1.86*(t-7.93)-3.42*Math.max(0,t-8.18)**2
 const offset=V(0,.4*(.16*15.8-1.15),.4*.026*15.8).applyQuaternion(body.quaternion)
 body.position.y=T.MathUtils.lerp(body.position.y+.47*Math.exp(-(((t-7.26)/.73)**2)),targetY-offset.y,dive)
 rig.animate(t,body.quaternion.clone().multiply(whale.quaternion))
 body.updateMatrixWorld(true)
 for(const {userData} of fins){
  const {edge}=userData,world=userData[field]
  edge.forEach((index,i)=>{
   rig.mesh.getVertexPosition(index,world[i]).applyMatrix4(rig.mesh.matrixWorld)
   if(scene.isGroup)world[i].applyMatrix4(inverseStage)
  })
 }
 }
 return t=>{
 // Reconstruct earlier emission positions even on a backwards timeline seek.
 inverseStage.copy(scene.matrixWorld).invert()
 sample(t-.23,'past')
 sample(t,'world')
 return fins
 }
}
