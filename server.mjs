import http from 'node:http'
import {createReadStream, readdirSync} from 'node:fs'
const assets = new URL('./apps/kiosk/assets/', import.meta.url)
const routes = new Map(readdirSync(assets).filter(file => file.endsWith('.png'))
  .map(file => ['/apps/kiosk/assets/'+file, new URL(file, assets)]))
routes.set('/', new URL('./index.html', import.meta.url))
routes.set('/packages/builder/index.js',new URL('./packages/builder/index.js',import.meta.url))
http.createServer((req,res)=>{
 const file = routes.get(req.url)
 if(!file) return res.writeHead(404).end()
 res.setHeader('Content-Type', req.url==='/'?'text/html; charset=utf-8':req.url.endsWith('.js')?'text/javascript':'image/png')
 createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}).listen(4173,'127.0.0.1',()=>console.log('Montaí http://127.0.0.1:4173'))
