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
const {catalog,prices,total,money}=require('./packages/builder')
test('preços em centavos para todo o catálogo',()=>{
 for(const id of Object.keys(catalog)) assert.ok(Number.isSafeInteger(prices[id])&&prices[id]>0)
 assert.equal(total([]),0)
 assert.match(money(299),/R\$\s2,99/)
})
test('total acompanha adições, remoções e pão único',()=>{
 const base=['bottom','beef','cheddar','bacon','onion','sauce','top']
 assert.equal(total(change(base,'top')),2699)
 const doubled=change(base,'beef')
 assert.equal(total([...doubled,'lettuce','tomato']),3799)
 assert.equal(total(change(doubled,'beef',-1)),2699)
})
test('categorias cobrem o catálogo uma vez, da base ao topo',()=>{
 const {categories}=require('./packages/builder')
 assert.deepEqual(categories.flatMap(c=>c.items).sort(),Object.keys(catalog).sort())
 assert.equal(categories[0].items.length,4)
 assert.equal(categories.at(-1).items.length,4)
})
const {quote,cartTotal,describe}=require('./packages/builder')
test('fecha apenas com base, respeita opção e evita duplicidade',()=>{
 assert.equal(quote([]).price,0)
 assert.equal(quote(['beef']).price,900)
 assert.equal(quote(['bottom'],false).price,300)
 assert.equal(quote(['bottom','top']).price,599)
 assert.deepEqual(quote(['bottom','beef']).layers,['bottom','beef','top'])
})
test('sacola preserva as camadas e preços de cada montagem',()=>{
 const layers=['bottom','beef']
 const a=quote(layers)
 layers.push('beef')
 const b=quote(layers,false)
 assert.equal(cartTotal([a,b]),3599)
 assert.equal(describe(a),'Base brioche · Carne 130 g · Topo brioche')
 assert.equal(cartTotal([b]),2100)
})
test('cada base recebe o seu topo e trocar qualquer metade preserva recheios',()=>{
 const {categories}=require('./packages/builder')
 const bases=categories[0].items,tops=categories.at(-1).items
 bases.forEach((base,i)=>{
  const stack=[base,'chicken','prato']
  assert.deepEqual(quote(stack).layers,[...stack,tops[i]])
  assert.equal(quote(stack,false).price,total(stack))
  tops.forEach((top,j)=>{
   const changed=change(stack,top)
   assert.deepEqual(ids(changed),['slate',bases[j],'chicken','prato',top])
   assert.equal(quote(changed).price,total(changed))
   assert.deepEqual(ids(change(changed,base)),['slate',...stack,tops[i]])
  })
 })
})
test('todos os 33 PNGs estão registrados nas duas interfaces',()=>{
 const fs=require('node:fs')
 const names=['slate',...Object.keys(catalog)]
 assert.equal(names.length,33)
 const app=fs.readFileSync('apps/kiosk/App.js','utf8')
 for(const id of names){
  assert.ok(fs.existsSync('apps/kiosk/assets/'+id+'.png'))
  assert.ok(app.includes("require('./assets/"+id+".png')"))
  assert.ok(layout([id]).at(-1).height>0)
 }
})
