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
function change(stack,id,delta=1) {
  if (!Object.hasOwn(catalog,id)) return stack
  const i=stack.lastIndexOf(id)
  if (delta<0) return i<0 ? stack : stack.filter((_,j)=>j!==i)
  if (i>=0 && (id==='bottom'||id==='top')) return stack
  return [...stack,id]
}
// A lista registra os toques. As metades do pão envolvem o recheio.
function layout(stack,open=false) {
  const keys=['slate',...stack]
  const rank=k=>({slate:-2,bottom:-1,top:1}[k]||0)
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
  tomato:100, onion:150, sauce:200, top:299
})
function total(stack) {
  return stack.reduce((sum,id)=>sum+prices[id],0)
}
const currency = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})
const money = cents => currency.format(cents/100)
const categories = [
  {label:'Pão', items:['bottom']},
  {label:'Carnes', items:['beef']},
  {label:'Queijos', items:['cheddar']},
  {label:'Adicionais', items:['bacon','lettuce','tomato','onion']},
  {label:'Molhos', items:['sauce']},
  {label:'Pão de cima', items:['top']}
]
const builder={quote,cartTotal,describe,categories,catalog,change,layout,prices,total,money}
if(typeof module!=='undefined') module.exports=builder

function quote(stack,auto=true){
 const addTop=auto && stack.includes('bottom') && !stack.includes('top')
 const layers=addTop?[...stack,'top']:[...stack]
 return {layers,addTop,price:total(layers)}
}
function cartTotal(cart){
 return cart.reduce((sum,item)=>sum+item.price,0)
}
function describe(item){
 return layout(item.layers).slice(1).map(layer=>catalog[layer.id]).join(' · ')
}
