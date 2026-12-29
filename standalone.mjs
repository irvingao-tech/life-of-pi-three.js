import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync('dist/'+name,'utf8')
let html=read('index.html')
const src=html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]
const css=html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]
let js=read(src).replace('./tide.mp3','data:audio/mpeg;base64,'+readFileSync('public/tide.mp3').toString('base64'))
let models={}
for(let name of ['whale','tiger','man'])models[name]='data:model/gltf-binary;base64,'+readFileSync('public/'+name+'.glb').toString('base64')
html=html.replace(/<script type="module"[^>]+><\/script>/,'')
 .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+read(css)+'</style>')
 .replace('</body>',()=>'<script>globalThis.piFiles='+JSON.stringify(models)+'</script><script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body>')
writeFileSync('Life-of-Pi.html',html)
