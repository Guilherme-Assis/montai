import http from 'node:http'
import {createReadStream} from 'node:fs'
import {files} from './routes.mjs'
const routes=new Map()
for(const [name,file] of files){
 routes.set('/'+name,file)
 if(name.endsWith('/index.html')||name==='index.html'){
  const dir='/'+name.slice(0,-10)
  routes.set(dir,file)
  if(dir!=='/')routes.set(dir.slice(0,-1),file)
 }
}
http.createServer((req,res)=>{
 const path=req.url.split('?')[0].replace(/^\/montai(?=\/|$)/,'')||'/'
 if(path==='/cozinha')return res.writeHead(308,{Location:'cozinha/'}).end()
 if(path==='/menu')return res.writeHead(308,{Location:'menu/'}).end()
 const file=routes.get(path)||(/^\/loja\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z-]+)?\/?$/.test(path)?'index.html':null)
 if(!file)return res.writeHead(404).end()
 const mime=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'image/png'
 res.setHeader('Content-Type',mime)
 createReadStream(new URL(file,import.meta.url)).on('error',()=>res.destroy()).pipe(res)
}).listen(4173,'127.0.0.1',()=>console.log('Montaí http://127.0.0.1:4173'))
