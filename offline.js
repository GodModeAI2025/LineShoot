import {readFileSync,writeFileSync} from 'node:fs'

const read=file=>readFileSync(new URL('./docs/'+file,import.meta.url))
const image=file=>'data:image/png;base64,'+read(file).toString('base64')
const imports={}
function bundle(file) {
  const name='hellwave/'+file
  if(!imports[name]) {
    const source=read(file).toString()
      .replace(/from '\.\/([\w.-]+\.js)(?:\?v=\d+)?'/g,(_,dependency)=>"from '"+bundle(dependency)+"'")
      .replace(/'([\w-]+\.png)'/g,(_,file)=>"'"+image(file)+"'")
    imports[name]='data:text/javascript;base64,'+Buffer.from(source).toString('base64')
  }
  return name
}
const entry=bundle('game.js')
const css=read('style.css').toString().replace(/url\(([\w-]+\.png)\)/g,(_,file)=>'url('+image(file)+')')
const html=read('index.html').toString()
  .replace(/  <link rel="(?:icon|preload)".*\n/g,'')
  .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
  .replace(/<script type="module" src=.*?<\/script>/,()=>
    '<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">import "'+entry+'"</script>')
  .replace('</body>',()=>'<!--\n'+read('../LICENSE')+'\n'+read('THREE-LICENSE.txt')+'\n-->\n</body>')
writeFileSync('LineShoot.html',html)
