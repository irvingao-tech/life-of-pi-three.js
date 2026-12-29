import * as T from 'three'
import {curvedSpine} from './body-curve.js'
import {pose} from './motion.js'

const {smoothstep,clamp}=T.MathUtils
const pulse=(x,center,width)=>Math.exp(-(((x-center)/width)**2))
const point=(...a)=>new T.Vector3(...a)

// Model space: +Z is the nose, +Y is dorsal. The stock is already
// curved in the scanned rest pose. Follow its centre, not a straight line.
export function bindWhale(source,wingMask){
 const geometry=source.geometry,position=geometry.attributes.position
 const bones=[],rest=[]
 function joint(name,parent,x,y,z){
  const b=new T.Bone(),pivot=point(x,y,z)
  b.name=name;b.position.copy(pivot)
  if(parent!==null){bones[parent].add(b);b.position.sub(rest[parent])}
  rest.push(pivot);bones.push(b);return bones.length-1
 }
 const root=joint('Thorax',null,0,-.026,.16)
 function chain(name,parent,count,at){
  const ids=[]
  for(let i=0;i<count;i++){
   parent=joint(name+'_'+(i+1),parent,...at(i))
   ids.push(parent)
  }
  return ids
 }
 const neck=chain('Cervical',root,8,i=>[0,[-.027,-.019,-.01,0,.01,.026,.036,.046][i],.2+i*.04])
 const spine=chain('Spine',root,17,i=>[0,[-.025,-.023,-.021,-.017,-.009,0,.009,.016,.025,.036,.052,.073,.096,.121,.15,.173,.19][i],.16-(i+1)*.034])
 const jaw=joint('Mandible',neck[2],0,.02,.305)
 const arms=[],flukes=[]
 for(const d of [-1,1]){
  const side=d<0?'L':'R'
  arms.push(chain('Pectoral_'+side,root,6,i=>[d*(.105+i*.05),-.062-i*.009,.16+i*(d<0?.029:.02)]))
  flukes.push(chain('Fluke_'+side,spine.at(-1),4,i=>[d*(.018+i*.047),.19-d*i*.009,-.411]))
 }
 const ids=new Uint16Array(position.count*4),weights=new Float32Array(position.count*4)
 // Two adjacent vertebrae and two branch joints share each transition.
 function pair(offset,chain,q,w){
  q=clamp(q,0,chain.length-1)
  const j=Math.min(chain.length-2,Math.floor(q)),f=q-j
  ids[offset]=chain[j];ids[offset+1]=chain[j+1]
  weights[offset]=w*(1-f);weights[offset+1]=w*f
 }
 const front=[root,...neck],back=[root,...spine]
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i),r=Math.abs(x),side=+(x>0)
  let mix=0
  if(wingMask[i]>0){
   mix=wingMask[i]
   pair(i*4+2,arms[side],(r-.105)/.05,mix)
  }else if(z<-.28){
   mix=smoothstep(-z,.28,.408)*smoothstep(r,0,.059)
   pair(i*4+2,flukes[side],(r-.018)/.047,mix)
  }else if(z>.305){
   mix=smoothstep(z,.305,.434)*(1-smoothstep(y,.012,.061))
   ids[i*4+2]=jaw;weights[i*4+2]=mix
  }
  pair(i*4,z>=.16?front:back,Math.abs(z-.16)/(z>=.16?.04:.034),1-mix)
 }
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const mesh=new T.SkinnedMesh(geometry,source.material)
 mesh.name='Humpback';mesh.frustumCulled=false
 mesh.add(bones[root]);mesh.updateMatrixWorld(true)
 mesh.bind(new T.Skeleton(bones))
 mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale)
 source.parent.add(mesh);source.removeFromParent()
 // All timing is absolute so reverse seeks and playback use identical poses.
 // Solve in the vertical plane of travel, independent of the barrel roll.
 // Rotate each rest segment onto the tangent, never scale its length.
 const shape=curvedSpine(bones,rest,root,neck,spine)
 function animate(t,orientation){
  const launch=pulse(t,4.48,1.02),turn=pulse(t,7.32,.68)
  const plunge=pulse(t,8.18,.48)
  shape(t,orientation)
  bones[jaw].rotation.x=.092*pulse(t,4.01,.47)+.023*pulse(t,6.4,.35)
  for(let side=0;side<2;side++){
   const d=side?1:-1
   arms[side].forEach((id,i)=>{
    const q=i/5,s=t-q*.33-(side?0:.23)
    const stroke=pose(s)[7]
    const push=pulse(s,6.44,.55),recover=pulse(s,7.25,.48)
    const drag=-.49*pulse(s,5.55,.81)+stroke*2.8+
     (side?-.055:-.39)*push+(side?.22:.35)*recover-.38*pulse(s,7.99,.53)
    const fold=.37*pulse(s,7.8,.55)-.28*push+d*.19*turn
    const flex=(side?.097:-.145)*push+.103*recover-.098*plunge
    bones[id].rotation.set((i===0?.29:.036)*(turn-launch),
     -d*(i===0?drag:flex*(.42+.78*q)),
     d*(i===0?fold:.088*Math.sin(3.6*s+d*.44)*pulse(s,7.35,1.48)))
   })
   flukes[side].forEach((id,i)=>{
    const s=t-i*.083-d*.045
    bones[id].rotation.set(.087*Math.sin(s*5.35)*launch-.044*pulse(s,8.52,.26),
     d*(.046*turn-.07*plunge),d*(.095*pulse(s,8.21,.22)-.21*pulse(s,8.49,.22)+.045*Math.sin(s*5.35)*launch))
   })
  }
 }
 return {mesh,animate}
}
