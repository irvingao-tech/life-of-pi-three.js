import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('checks',{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:28139}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto(server.resolvedUrls.local[0])
async function snap(name){
 await p.waitForTimeout(600)
 await p.screenshot({path:'checks/'+name+'.jpg',quality:90})
 console.log(name,errors.slice(0,2))
}
await p.waitForSelector('body[data-ready=yes]')
await snap('cover')
await p.click('#begin')
await p.waitForTimeout(900)
await p.keyboard.press('Space')
assert.ok(+await p.inputValue('#seek')>0)
for(let i of [3,1,4]){
 await p.click('#chapters button:nth-child('+i+')')
 await snap('scene'+i)
}
for(let t of [4.5,6.95,7.5,7.95,8.6,8.95,9.6]){
 await p.locator('#seek').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
 await snap('motion-'+t)
}
await p.click('#mode');await p.click('#settings');await p.click('#spin')
await p.click('#settings');await p.keyboard.press('h');await snap('orbit')
await p.reload();await p.waitForSelector("body[data-ready=yes]");await p.setViewportSize({width:390,height:844});await snap('mobile')
assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
