const {createBuilder,loadMenu}=require('./packages/builder')
const menu=require('./tests/menu.json')
let ticket=0
const fixture=createBuilder(menu,async()=>({ticket:++ticket}))
const test=require('node:test')
const assert=require('node:assert/strict')
const {layout,change}=fixture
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
const {catalog,prices,total,money}=fixture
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
 const {categories}=fixture
 assert.deepEqual(categories.flatMap(c=>c.items).sort(),Object.keys(catalog).sort())
 assert.equal(categories[0].items.length,4)
 assert.equal(categories.at(-1).items.length,4)
})
const {quote,cartTotal,describe}=fixture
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
 const {categories}=fixture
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
const {createSession}=fixture
function started(){
 const f=createSession()
 f.screen().actions[0].run()
 f.screen().rows[1].run()
 f.add(quote(['bottom','beef']))
 return f
}
test('extras, revisão e remoção recalculam o total',()=>{
 const f=started()
 f.screen().rows[0].more()
 f.screen().rows[0].more()
 f.screen().rows[0].less()
 f.screen().actions[0].run()
 f.screen().rows[2].more()
 f.screen().actions[0].run()
 assert.equal(cartTotal(f.s.cart),3097)
 f.screen().rows[1].remove()
 assert.equal(cartTotal(f.s.cart),2098)
})
test('não emite senha na falha e preserva sequência entre clientes',async()=>{
 const f=started()
 f.goto('payment');f.screen().rows[0].run();f.screen().actions[1].run()
 assert.equal(f.s.ticket,'')
 f.screen().actions[0].run()
 const approve=f.screen().actions[0].run
 await Promise.all([approve(),approve()])
 assert.equal(f.s.ticket,'001')
 assert.ok(f.expired(f.s.updated+20000))
 f.reset()
 assert.equal(f.s.cart.length,0)
 f.goto('mode');f.screen().rows[0].run();f.add(quote(['beef']))
 f.goto('payment');f.screen().rows[2].run();await f.screen().actions[0].run()
 assert.equal(f.s.ticket,'002')
 assert.match(f.screen().info,/pendente/)
})
test('meios configuráveis e expiração',()=>{
 const f=createSession(['Cartão'])
 f.goto('payment')
 assert.deepEqual(f.screen().rows.map(r=>r.name),['Cartão'])
 assert.equal(f.expired(f.s.updated+89999),false)
 assert.ok(f.expired(f.s.updated+90000))
})
test('usa o preço, nome, disponibilidade e meios do catálogo remoto', async()=>{
 const modified=structuredClone(menu)
 const group=modified.categories.find(c=>c.code==='protein')
 group.items[0].price=1234
 group.items[0].label='Novo nome'
 modified.categories.find(c=>c.code==='top').items.shift()
 modified.methods=['cashier']
 const m=await loadMenu('don-burgueria',async(url,opts)=>{
  assert.equal(JSON.parse(opts.body).p_slug,'don-burgueria')
  return {ok:true,json:async()=>modified}
 })
 assert.equal(m.catalog.beef,'Novo nome')
 assert.equal(m.quote(['bottom','beef']).price,1534)
 assert.equal(m.quote(['bottom']).addTop,false)
 assert.equal(m.catalog.top,undefined)
 const f=m.createSession()
 f.goto('payment')
 assert.deepEqual(f.screen().rows.map(r=>r.name),['Caixa'])
 assert.equal(fixture.prices.beef,900)
})
test('falha de conexão ou menu não publicado não utiliza preços locais',async()=>{
 await assert.rejects(loadMenu('x',async()=>({ok:false})))
 await assert.rejects(loadMenu('x',async()=>({ok:true,json:async()=>null})))
})
test('agrupa unidades iguais e recalcula quantidades e subtotais',()=>{
 const f=started()
 f.goto('cart')
 f.screen().rows[0].more()
 assert.equal(f.screen().rows.length,1)
 assert.equal(f.screen().rows[0].count,2)
 assert.equal(f.screen().rows[0].subtotal,fixture.money(2998))
 f.screen().rows[0].less()
 assert.equal(f.screen().rows[0].count,1)
 f.screen().rows[0].remove()
 assert.equal(f.s.cart.length,0)
})
test('repete a mesma requisição depois de perder a resposta',async()=>{
 const calls=[]
 const f=createBuilder({...menu,request_id:'uuid'},async body=>{
  calls.push(body)
  if(calls.length===1)throw Error('offline')
  return {ticket:42}
 }).createSession()
 f.goto('mode');f.screen().rows[1].run()
 f.add(quote(['bottom','beef']))
 f.screen().rows[0].more()
 f.goto('payment');f.screen().rows[2].run()
 await f.screen().actions[0].run()
 assert.equal(f.s.page,'retry')
 assert.equal(f.s.ticket,'')
 await f.screen().actions[0].run()
 assert.equal(f.s.ticket,'042')
 assert.deepEqual(calls[0],calls[1])
 assert.deepEqual(calls[0],{p_request:'uuid',p_mode:'takeaway',p_method:'cashier',p_total:2498,p_lines:[['bottom','beef','top'],['sides_1']]})
})
test('ingrediente cadastrado usa preço próprio e a imagem selecionada',()=>{
 const m=structuredClone(menu),id='custom_'+'a'.repeat(32)
 m.categories.find(c=>c.code==='protein').items.push({code:id,label:'Carne dupla',price:1245,image:'beef'})
 const b=createBuilder(m)
 assert.equal(b.quote([id]).price,1245)
 assert.equal(b.images[id],'beef')
 assert.equal(b.layout([id])[1].height,b.layout(['beef'])[1].height)
})
test('identidade e transformações de camada são isoladas por loja',()=>{
 const m=structuredClone(menu)
 const folder='a'.repeat(36),photo=folder+'/item/'+folder+'.png'
 Object.assign(m,{brand:'Teste',accent:'#111111',logo:folder+'/logo/'+folder+'.webp'})
 Object.assign(m.categories.find(c=>c.code==='protein').items[0],{photo,scale:80,x:-7,y:3})
 const b=createBuilder(m),original=fixture.layout(['beef'])[1],layer=b.layout(['beef'])[1]
 assert.equal(layer.x,-7)
 assert.equal(layer.y,original.y+3)
 assert.equal(layer.width,original.width*.8)
 assert.ok(b.images.beef.endsWith(photo))
 assert.equal(b.theme.ink,'#ffffff')
 assert.equal(fixture.images.beef,'beef')
 assert.equal(createBuilder({...m,logo:'https://example.org'}).theme.logo,null)
})
test('a loja do pedido é a mesma do menu',async()=>{
 let sent
 const f=createBuilder({...menu,slug:'outra-loja'},async payload=>{sent=payload;return {ticket:1}}).createSession()
 f.goto('mode');f.screen().rows[0].run();f.add(quote(['beef']))
 f.goto('payment');f.screen().rows[0].run();await f.screen().actions[0].run()
 assert.equal(sent.p_slug,'outra-loja')
 await assert.rejects(loadMenu('errada',async()=>({ok:true,json:async()=>({...menu,slug:'outra-loja'})})))
})
