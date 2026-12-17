// Public Data API credentials. This RPC only returns explicitly published menus.
const menuURL='https://kybyvwobohxznusyywcp.supabase.co/rest/v1/rpc/get_montai_menu'
const publishableKey='sb_publishable_EAaq07fmHX-QywIf6uh0LA_wW1jJ9Ni'
const mediaBase='https://kybyvwobohxznusyywcp.supabase.co/storage/v1/object/public/montai-media/'
function media(path){
 return typeof path==='string'&&/^[a-f0-9-]{36}\/(item|logo|background)\/[a-f0-9-]{36}\.(png|jpg|webp)$/.test(path)?mediaBase+path:null
}
function contrast(color){
 const [r,g,b]=color.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b>.179?'#090909':'#ffffff'
}
async function submit(payload){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),15000)
 try{
  const res=await fetch(menuURL.replace('get_montai_menu',payload.p_slug?'submit_shop_demo':'submit_montai_demo'),{
   method:'POST',signal:controller.signal,headers:{apikey:publishableKey,'Content-Type':'application/json'},
   body:JSON.stringify(payload)})
  if(!res.ok){
   if(res.status===400)return null
   throw Error('Falha de conexão')
  }
  const result=await res.json()
  if(!Number.isSafeInteger(result.ticket)||result.total!==payload.p_total)throw Error('Resposta inválida')
  return result
 }finally{clearTimeout(timer)}
}
async function loadMenu(slug='don-burgueria',request=fetch){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),15000)
 try{
  const response=await request(menuURL,{method:'POST',signal:controller.signal,
    headers:{apikey:publishableKey,'Content-Type':'application/json'},
    body:JSON.stringify({p_slug:slug})})
  if(!response.ok)throw Error('Falha ao buscar o cardápio')
  const menu=await response.json()
  if(menu?.slug&&menu.slug!==slug)throw Error('Loja incorreta')
  return createBuilder(menu)
 }finally{clearTimeout(timer)}
}
function createBuilder(menu,send=submit){
 if(!menu?.categories?.length)throw Error('Cardápio indisponível')
 const catalog=Object.create(null),prices=Object.create(null),categories=[]
 const extras={sides:[],drinks:[]}
 const images=Object.create(null),adjust=Object.create(null)
 const accent=/^#[0-9a-f]{6}$/i.test(menu.accent)?menu.accent:'#ff8848'
 const theme={brand:menu.brand||'Montaí',logo:media(menu.logo),background:media(menu.background),
  color:/^#[0-9a-f]{6}$/i.test(menu.backgroundColor)?menu.backgroundColor:'#101012',accent,ink:contrast(accent)}
 const paymentNames={pix:'Pix',card:'Cartão',cashier:'Caixa'}
 const payments=menu.methods.map(key=>paymentNames[key]).filter(Boolean)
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

 Object.assign(sizes,{
  aus:sizes.bottom,parm:sizes.bottom,butter:sizes.bottom,
  ausTop:sizes.top,parmTop:sizes.top,butterTop:sizes.top,
  sausage:sizes.beef,chicken:[67,56,10],veggie:sizes.beef,
  prato:sizes.cheddar,mozzarella:[64,54,9],arugula:sizes.lettuce,
  farofa:[60,60,3],crispy:[61,60,4],caramel:[61,58,4],rings:[64,58,6]
 })
 for(const id of ['bbq','ranch','sour','chimichurri','green','baconese','pesto'])sizes[id]=[59,49,2]
 for(const group of menu.categories){
  const items=[]
  for(const {code,label,detail,price,image,photo,scale=100,x=0,y=0} of group.items){
   if(!Number.isSafeInteger(price)||price<0)throw Error('Preço inválido')
   if(group.kind==='layer'){
    if(/^custom_[a-f0-9]{32}$/.test(code)&&Object.hasOwn(sizes,image)&&image!=='slate'&&!isBread(image))sizes[code]=sizes[image]
    if(!Object.hasOwn(sizes,image)||image==='slate'||!Object.hasOwn(sizes,code)||code==='slate')continue
    catalog[code]=label
    images[code]=media(photo)||image
    adjust[code]={scale:scale/100,x,y}
    prices[code]=price
    items.push(code)
   }else if(group.kind==='side'||group.kind==='drink'){
    extras[group.kind==='side'?'sides':'drinks'].push([label,detail||'',price,media(photo)||image,code])
   }
  }
  if(items.length)categories.push({label:group.label,items})
 }
 if(!categories.length)throw Error('Sem ingredientes disponíveis')
function change(stack,id,delta=1) {
 if(!Object.hasOwn(catalog,id))return stack
 const i=stack.lastIndexOf(id)
 if(delta<0)return i<0?stack:stack.filter((_,j)=>j!==i)
 if(!isBread(id))return [...stack,id]
 if(i>=0)return stack
 const pair=isBase(id)?bases.indexOf(id):tops.indexOf(id)
 const same=isBase(id)?isBase:isTop
 const next=stack.filter(k=>!same(k)).map(k=>isBase(k)?bases[pair]:isTop(k)?tops[pair]:k)
 return [...next.filter(k=>Object.hasOwn(catalog,k)),id]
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
    const a=adjust[id]||{scale:1,x:0,y:0}
    return {id,key:i+'-'+id,width:w*scale*a.scale,height:h*scale*a.scale,y:y+a.y*scale,x:a.x*scale}
  })
}
function total(stack) {
  return stack.reduce((sum,id)=>sum+prices[id],0)
}
const currency = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})
const money = cents => currency.format(cents/100)
return {theme,images,createSession,isTop,isBread,quote,cartTotal,describe,categories,catalog,change,layout,prices,total,money}
function quote(stack,auto=true){
 const match=breads[stack.find(isBase)]
 const lid=!stack.some(isTop)&&catalog[match]?match:undefined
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


function createSession(enabled=payments){
 const methods=['Pix','Cartão','Caixa'].filter(m=>enabled.includes(m))
 const demo='Demonstração • Nenhuma cobrança real'

 const fresh=()=>({page:'home',mode:'',cart:[],method:'',ticket:'',updated:Date.now()})
 const s=fresh()
 function goto(page){s.page=page;s.updated=Date.now()}
 function reset(){Object.assign(s,fresh())}
 function expired(now=Date.now()){
  return s.page!=='home' && s.page!=='sending' && now-s.updated>=(s.page==='receipt'?20000:90000)
 }
 function add(item){
  if(s.page!=='build'||!item.layers.length)return
  s.cart.push(quote(item.layers,false));goto('sides')
 }
 async function pay(){
  if(!['confirm','retry'].includes(s.page)||!methods.includes(s.method)||!s.cart.length)return
  if(s.cart.length>40||s.cart.some(x=>x.layers?.length>64)){goto('limit');return}
  goto('sending')
  try{
   const result=await send({...(menu.slug?{p_slug:menu.slug}:{}),p_request:menu.request_id,p_mode:s.mode==='Comer aqui'?'here':'takeaway',
    p_method:Object.keys(paymentNames).find(k=>paymentNames[k]===s.method),
    p_lines:s.cart.map(x=>x.layers||[x.code]),p_total:cartTotal(s.cart)})
   if(!result){goto('rejected');return}
   s.ticket=String(result.ticket).padStart(3,'0')
   goto('receipt')
  }catch{goto('retry')}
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
   for(const [name,detail,price,image,code] of extras[page]){
    const count=cart.filter(x=>x.code===code).length
    rows.push({name,detail:detail+' · '+money(price),image,count,
     more:()=>cart.push({name,detail,price,code,side,image}),less:()=>{
      const i=cart.map(x=>x.code).lastIndexOf(code)
      if(i>=0)cart.splice(i,1)
     }})
   }
   link(side?'Escolher bebidas':'Revisar carrinho',side?'drinks':'cart',true)
   link(side?'Ir direto ao carrinho':'Voltar aos acompanhamentos',side?'cart':'sides')
   return head(side?'Acompanhamentos':'Bebidas','Opcional · Quantidades para o pedido inteiro')
  }
  if(page==='cart'){
   let n=0
   const groups=new Map()
   const key=x=>JSON.stringify(x.layers||x.code)
   for(const item of cart){
    const k=key(item)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(item)
   }
   for(const [k,items] of groups){
    const item=items[0],count=items.length
    rows.push({name:item.name||'Lanche '+(++n),layers:item.layers,image:item.image,icon:item.side?'🍟':'🥤',
     detail:item.name?item.detail:describe(item),subtotal:money(item.price*count),count,
     more:()=>cart.push(item),less:()=>cart.splice(cart.indexOf(item),1),
     remove:()=>{for(let i=cart.length-1;i>=0;i--)if(key(cart[i])===k)cart.splice(i,1)}})
   }
   if(cart.length&&!methods.length)return Object.assign(head('Seu carrinho','Pagamento indisponível'),{actions:[{label:'Voltar à montagem',run:()=>goto('build')},{label:'Cancelar pedido',run:()=>goto('cancel')}]})
   if(cart.length&&methods.length)link('Escolher pagamento','payment',true)
   link('Voltar à montagem','build')
   link('Acompanhamentos e bebidas','sides')
   link('Alterar consumo','mode')
   link('Cancelar pedido','cancel')
   return head('Seu carrinho',cart.length?mode+'  •  '+cart.length+(cart.length===1?' item':' itens'):'Seu carrinho está vazio.')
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
  if(page==='sending')return head('Salvando pedido…','Aguarde a confirmação da sua senha.')
  if(page==='retry'){
   link('Tentar novamente',pay,true)
   link('Encerrar sessão',reset)
   return head('Sem confirmação','Tente de novo para recuperar a senha sem duplicar seu pedido.')
  }
  if(page==='limit'||page==='rejected'){
   link('Revisar carrinho','cart',true)
   link('Recomeçar',reset)
   return head('Pedido não registrado',page==='limit'?'Máximo de 40 itens e 64 camadas por lanche.':'Confira os itens ou recomece para atualizar o cardápio. Se o problema persistir, aguarde um minuto.')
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
   return head('Senha '+s.ticket,mode+' · '+method+' · '+(method==='Caixa'?'Pedido de teste salvo com pagamento pendente.':'Simulação aprovada. Pedido de teste salvo com pagamento pendente.')+' A tela inicial volta em 20 segundos.')
  }
 }
 return {s,screen,add,goto,expired,reset}
}

}
if(typeof module!=='undefined')module.exports={createBuilder,loadMenu}
