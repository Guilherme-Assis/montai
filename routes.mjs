import {readFileSync,readdirSync} from 'node:fs'

// Keep both HTML entry points usable as standalone downloads.
function paths(file,key){
 const html=readFileSync(new URL(file,import.meta.url),'utf8')
 const manifest=html.split('const '+key+'Paths=')[1].split('\n')[0]
 return Object.values(JSON.parse(manifest)).filter(Boolean)
}
export const files=new Map()
function add(path,source){
 if(files.has(path))throw Error('Rota duplicada '+path)
 files.set(path,source)
}
for(const p of ['','app/','totem/',...paths('index.html','kiosk').map(x=>x+'/')])add(p+'index.html','index.html')
for(const p of ['admin/',...paths('admin.html','admin').map(x=>'admin/'+x+'/')])add(p+'index.html','admin.html')
add('admin.html','admin.html')
const assets='apps/kiosk/assets/'
for(const name of readdirSync(new URL(assets,import.meta.url)))if(name.endsWith('.png'))add(assets+name,assets+name)
add('packages/builder/index.js','packages/builder/index.js')
add('404.html','404.html')
add('loja/index.html','index.html')
add('loja/don-burgueria/index.html','index.html')
add('cozinha/index.html','cozinha/index.html')
add('cozinha/sync.js','cozinha/sync.js')
add('menu/index.html','menu/index.html')
