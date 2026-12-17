import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {files} from './routes.mjs'
const src=readFileSync(new URL('./cozinha/sync.js',import.meta.url),'utf8')
const ctx={URL,menuURL:'https://example.org/',document:{createElement:()=>({
 set textContent(s){this.innerHTML=s.replaceAll('<','&lt;')}
}),addEventListener(){}},window:{addEventListener(){}},$:()=>({})}
vm.runInNewContext(src,ctx)
test('cozinha publica a integração e preserva as linhas do pedido',()=>{
 assert.equal(files.get('cozinha/sync.js'),'cozinha/sync.js')
 const row=ctx.mapOrder({ticket:3,id:'a',stage:'preparing',mode:'takeaway',checked:['1.1'],lines:[
  {n:1,layers:[{label:'<carne>',category:'protein'},{label:'Base',category:'base'}]},
  {n:2,layers:[{label:'Bebida',category:'drinks'}]}
 ]})
 assert.equal(row.lines.length,2)
 assert.equal(row.lines[0].layers[0].name,'Base')
 assert.ok(row.checked.has(row.lines[0].layers[0].key))
 assert.ok(!row.lines[0].layers[1].name.includes('<'))
 assert.ok(row.lines[1].extra)
 assert.equal(row.stage,1)
})
