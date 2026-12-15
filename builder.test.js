const test=require('node:test')
const assert=require('node:assert/strict')
const {layout,change}=require('./packages/builder')
const ids=s=>layout(s).map(x=>x.id)
test('inicia na pedra',()=>assert.deepEqual(ids([]),['slate']))
test('repetição e ordem',()=>{
 const a=['bacon','beef']
 const b=change(a,'bacon')
 assert.deepEqual(ids(b),['slate','bacon','beef','bacon'])
 assert.deepEqual(change(b,'bacon',-1),a)
})
test('pão envolve o recheio e não duplica',()=>{
 const a=['top','onion','bottom','cheddar']
 assert.deepEqual(ids(change(change(a,'top'),'bottom')),['slate','bottom','onion','cheddar','top'])
})
test('retirada e ingrediente inválido',()=>{
 assert.deepEqual(change([],'beef',-1),[])
 assert.deepEqual(change([],'unknown'),[])
})
test('montagem alta permanece enquadrada',()=>{
 for(const open of [true,false])for(let n=1;n<50;n++){
  const items=layout([...Array(n).fill('beef'),'top'],open)
  assert.ok(items.at(-1).y+items.at(-1).height*.3<100)
 }
})
