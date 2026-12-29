import {asset} from './assets.js'
import * as T from 'three'
export let seed=37
export function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
export const V=(...a)=>new T.Vector3(...a),tau=Math.PI*2
export function group(parent,x=0,y=0,z=0){let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
export function mesh(p,g,m,x=0,y=0,z=0){
 let o=new T.Mesh(g,m.isMaterial?m:new T.MeshStandardMaterial({color:m,roughness:.53}))
 p.add(o);o.position.set(x,y,z);return o
}
const sphere=new T.SphereGeometry(1,24,16)
function oval(p,m,x,y,z,w,h,d){let o=mesh(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o}
function cord(p,m,r,...points){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),18,r,7),m)
}
function skin(p,mat,n,k,fn){
 let a=[],b=[],uv=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
 a.push(...fn(i/n,j/k*tau));uv.push(j/k,i/n)
 let s=i*(k+1)+j;if(i*j)b.push(s-k-2,s-k-1,s,s-k-2,s,s-1)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(b);g.computeVertexNormals()
 return mesh(p,g,mat)
}
export function survivors(scene){
 let boat=group(scene),raft=group(scene),ivory=0xeee0be,wood=0x95502a
 boat.scale.setScalar(.74*.4)
 raft.scale.setScalar(.90*.4)
 function hull(t,a){return [(1.58+.3*t)*Math.sin(a),-.23+.74*t+.22*Math.sin(a)**4,(.4+.33*t)*Math.cos(a)]}
 skin(boat,new T.MeshStandardMaterial({color:0xb7afa2,side:T.DoubleSide}),16,80,hull)
 skin(boat,new T.MeshStandardMaterial({color:0x9a3610,side:T.DoubleSide}),14,80,(t,a)=>{
 let [x,y,z]=hull(.5+.5*t,a);return [x*.98,y,z*.94]
 })
 for(let j=0;j<22;j++){
 let a=j*tau/22
 cord(boat,0x7e3819,.024,...[.52,.72,.98].map(t=>{let [x,y,z]=hull(t,a);return [x*.97,y,z*.91]}))
 }
 oval(boat,wood,0,.31,0,1.72,.12,.61)
 for(let j of [0,.96,1])cord(boat,j===1?ivory:wood,.042,...Array.from({length:19},(_,i)=>hull(j,i*tau/18)))
 for(let i=0;i<14;i++)cord(boat,0x503620,.014,...[0,.5,1].map(u=>{let [x,y,z]=hull(1,(i+u)*tau/14);return [x*1.02,y-(u===.5?.24:0),z*1.03]}))
 for(let x of [-1.2,-.65,1.21])mesh(boat,new T.BoxGeometry(.24,.06,.92),wood,x,.55,0)
 const cat=group(boat,.26,.408,0)
 asset(cat,'tiger',[0,-.12,0],1.79,[.5,0,.5],[0,0,0])
 for(let i=-4;i<=4;i++)cord(raft,i%3?wood:0xb37138,.093,[-1.4,0,i*.2],[0,.01,i*.2],[1.4,0,i*.2])
 for(let i of [-1,1]){cord(raft,wood,.09,[i,0,-1.1],[i,.06,0],[i,0,1.1]);for(let j of [-1,1])oval(raft,0xcf5018,i,-.052,j*.87,.32,.16,.16)}
 let man=group(raft,.24,.132,-.1)
 asset(man,'man',[0,.82,0],1.12,[.5,0,.5],[0,0,0])
 for(let d of [-1,1])for(let j=0;j<4;j++){
 let x=d*(1.04+j*.034)
 cord(raft,0xd6ad73,.014,[x,.03,-1.02],[x,.135,-.76],[x,.137,0],[x,.135,.76],[x,.03,1.02])
 }
 for(let i=0;i<5;i++)cord(raft,0xb8a380,.016,[-.97+i*.155,.14,-.15],[-.94+i*.155,.445,.18],[-.97+i*.155,.145,.55])
 oval(raft,0x6e5642,-.65,.27,.19,.4,.206,.35)
 const line=new T.BufferGeometry().setFromPoints(Array.from({length:25},()=>V()))
 const rope=new T.Line(line,new T.LineBasicMaterial({color:0xccab7c}))
 rope.frustumCulled=false;scene.add(rope)
 return (t,wave)=>{
 boat.position.set(-4.74,-.013+wave(-4.74,1),1);raft.position.set(-1.98,.028+wave(-2,3.36),3.36)
 boat.rotation.set(.055*Math.sin(t*1.963495),-.34,.048*Math.cos(t*2.356194))
 raft.rotation.set(.07*Math.sin(t*2.74889),.23,.065*Math.sin(t*1.963495))
 cat.rotation.y=.05*Math.sin(t*1.570796);man.rotation.x=.055*Math.cos(t*1.963495)
 const a=boat.localToWorld(V(1.86,.69,0)),b=raft.localToWorld(V(-1,.13,-.74))
 scene.worldToLocal(a);scene.worldToLocal(b)
 for(let i=0;i<=24;i++){
 const u=i/24,p=a.clone().lerp(b,u)
 line.attributes.position.setXYZ(i,p.x,Math.max(wave(p.x,p.z)+.05,p.y-.12*Math.sin(u*Math.PI)),p.z)
 }
 line.attributes.position.needsUpdate=true
 }
}
