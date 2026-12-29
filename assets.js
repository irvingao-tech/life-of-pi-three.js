import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export const pending=[]
export function asset(parent,name,rotation,length,anchor,position,clip=false){
 let group=new T.Group()
 group.rotation.set(...rotation)
 let task=loader.loadAsync(globalThis.piFiles?.[name]??'./'+name+'.glb').then(({scene})=>{
 group.add(scene)
 let box=new T.Box3().setFromObject(group,true)
 let size=box.getSize(new T.Vector3())
 let scale=length/Math.max(...size.toArray())
 group.scale.setScalar(scale)
 group.position.copy(box.min).addScaledVector(size,0)
 group.position.add(size.multiply(new T.Vector3(...anchor))).multiplyScalar(-scale).add(new T.Vector3(...position))
 group.traverse(o=>{
  if(!o.isMesh)return
  if(clip)o.material.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),.035)]
  if(o.material.map)o.material.map.anisotropy=4
  o.material.metalness=0
  if(clip)o.material.roughness=.46
 })
 for(let child of parent.children)if(!child.userData.keep)child.visible=false
 parent.add(group)
 })
 pending.push(task)
 return group
}
