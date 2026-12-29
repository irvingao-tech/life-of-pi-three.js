import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const detail=process.argv.includes('--detail')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1080,height:720},offline:true})
 await p.goto(pathToFileURL('Life-of-Pi.html').href+(detail?'?detail':''))
 await p.waitForSelector('body[data-ready=yes]')
 await p.selectOption('#quality',{value:'1'},{force:true,timeout:1200}).catch(()=>p.evaluate(()=>{let q=document.querySelector('#quality');q.value=1;q.dispatchEvent(new Event('change'))}))
 await p.keyboard.press('h')
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','pipe:0','-ss',detail?'4':'0','-i','public/tide.mp3','-shortest','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',detail?'checks/Whale-dive.mp4':'checks/Life-of-Pi.mp4'],{stdio:['pipe','ignore','inherit']})
 const exit=once(ff,'exit')
 for(let i=detail?96:0;i<(detail?252:384);i++){
  const img=await p.evaluate(async i=>{
   const el=document.querySelector('#seek')
   el.value=i/24;el.dispatchEvent(new Event('input'))
   return new Promise(resolve=>requestAnimationFrame(()=>resolve(document.querySelector('#sea').toDataURL('image/jpeg',.96).split(',')[1])))
  },i)
  if(!ff.stdin.write(Buffer.from(img,'base64')))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 if((await exit)[0])throw Error('encoding failed')
}finally{await browser.close()}
