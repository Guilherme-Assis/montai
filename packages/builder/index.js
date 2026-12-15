const catalog = {
  bottom: 'Base brioche', beef: 'Carne 130 g', cheddar: 'Cheddar',
  bacon: 'Bacon', lettuce: 'Alface', tomato: 'Tomate',
  onion: 'Cebola roxa', sauce: 'Molho da casa', top: 'Topo brioche'
}
const sizes = {
  slate:[92,64,0], bottom:[63,49,9], sauce:[59,39,2], lettuce:[70,44,4],
  beef:[64,51,9], cheddar:[65,42,4], bacon:[68,43,4], tomato:[62,38,4],
  onion:[56,35,3], top:[65,63,12]
}

const breads={bottom:'top',aus:'ausTop',parm:'parmTop',butter:'butterTop'}
const bases=Object.keys(breads), tops=Object.values(breads)
const isBase=id=>bases.includes(id)
const isTop=id=>tops.includes(id)
const isBread=id=>isBase(id)||isTop(id)
const extra=[
 ['aus','Australiano',350,'bottom'],['ausTop','Topo australiano',349,'top'],
 ['parm','Manteiga com parmesão',350,'bottom'],['parmTop','Topo com parmesão',349,'top'],
 ['butter','Manteiga',250,'bottom'],['butterTop','Topo manteiga',249,'top'],
 ['sausage','Linguiça artesanal 130 g',1000,'beef'],
 ['chicken','Frango empanado',1050,[67,56,10]],
 ['veggie','Vegetariano',1200,'beef'],
 ['prato','Queijo prato',300,'cheddar'],
 ['mozzarella','Muçarela empanada 130 g',950,[64,54,9]],
 ['arugula','Rúcula',150,'lettuce'],
 ['farofa','Farofa de bacon',300,[60,60,3]],
 ['crispy','Cebola crispy',300,[61,60,4]],
 ['caramel','Cebola caramelizada',300,[61,58,4]],
 ['rings','Onion rings',450,[64,58,6]],
 ['bbq','Barbecue',300],['ranch','Ranch',350],['sour','Sour cream',400],
 ['chimichurri','Chimichurri',250],['green','Maionese verde',200],
 ['baconese','Baconese',400],['pesto','Pesto',500]
]
for(const [id,name,,shape] of extra){
 catalog[id]=name
 sizes[id]=Array.isArray(shape)?shape:sizes[shape]||[59,49,2]
}
function change(stack,id,delta=1) {
 if(!Object.hasOwn(catalog,id))return stack
 const i=stack.lastIndexOf(id)
 if(delta<0)return i<0?stack:stack.filter((_,j)=>j!==i)
 if(!isBread(id))return [...stack,id]
 if(i>=0)return stack
 const pair=isBase(id)?bases.indexOf(id):tops.indexOf(id)
 const same=isBase(id)?isBase:isTop
 const next=stack.filter(k=>!same(k)).map(k=>isBase(k)?bases[pair]:isTop(k)?tops[pair]:k)
 return [...next,id]
}
// A lista registra os toques. As metades do pão envolvem o recheio.
function layout(stack,open=false) {
  const keys=['slate',...stack]
  const rank=k=>k==='slate'?-2:isBase(k)?-1:isTop(k)?1:0
  const indices=keys.map((_,i)=>i).sort((a,b)=>rank(keys[a])-rank(keys[b]))
  const gap=open?10:0
  const height=stack.reduce((s,k)=>s+sizes[k][2]+gap,0)
  const scale=Math.min(1,76/(height+41))
  let y=height*scale<40?44-height*scale/2:24*scale
  return indices.map(i=>{
    const id=keys[i], [w,h,step]=sizes[id]
    if(i) y+=(step+gap)*scale
    return {id,key:i+'-'+id,width:w*scale,height:h*scale,y}
  })
}
// Preços de demonstração em centavos por unidade.
const prices = Object.freeze({
  bottom:300, beef:900, cheddar:350, bacon:500, lettuce:100,
  tomato:100, onion:150, sauce:200, top:299,
  ...Object.fromEntries(extra.map(([id,,price])=>[id,price]))
})
function total(stack) {
  return stack.reduce((sum,id)=>sum+prices[id],0)
}
const currency = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})
const money = cents => currency.format(cents/100)
const categories = [
  {label:'Pão', items:bases},
  {label:'Carnes', items:['beef','sausage','chicken','veggie']},
  {label:'Queijos', items:['cheddar','prato','mozzarella']},
  {label:'Adicionais', items:['bacon','lettuce','tomato','onion','arugula','farofa','crispy','caramel','rings']},
  {label:'Molhos', items:['sauce','bbq','ranch','sour','chimichurri','green','baconese','pesto']},
  {label:'Pão de cima', items:tops}
]
const builder={createSession,isTop,isBread,quote,cartTotal,describe,categories,catalog,change,layout,prices,total,money}
if(typeof module!=='undefined') module.exports=builder

function quote(stack,auto=true){
 const lid=stack.some(isTop)?undefined:breads[stack.find(isBase)]
 const addTop=auto && !!lid
 const layers=addTop?[...stack,lid]:[...stack]
 return {lid,layers,addTop,price:total(layers)}
}
function cartTotal(cart){
 return cart.reduce((sum,item)=>sum+item.price,0)
}
function describe(item){
 return layout(item.layers).slice(1).map(layer=>catalog[layer.id]).join(' · ')
}

// Simulador local do totem. A numeração dura até o app ser recarregado.
function createSession(enabled=['Pix','Cartão','Caixa']){
 const extras={
  sides:[['Batata palito','150 g',999],['Batata rústica','Porção média',1099],['Onion rings','Porção média',1299,'rings'],['Nuggets','8 unidades',1599]],
  drinks:[['Coca-Cola','310 ml',699],['Coca-Cola Zero','310 ml',699],['Guaraná Kuat','310 ml',599],['Água mineral','500 ml',450]]
 }
 const methods=['Pix','Cartão','Caixa'].filter(m=>enabled.includes(m))
 const demo='Demonstração • Nenhuma cobrança real'
 let serial=0
 const fresh=()=>({page:'home',mode:'',cart:[],method:'',ticket:'',updated:Date.now()})
 const s=fresh()
 function goto(page){s.page=page;s.updated=Date.now()}
 function reset(){Object.assign(s,fresh())}
 function expired(now=Date.now()){
  return s.page!=='home' && now-s.updated>=(s.page==='receipt'?20000:90000)
 }
 function add(item){
  if(s.page!=='build'||!item.layers.length)return
  s.cart.push(quote(item.layers,false));goto('sides')
 }
 function pay(){
  if(s.page!=='confirm'||!methods.includes(s.method)||!s.cart.length)return
  s.ticket=String(++serial).padStart(3,'0')
  goto('receipt')
 }
 function screen(){
  const {page,mode,cart,method}=s
  const amount=money(cartTotal(cart))
  const rows=[],actions=[]
  const link=(label,target,primary=false)=>actions.push({label,run:typeof target==='function'?target:()=>goto(target),primary})
  const option=(name,detail,run)=>rows.push({name,detail,run})
  const head=(title,info='')=>({title,info,rows,actions,amount})
  if(page==='home'){
   link('Toque para começar','mode',true)
   return head('Seu lanche, do seu jeito.','Escolha cada camada e veja seu lanche ganhar forma.')
  }
  if(page==='mode'){
   for(const m of ['Comer aqui','Para levar'])option(m,m==='Comer aqui'?'Consumir no restaurante':'Retirar no balcão',()=>{s.mode=m;goto('build')})
   link('Voltar',reset)
   return head('Onde vai comer?')
  }
  if(extras[page]){
   const side=page==='sides'
   for(const [name,detail,price,image] of extras[page]){
    const count=cart.filter(x=>x.name===name).length
    rows.push({name,detail:detail+' · '+money(price),image,count,
     more:()=>cart.push({name,detail,price}),less:()=>{
      const i=cart.map(x=>x.name).lastIndexOf(name)
      if(i>=0)cart.splice(i,1)
     }})
   }
   link(side?'Escolher bebidas':'Revisar carrinho',side?'drinks':'cart',true)
   link(side?'Ir direto ao carrinho':'Voltar aos acompanhamentos',side?'cart':'sides')
   return head(side?'Acompanhamentos':'Bebidas','Opcional · Quantidades para o pedido inteiro')
  }
  if(page==='cart'){
   let n=0
   cart.forEach((item,i)=>rows.push({name:(item.name||'Lanche '+(++n))+' · '+money(item.price),
    detail:item.name?item.detail:describe(item),remove:()=>cart.splice(i,1)}))
   if(cart.length&&methods.length)link('Escolher pagamento','payment',true)
   link('Voltar à montagem','build')
   link('Acompanhamentos e bebidas','sides')
   link('Alterar consumo','mode')
   link('Cancelar pedido','cancel')
   return head('Seu carrinho',cart.length?mode:'Seu carrinho está vazio.')
  }
  if(page==='payment'){
   const hint={Pix:'Simular pagamento por Pix',Cartão:'Simular pagamento na maquininha',Caixa:'Pagar no balcão com a senha'}
   for(const m of methods)option(m,hint[m],()=>{s.method=m;goto('confirm')})
   link('Voltar ao carrinho','cart')
   return head('Como vai pagar?',demo)
  }
  if(page==='confirm'){
   const cash=method==='Caixa'
   link(cash?'Emitir senha pendente':'Simular aprovação',pay,true)
   if(!cash)link('Simular falha','failed')
   link('Trocar pagamento','payment')
   return head(method+' · '+mode,cash?'O pedido ficará pendente até a confirmação do caixa.':demo)
  }
  if(page==='failed'){
   link('Tentar novamente','confirm',true)
   link('Trocar pagamento','payment')
   return head('Pagamento não aprovado','Falha simulada. Seus itens continuam no carrinho.')
  }
  if(page==='cancel'){
   link('Continuar pedido','cart',true);link('Sim, cancelar',reset)
   return head('Cancelar o pedido?','A montagem e o carrinho serão apagados.')
  }
  if(page==='receipt'){
   link('Novo pedido',reset,true)
   return head('Senha '+s.ticket,mode+' · '+method+' · '+(method==='Caixa'?'Pagamento pendente. Apresente a senha no caixa.':'Pagamento aprovado na simulação.')+' A tela inicial volta em 20 segundos.')
  }
 }
 return {s,screen,add,goto,expired,reset}
}
