import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:640,height:400},offline:true})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto(pathToFileURL('Life-of-Pi.html').href)
await p.waitForSelector('body[data-ready=yes]')
await p.keyboard.press('h')
for(const [i,t] of [3.7,4.6,5.8,6.5,6.95,7.4,7.8,8.15,8.46,8.7,9.14,9.85].entries()){
 await p.locator('#seek').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
 await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 await p.screenshot({path:'checks/step'+i+'.jpg',quality:89})
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
