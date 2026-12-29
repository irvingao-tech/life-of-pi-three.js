import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1200,height:400}})
await page.route('http://inspect.test/**',route=>{
 let path=new URL(route.request().url()).pathname.substring(1)
 if(path==='')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>'})
 route.fulfill({contentType:path.endsWith('.js')?'text/javascript':'model/gltf-binary',body:readFileSync(path)})
})
await page.goto('http://inspect.test/')
let name=process.argv[2]
console.log(await page.evaluate(async name=>{
 const T=await import('three'),{GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js'),{MeshoptDecoder}=await import('/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js')
 const model=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/public/'+name+'.glb')).scene
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-.56,.56,.56,-.56,.01,20)
 const bounds=new T.Box3().setFromObject(model,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const parent=new T.Group()
 model.position.sub(center);parent.add(model);parent.scale.setScalar(1/Math.max(...size.toArray()))
 scene.add(parent,new T.HemisphereLight(0xffffff,0xeeeeff,2))
 const l=new T.DirectionalLight(0xffffff,2);l.position.set(2,5,3);scene.add(l)
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1200,400);r.setClearColor(0x444444);document.body.append(r.domElement)
 for(let i=0;i<3;i++){r.setScissorTest(true);r.setScissor(i*400,0,400,400);r.setViewport(i*400,0,400,400);cam.position.fromArray([[0,0,4],[4,0,0],[0,4,0]][i]);cam.lookAt(0,0,0);r.render(scene,cam)}
 return {size:size.toArray(),center:center.toArray()}
},name))
await page.screenshot({path:'checks/'+name+'.jpg'})
}finally{await browser.close()}
