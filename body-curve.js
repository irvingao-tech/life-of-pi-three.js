import * as T from 'three'

// Tangent angles along the whale, measured from the forward shoulder to
// the tail. Negative is descending towards the water in the tail direction.
// Each row: seconds, nose, neck, shoulder, ribs, waist, stock, flukes.
// The crest passes the shoulder before the waist has left the water.
const stations=[-.53,-.25,0,.27,.54,.79,1]
const arcs=[
 [3.20,-1.20,-1.34,-1.56,-1.78,-1.69,-1.38,-1.21],
 [4.15,-1.51,-1.47,-1.39,-1.34,-1.57,-1.89,-1.96],
 [5.06,-1.32,-1.40,-1.48,-1.63,-1.77,-1.49,-1.22],
 [5.78,-1.11,-1.26,-1.38,-1.56,-1.64,-1.85,-1.66],
 [6.24,-.82,-1.02,-1.23,-1.49,-1.72,-1.73,-1.55],
 [6.63,-.39,-.70,-1.06,-1.33,-1.66,-1.83,-1.74],
 [7.03, .25,-.11,-.58,-1.04,-1.46,-1.77,-1.87],
 [7.43, .75, .35,-.16,-.77,-1.29,-1.56,-1.68],
 [7.83,1.12, .72, .24,-.34,-.94,-1.28,-1.14],
 [8.10,1.27, .88, .36,-.09,-.68,-.86,-.43],
 [8.32,1.33, .95, .46, .03,-.46,-.54, .29],
 [8.50,1.39,1.02, .55, .15,-.34,-.19, .79],
 [8.66,1.46,1.16, .71, .33,-.04, .12, .68],
 [8.86,1.49,1.25, .93, .59, .28, .19,-.08],
 [9.32,1.54,1.39,1.24,1.01, .82, .64, .39]
]
const times=arcs.map(a=>a[0])
const columns=stations.map((_,i)=>arcs.map(row=>row[i+1]))
function interpolate(x,y,t){
 const i=T.MathUtils.clamp(x.findLastIndex(v=>t>=v),0,x.length-2)
 const a=Math.max(0,i-1),d=Math.min(i+2,x.length-1)
 const h=x[i+1]-x[i],u=T.MathUtils.clamp((t-x[i])/h,0,1)
 const m0=(y[i+1]-y[a])/(x[i+1]-x[a]),m1=(y[d]-y[i])/(x[d]-x[i])
 return y[i]+u*u*(3-2*u)*(y[i+1]-y[i])+h*u*(1-u)*((1-u)*m0-u*m1)
}
const {smoothstep}=T.MathUtils
const pulse=(x,c,w)=>Math.exp(-(((x-c)/w)**2))
const Z=new T.Vector3(0,0,1)

export function curvedSpine(bones,rest,root,neck,spine){
 // Orient each cross-section on a continuous arc. Undo the curvature
 // already present in the rest mesh before applying the moving frame.
 const segments=[]
 for(const ids of [neck,spine]){
  ids.forEach((id,i)=>{
   const parent=i===0?root:ids[i-1]
   const prev=rest[parent],next=rest[ids[i+1]]??rest[id]
   const dir=next.clone().sub(prev)
   if(ids===spine)dir.negate()
   segments.push({id,parent,q:(.16-rest[id].z)/.578,
    unbend:new T.Quaternion().setFromUnitVectors(dir.normalize(),Z)})
  })
 }
 const frame=bones.map(()=>new T.Quaternion())
 const right=new T.Vector3(),top=new T.Vector3(),nose=new T.Vector3()
 const basis=new T.Matrix4(),twist=new T.Quaternion()
 return (t,orientation)=>{
  const angles=columns.map(col=>interpolate(times,col,t))
  function orient(id,q){
   // Propagate the last flex from stock to tips, without pitching up the trunk.
   const flick=.328*pulse(t,8.29+.19*q,.228)*smoothstep(q,.32,.84)
   const bend=interpolate(stations,angles,q)+flick
   const heading=.44+.22*smoothstep(t,6,8.6)+
    .18*Math.sin(3.05*q-1.8*(t-6.4))*pulse(t,7.15,1.7)
   const c=Math.cos(heading),s=Math.sin(heading),u=Math.sin(bend),v=Math.cos(bend)
   nose.set(-c*v,-u,-s*v)
   right.set(-c*u,v,-s*u)
   top.crossVectors(nose,right)
   const phase=t-.56*q
   const roll=.46+.56*smoothstep(phase,6.35,7.53)+.65*smoothstep(phase,7.48,8.47)
   const side=T.MathUtils.lerp(roll,1.57-.19,smoothstep(q,.39,.97)*smoothstep(t,6.5,7.7))
   frame[id].setFromRotationMatrix(basis.makeBasis(right,top,nose))
   frame[id].multiply(twist.setFromAxisAngle(Z,side))
  }
  orient(root,0)
  bones[root].quaternion.copy(orientation).invert().multiply(frame[root])
  for(const {id,q,parent,unbend} of segments){
   orient(id,q)
   frame[id].multiply(unbend)
   bones[id].quaternion.copy(frame[parent]).invert().multiply(frame[id])
  }
 }
}
