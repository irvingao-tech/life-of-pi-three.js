import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
const p=await b.newPage({viewport:{width:1440,height:900},offline:true})
p.on('pageerror',e=>errors.push(e.message.slice(0,140)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
await p.addInitScript(()=>{const Original=Audio;window.Audio=class extends Original{constructor(src){super(src);window.mix=this}}})
await p.goto(pathToFileURL('Life-of-Pi.html').href)
await p.waitForSelector('body[data-ready=yes]')
await p.click('#begin')
await p.waitForFunction(()=>window.mix.currentTime>.3)
await p.click('#sound')
assert(await p.evaluate(()=>window.mix.paused))
await p.click('#sound')
await p.waitForFunction(()=>!window.mix.paused)
await p.keyboard.press('Space')
await p.click('#chapters button:nth-child(3)')
await p.keyboard.press('h')
await p.waitForTimeout(500)
await p.screenshot({path:'checks/hero.jpg',quality:94})
await p.keyboard.press('h')
await p.locator('#seek').evaluate(el=>{el.value=15.8;el.dispatchEvent(new Event('input'))})
await p.click('#play')
await p.waitForFunction(()=>+document.querySelector('#seek').value<5)
console.log('Offline, playback, sound, loop OK')
}finally{console.log('Browser errors:',errors);await b.close();assert.deepEqual(errors,[])}
