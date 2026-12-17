// The login and the Realtime channel live only while this tab is open.
const phases=['queued','preparing','ready','completed']
const endpoint=new URL(menuURL).origin
const login=$('#login')
let client,connection=null,opening=false
function message(text){
 $('#connection').textContent=text
}
async function sdk(){
 if(client)return client
 if(!window.supabase)await new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  tag.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/dist/umd/supabase.js'
  tag.integrity='sha384-l7yJnh/cWKcqeTC5adHUdc5b+J4Kb2QTGRSkCQehn1YT5xEFlrgwnXOYuvrtI1F6'
  tag.crossOrigin='anonymous'
  tag.onload=resolve
  tag.onerror=reject
  document.head.append(tag)
 })
 client=window.supabase.createClient(endpoint,publishableKey,{
  auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}
 })
 client.auth.onAuthStateChange(event=>{
  if(event==='SIGNED_OUT'&&connection)disconnect('Sessão encerrada. Entre novamente.')
 })
 return client
}
function escapeLabel(value){
 const node=document.createElement('span')
 node.textContent=String(value)
 return node.innerHTML
}
function mapOrder(row){
 const lines=(row.lines||[]).map(line=>{
  const layers=line.layers.map((x,i)=>({...x,key:line.n+'.'+i,name:escapeLabel(x.label)}))
  // The order records touches. Bread encloses the fillings in the builder.
  const rank=x=>x.category==='base'?-1:x.category==='top'?1:0
  layers.sort((a,b)=>rank(a)-rank(b))
  return {layers,extra:['sides','drinks'].includes(layers[0]?.category)}
 })
 return {id:Number(row.ticket),uuid:row.id,stage:phases.indexOf(row.stage),take:Number(row.mode==='takeaway'),
  since:Date.parse(row.since),checked:new Set(row.checked),lines}
}
function liveProduct(o,line,index,open=false){
 const model=connection?.model
 const ids=line.layers.map(x=>x.code)
 if(!model||!ids.every(k=>Object.hasOwn(model.images,k)))return ''
 const parts=model.layout(ids,open)
 return '<figure aria-hidden="true">'+parts.map((l,i)=>{
  const image=model.images[l.id]||'slate'
  const src=image.startsWith('https://')?image:'../apps/kiosk/assets/'+image+'.png'
  const y=open?8+80*i/ids.length:l.y
  return '<img alt="" src="'+src+'" style="width:'+l.width+'%;height:'+l.height+'%;bottom:'+y+'%;left:'+(50+l.x)+'%">'
 }).join('')+'</figure>'
}
function liveLine(o,line,index,open){
 const name=line.extra?'Acompanhamento ou bebida':'Lanche '+(index+1)
 const pic=line.extra?'':liveProduct(o,line,index,open)
 const content=pic+'<span><b>'+name+'</b>'+(!tv&&!open?'<small>Ver pedido</small>':'')+'</span>'
 const heading=tv||open?'<div class="product">'+content+'</div>':'<button class="product" data-open="'+o.id+'">'+content+icon('next')+'</button>'
 const list=line.layers.map(x=>{
  const checked=o.checked.has(x.key)
  if(tv||o.stage===3)return '<span class="part">'+(checked?'✓ ':'')+x.name+'</span>'
  return '<label><input type="checkbox" data-ticket="'+o.id+'" data-key="'+x.key+'" '+(checked?'checked':'')+'>'+x.name+'</label>'
 }).join('')
 return heading+'<div class="ingredients">'+list+'</div>'
}
function liveCard(o,open=false){
 return '<article><div class="row"><strong>#'+String(o.id).padStart(3,'0')+'</strong><span class="mode">'+mode(o)+'</span>'+
 (o.stage===3?'':'<div class="push" data-clock="'+o.id+'"></div>')+
 (open?'<button class="square" aria-label="Fechar" onclick="this.closest(\'dialog\').close()">'+icon('close')+'</button>':'')+'</div>'+
 o.lines.map((line,i)=>liveLine(o,line,i,open)).join('')+action(o)+'</article>'
}
function liveDetail(o){
 const d=$('dialog')
 const scroll=d.scrollTop
 d.dataset.uuid=o.uuid
 d.style.setProperty('--tone',tones[o.stage])
 d.innerHTML=liveCard(o,true)
 if(!d.open)d.showModal()
 d.scrollTop=scroll
}
function controls(){
 const lock=connection&&(connection.offline||connection.writing)
 document.querySelectorAll('[data-advance],[data-ticket]').forEach(el=>el.disabled=!!lock)
}
function disconnect(reason=''){
 const c=connection
 connection=null
 document.body.classList.remove('linked')
 if(c){
  clearInterval(c.poll)
  client.removeChannel(c.channel).catch(()=>{})
 }
 $('dialog').close()
 $('#toast').hidden=true
 $('#loginError').textContent=reason
 $('#password').value=''
 $('#choose').hidden=true
 $('#signin').hidden=false
 $('#stores').replaceChildren()
 $('#shop').textContent='Don Burgueria'
 $('#demo').textContent='Demonstração local'
 $('#link').textContent='Conectar'
 $('#add').hidden=$('#reset').hidden=false
 message('')
 orders=[];render()
 if(!login.open)login.showModal()
}
async function end(reason){
 disconnect(reason)
 if(client)await client.auth.signOut({scope:'local'}).catch(()=>{})
}
function stateLabel(c){
 if(c.offline)return 'Sem conexão · ações pausadas'
 if(c.writing)return 'Salvando…'
 return c.realtime?'● Ao vivo':'Atualização a cada 5 s'
}
async function refresh(c){
 if(c!==connection)return
 if(c.reading||c.writing){c.again=true;return}
 c.reading=true;c.again=false
 try{
  const {data,error,status}=await client.rpc('kitchen_queue',{p_store:c.store,p_demo:c.demo}).abortSignal(AbortSignal.timeout(12000))
  if(c!==connection)return
  if(status===403||status===401||error?.code==='42501')return end('Acesso expirado ou revogado.')
  if(error)throw error
  if(c.writing){c.again=true;return}
  const signature=JSON.stringify(data)
  c.offline=false
  if(signature!==c.signature){
   const next=data.map(mapOrder)
   if(c.signature&&next.some(o=>o.stage===0&&!orders.some(prev=>prev.uuid===o.uuid))){
    chime();page=0
   }
   c.signature=signature
   orders=next
   const d=$('dialog')
   if(d.open){
    const current=orders.find(o=>o.uuid===d.dataset.uuid)
    if(!current||current.stage===3)d.close()
    else liveDetail(current)
   }
   render()
  }
 }catch{
  if(c===connection)c.offline=true
 }finally{
  c.reading=false
  if(c===connection){
   controls();message(stateLabel(c))
   if(c.again&&!c.writing)setTimeout(()=>refresh(c),100)
  }
 }
}
function subscribe(store,demo,name){
 document.body.classList.add('linked')
 const c=connection={store,demo,offline:true}
 orders=[];filter=0;page=0
 $('dialog').close();$('#toast').hidden=true
 $('#link').textContent='Sair'
 $('#demo').textContent=demo?'Teste sincronizado':'Vendas pagas'
 $('#shop').textContent=name
 $('#add').hidden=$('#reset').hidden=true
 message('Conectando…')
 render();login.close()
 c.channel=client.channel('kitchen-'+store+'-'+Date.now()).on('postgres_changes',{
  event:'*',schema:'public',table:'orders',filter:'restaurant_id=eq.'+store
 },()=>refresh(c)).subscribe(status=>{
  if(connection!==c)return
  c.realtime=status==='SUBSCRIBED'
  c.last=Date.now()
  refresh(c)
 })
 c.poll=setInterval(()=>{
  if(!c.realtime||c.offline||Date.now()-c.last>=30000){
   c.last=Date.now();refresh(c)
  }
 },5000)
 refresh(c)
 client.from('catalog_items').select('code,label,image_key,photo_path,scale_pct,shift_x,shift_y').eq('restaurant_id',store)
 .then(({data})=>{
  if(connection!==c||!data)return
  const items=data.map(x=>({...x,price:0,image:x.image_key,photo:x.photo_path,scale:x.scale_pct,x:x.shift_x,y:x.shift_y}))
  try{c.model=createBuilder({methods:[],categories:[{kind:'layer',items}]});render();controls()}catch{}
 })
}
async function writeOrder(o,key,value){
 const c=connection
 if(!c||tv||c.writing||c.offline||!o||o.stage>=3)return
 const args={p_store:c.store,p_order:o.uuid}
 if(key){
  const [p_line,p_index]=key.split('.').map(Number)
  Object.assign(args,{p_line,p_index,p_value:value})
 }else Object.assign(args,{p_from:phases[o.stage],p_to:phases[o.stage+1]})
 c.writing=true;controls();message(stateLabel(c))
 let failed=false
 try{
  const {error}=await client.rpc(key?'kitchen_check':'advance_montai_order',args).abortSignal(AbortSignal.timeout(12000))
  if(error)throw error
  if(!key&&c===connection)$('dialog').close()
 }catch{failed=true}
 if(c!==connection)return
 c.writing=false
 c.signature=null
 await refresh(c)
 if(failed&&c===connection){
  message('Alteração não confirmada. Confira a fila.')
  if(c.offline){render();controls()}
 }
}
document.addEventListener('change',e=>{
 if(connection&&e.target.dataset.key){
  const input=e.target
  const o=orders.find(x=>x.id===Number(input.dataset.ticket))
  writeOrder(o,input.dataset.key,input.checked)
 }
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&connection)refresh(connection)})
window.addEventListener('online',()=>{if(connection)refresh(connection)})
window.addEventListener('offline',()=>{if(connection){connection.offline=true;message(stateLabel(connection));controls()}})
$('#link').onclick=()=>connection?end(''):disconnect()
login.oncancel=e=>e.preventDefault()
$('#local').onclick=()=>{
 if(client)client.auth.signOut({scope:'local'}).catch(()=>{})
 login.close()
 if(!readState())reset()
 display(tv)
}
$('#signin').onsubmit=async e=>{
 e.preventDefault()
 if(opening)return
 opening=true
 const form=e.currentTarget
 form.querySelector('button').disabled=$('#local').disabled=true
 $('#loginError').textContent='Entrando…'
 try{
  const api=await sdk()
  const name=$('#user').value.trim()
  const {error}=await api.auth.signInWithPassword({email:name.toLowerCase()==='admin'?'admin@montai.invalid':name,password:$('#password').value})
  if(error)throw error
  const claim=await api.rpc('manage_montai_store',{p_store:null,p_action:'access',p_data:{}})
  if(claim.error)throw claim.error
  const {data,error:err}=await api.from('memberships').select('restaurant_id,role,restaurants!inner(name)').in('role',['owner','manager','kitchen'])
  if(err)throw err
  if(!data.length){await end('Esta conta não tem acesso à cozinha.');return}
  $('#stores').replaceChildren(...data.map(m=>new Option(m.restaurants.name,m.restaurant_id)))
  $('#signin').hidden=true;$('#choose').hidden=false;$('#loginError').textContent=''
 }catch{
  $('#loginError').textContent='Não foi possível entrar. Verifique a conexão e os dados de acesso.'
 }finally{
  $('#password').value=''
  opening=false
  form.querySelector('button').disabled=$('#local').disabled=false
 }
}
$('#choose').onsubmit=e=>{
 e.preventDefault()
 const option=$('#stores').selectedOptions[0]
 if(option)subscribe(option.value,$('#environment').value==='demo',option.text)
}
$('#back').onclick=()=>end('')
