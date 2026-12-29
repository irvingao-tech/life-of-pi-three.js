import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const locked=process.argv.includes('--locked')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:960,height:540}})
await page.route('http://dive.test/**',route=>{
 const path=new URL(route.request().url()).pathname.slice(1)
 if(!path)return route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').replace('<head>','<head><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/","lucide":"/node_modules/lucide/dist/esm/lucide.js"}}</script>')})
 if(path.endsWith('lucide.js'))return route.fulfill({contentType:'text/javascript',body:'export const createIcons=()=>{},Orbit=0,SlidersHorizontal=0,Maximize=0,Play=0,Pause=0,RotateCcw=0,Repeat=0,Eye=0,Volume2=0,VolumeX=0'})
 if(path==='main.js')return route.fulfill({contentType:'text/javascript',body:readFileSync(path,'utf8').replace('renderer.render(scene,cam)',"renderer.render(scene,cam);window.displayState={cam:[...cam.matrixWorld.elements,...cam.projectionMatrix.elements],rot:stage.rotation.toArray(),stars:sky.rotation.toArray()}").replace('controls.update()',locked?'controls.update()':'controls.target.set(1,.72,-.8);cam.position.set(-2.75,2.36,6.5);cam.clearViewOffset();controls.update()')})
 return route.fulfill({contentType:path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'application/octet-stream',body:readFileSync(/\.(glb|mp3)$/.test(path)?'public/'+path:path)})
})
await page.goto('http://dive.test/')
await page.waitForSelector('body[data-ready=yes]')
await page.keyboard.press('h')
const initial=await page.evaluate(()=>window.displayState)
for(const t of locked?[0,3,6,8.46,12,15.98]:[6.25,6.69,7.12,7.52,7.92,8.18,8.36,8.54,8.72]){
 await page.locator('#seek').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
 await page.waitForTimeout(240)
 if(locked){
  const state=await page.evaluate(()=>window.displayState)
  assert.deepEqual(state.cam,initial.cam)
  assert.deepEqual(state.stars,initial.stars)
  assert.equal(state.rot[0],0);assert.equal(state.rot[2],0)
  assert(Math.abs(state.rot[1]-initial.rot[1]-t*Math.PI/48)<1e-6)
  console.log('Locked camera and horizontal turn',t)
  continue
 }
 await page.screenshot({path:'checks/dive-'+t+'.jpg',quality:95})
}
}finally{await browser.close()}
