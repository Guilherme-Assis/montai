import React,{useState} from 'react'
import {ImageBackground,AppState,Easing,Animated,ScrollView,View,Text,Pressable,Image,useWindowDimensions} from 'react-native'
const {loadMenu}=require('../../packages/builder')
const art={
 arugula:require('./assets/arugula.png'),
 aus:require('./assets/aus.png'),
 ausTop:require('./assets/ausTop.png'),
 baconese:require('./assets/baconese.png'),
 bbq:require('./assets/bbq.png'),
 butter:require('./assets/butter.png'),
 butterTop:require('./assets/butterTop.png'),
 caramel:require('./assets/caramel.png'),
 chicken:require('./assets/chicken.png'),
 chimichurri:require('./assets/chimichurri.png'),
 crispy:require('./assets/crispy.png'),
 farofa:require('./assets/farofa.png'),
 green:require('./assets/green.png'),
 mozzarella:require('./assets/mozzarella.png'),
 parm:require('./assets/parm.png'),
 parmTop:require('./assets/parmTop.png'),
 pesto:require('./assets/pesto.png'),
 prato:require('./assets/prato.png'),
 ranch:require('./assets/ranch.png'),
 rings:require('./assets/rings.png'),
 sausage:require('./assets/sausage.png'),
 sour:require('./assets/sour.png'),
 veggie:require('./assets/veggie.png'),

 slate:require('./assets/slate.png'),bottom:require('./assets/bottom.png'),
 top:require('./assets/top.png'),beef:require('./assets/beef.png'),
 sauce:require('./assets/sauce.png'),lettuce:require('./assets/lettuce.png'),
 bacon:require('./assets/bacon.png'),onion:require('./assets/onion.png'),
 tomato:require('./assets/tomato.png'),cheddar:require('./assets/cheddar.png')
}
const orange='#ff8644',white='#fff6eb',panel='#272528'
const Theme=React.createContext({accent:orange,ink:'#23150e'})
const source=id=>id?.startsWith('https://')?{uri:id}:art[id]
function Logo({theme}){
 return <View style={{flexDirection:'row',alignItems:'center',gap:8,flexShrink:1}}>
  {!!theme.logo&&<Image source={{uri:theme.logo}} resizeMode="contain" style={{width:44,height:44}}/>}
  <Text numberOfLines={1} style={{...title,flexShrink:1,fontStyle:'italic',color:white,fontSize:26}}>{theme.brand}</Text>
 </View>
}
const row={flexDirection:'row',alignItems:'center',gap:8}
const title={color:white,fontWeight:'800',fontSize:20}
function Btn({text,onPress,active,disabled,label}){
 const {accent:orange,ink}=React.useContext(Theme)
 return <Pressable accessibilityRole="button" accessibilityLabel={label||text} disabled={disabled} onPress={onPress}
 style={{paddingHorizontal:13,minWidth:44,minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:18,backgroundColor:active?orange:panel,opacity:disabled ? .48 : 1}}>
 <Text style={{color:active?ink:white,fontWeight:'700'}}>{text}</Text></Pressable>
}
function Layer({item,w,open,index}){
 const drop=React.useRef(new Animated.Value(item.id==='slate'?0:1)).current
 React.useEffect(()=>{
  Animated.sequence([
   Animated.timing(drop,{toValue:0,duration:290,easing:Easing.in(Easing.quad),useNativeDriver:true}),
   Animated.timing(drop,{toValue:0.035,duration:75,easing:Easing.out(Easing.quad),useNativeDriver:true}),
   Animated.timing(drop,{toValue:0,duration:90,easing:Easing.in(Easing.quad),useNativeDriver:true})
  ]).start()
 },[drop])
 const size=item.width*w/100
 return <Animated.Image source={source(item.image||item.id)} resizeMode="stretch" style={{
  position:'absolute',left:(w-size)/2+w*(item.x||0)/100,width:size,height:w*item.height/100,
  bottom:w*(item.y-item.height/2)/100,
  filter:[{dropShadow:{offsetX:0,offsetY:open?8:3,standardDeviation:open?6:3,color:index?'#210c0066':'#0009'}}],
  transform:[{translateY:Animated.multiply(drop,-w*.48)}]
 }}/>
}
export default function App(){
 const [data,update]=useState(null)
 const [theme,setTheme]=useState({accent:orange,ink:'#23150e',color:'#141316',brand:'Montaí'})
 const slug=process.env.EXPO_PUBLIC_MONTAI_STORE||'don-burgueria'
 React.useEffect(()=>{let live=true;loadMenu(slug).then(m=>{if(live)setTheme(m.theme)}).catch(()=>{});return ()=>{live=false}},[])
 const [status,mark]=useState('idle')
 const {width,height}=useWindowDimensions()
 const w=Math.min(width-28,height*.42,660)
 async function start(){
  if(status==='loading')return
  mark('loading')
  try{const menu=await loadMenu(slug);setTheme(menu.theme);update(menu);mark('idle')}catch{mark('error')}
 }
 return <Theme.Provider value={theme}><ImageBackground style={{flex:1,backgroundColor:theme.color}} source={theme.background?{uri:theme.background}:undefined}>
 <View style={{flex:1,backgroundColor:'#0006'}}>
 {data?<Order data={data} finish={()=>update(null)}/>:<ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',padding:20,gap:18}}>
 <Logo theme={theme}/>
 <Text style={{...title,fontSize:36}}>Seu lanche, do seu jeito.</Text>
 <View style={{width:w,height:w*.8,alignSelf:'center'}}>
 {['slate','bottom','lettuce','beef','cheddar','bacon','tomato','top'].map((id,i)=>
 <Layer key={id} index={i} w={w} item={{id,width:[92,63,70,64,65,68,62,65][i],height:[64,49,44,51,42,43,38,63][i],y:[23,32,36,45,49,53,57,69][i]}}/>)}
 </View>
 <Text style={{color:white}}>{status==='error'?'Não foi possível carregar o cardápio. Confira sua conexão.':'Demonstração • Sem cobrança'}</Text>
 <Btn active text={status==='loading'?'Carregando cardápio…':status==='error'?'Tentar novamente':'Toque para começar'} disabled={status==='loading'} onPress={start}/>
 </ScrollView>}
 </View></ImageBackground></Theme.Provider>
}
function Order({data,finish}){
 const theme=data.theme,orange=theme.accent
 const {images,createSession,isBread,isTop,quote,categories,catalog,change,layout,prices,money}=data
 const [stack,set]=useState([]),[step,go]=useState(0),[open,split]=useState(false)
 const [auto,toggle]=useState(true)
 const [f]=useState(()=>{const session=createSession();session.goto('mode');return session})
 const [,refresh]=useState(0)
 const [busy,lock]=useState(false)
 const {width,height}=useWindowDimensions()
 const w=Math.min(width-20,height*.36,660), order=quote(stack,auto)
 const historyStack=React.useRef([])
 const tabs=React.useRef(null)
 function reset(){historyStack.current=[];set([]);go(0);split(false);toggle(true);tabs.current?.scrollTo({x:0})}
 function edit(id,d){
  historyStack.current.push([stack,auto])
  if(isTop(id))toggle(d>0)
  set(s=>change(s,id,d))
 }
 function add(){
  if(busy||!stack.length)return
  lock(true);split(false);set(order.layers)
  setTimeout(()=>{f.add(order);reset();lock(false);renderPage()},480)
 }
 const bar={...row,justifyContent:'space-between'}
 function renderPage(){
  if(f.s.page==='home'){finish();return}
  refresh(v=>v+1)
 }
 function run(action){
  if(f.expired())f.reset()
  else {f.s.updated=Date.now();action()?.then?.(renderPage)}
  renderPage()
 }
 function touch(){
  if(f.expired()){f.reset();renderPage()}
  else if(f.s.page!=='receipt')f.s.updated=Date.now()
 }
 React.useEffect(()=>{
  const timer=setInterval(()=>{if(f.expired()){f.reset();renderPage()}},500)
  const sub=AppState.addEventListener('change',state=>{
   if(state==='active'&&f.expired()){f.reset();renderPage()}
  })
  return ()=>{clearInterval(timer);sub.remove()}
 },[])
 const {page,cart}=f.s
 if(page!=='build'){
  const model=f.screen()

  return <View onTouchStart={touch} style={{flex:1}}>
   <ScrollView key={page} contentContainerStyle={{flexGrow:1,justifyContent:'center',padding:22,paddingVertical:52,maxWidth:740,width:'100%',alignSelf:'center',gap:16}}>
    <Logo theme={theme}/>
    <Text style={{...title,fontSize:page==='receipt'?58:34}}>{model.title}</Text>
    {!!model.info&&<Text style={{color:'#e1d5cd',fontSize:17}}>{model.info}</Text>}
    {model.rows.map((r,i)=>{
     const Box=r.run?Pressable:View
     return <Box key={i} onPress={r.run?()=>run(r.run):undefined} style={{...bar,backgroundColor:panel,borderRadius:20,padding:14,flexWrap:'wrap'}}>
      {!r.remove&&!!r.image&&<Image source={source(r.image)} resizeMode="contain" style={{width:50,height:50}}/>}
      {r.remove&&<View style={{width:76,height:76,borderRadius:16,backgroundColor:'#171518',alignItems:'center',justifyContent:'center'}}>
       {r.layers?layout(r.layers).map((item,index)=><Layer key={item.key} item={{...item,image:images[item.id]}} w={76} open={false} index={index}/>):r.image?<Image source={source(r.image)} style={{width:70,height:70}} resizeMode="contain"/>:<Text style={{fontSize:34}}>{r.icon}</Text>}
      </View>}
      <View style={{flex:1,minWidth:140,gap:6}}>
       {r.remove&&<Text style={{color:orange,fontSize:18,fontWeight:'800'}}>{r.subtotal}</Text>}
       <Text style={{...title,fontSize:17}}>{r.name}</Text>
       <Text style={{color:'#edc6ac'}}>{r.detail}</Text>
      </View>
      {r.run&&<Text style={{...title,color:orange}}>→</Text>}
      {r.remove&&<Btn text="Remover" label={'Remover '+r.name} onPress={()=>run(r.remove)}/>}
      {r.more&&<View style={{...row,marginLeft:'auto',backgroundColor:'#171518',borderRadius:22}}>
       <Btn label={'Retirar '+r.name} text="−" disabled={!r.count} onPress={()=>run(r.less)}/>
       <Text style={title}>{r.count}</Text>
       <Btn label={'Adicionar '+r.name} active text="+" onPress={()=>run(r.more)}/>
      </View>}

     </Box>
    })}
    {!!cart.length&&<Text style={{...title,color:orange,borderTopWidth:1,borderColor:'#493e36',paddingTop:16}}>Total · {model.amount}</Text>}
    {model.actions.map(a=><Btn key={a.label} text={a.label} active={a.primary} onPress={()=>run(a.run)}/>)}
    <Text style={{color:'#c5b7ac'}}>Demonstração • Preços de teste • Sem cobrança</Text>
   </ScrollView>
  </View>
 }
 return <View onTouchStart={touch} style={{flex:1,paddingHorizontal:14,paddingTop:height<700?28:48,paddingBottom:28}}>
 <View style={bar}><Logo theme={theme}/>
 <Btn text={'Carrinho · '+cart.length} onPress={()=>run(()=>f.goto('cart'))} disabled={busy}/></View>
 <View pointerEvents={busy?'none':'auto'} style={{flex:1}}>
 <ScrollView contentContainerStyle={{gap:10,paddingBottom:18}}>
 <Text style={{...title,marginTop:10}}>Monte seu lanche</Text>
 <View style={{alignSelf:'center',width:w,height:w*.8,overflow:'hidden'}}>
 {layout(stack,open&&stack.length>1).map((item,i)=><Layer key={item.key} item={{...item,image:images[item.id]}} w={w} open={open} index={i}/>)}
 </View>
 <View style={{...row,justifyContent:'center',flexWrap:'wrap'}}>
 <Btn text={open?'Juntar':'Separar'} disabled={stack.length<2} onPress={()=>split(!open)}/>
 <Btn text="Desfazer" disabled={!historyStack.current.length} onPress={()=>{const [previous,checked]=historyStack.current.pop();set(previous);toggle(checked)}}/>
 <Btn text="Limpar" disabled={!stack.length} onPress={reset}/>
 </View>
 <ScrollView ref={tabs} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={row}>
 {categories.map(({label,items},i)=>{
 const n=stack.filter(k=>items.includes(k)).length
 return <Btn key={label} text={label+(n?' · '+n:'')} active={i===step} onPress={()=>go(i)}/>
 })}
 </ScrollView>
 {categories[step].items.map(id=>{
 const n=stack.filter(k=>k===id).length
 const full=n>0&&isBread(id)
 return <View key={id} style={{...row,backgroundColor:'#211f22',padding:8,borderRadius:18,flexWrap:'wrap'}}>
 <Pressable disabled={full} onPress={()=>edit(id,1)} style={{...row,flex:1,minWidth:138}}>
 <Image source={source(images[id])} resizeMode="stretch" style={{width:width<370?44:68,height:50}}/>
 <View style={{flex:1}}><Text style={{...title,fontSize:14}}>{catalog[id]}</Text><Text style={{color:orange}}>{money(prices[id])}</Text></View>
 </Pressable>
 <Btn text="−" label={'Retirar '+catalog[id]} disabled={!n} onPress={()=>edit(id,-1)}/>
 <Text style={{color:white}}>{n}</Text>
 <Btn text="+" active label={'Adicionar '+catalog[id]} disabled={full} onPress={()=>edit(id,1)}/>
 </View>})}
 </ScrollView></View>
 {order.lid&&<Pressable disabled={busy} onPress={()=>toggle(!auto)} accessibilityRole="checkbox" accessibilityState={{checked:auto}} style={{minHeight:44,justifyContent:'center'}}>
 <Text style={{color:white}}>{auto?'☑':'☐'} {catalog[order.lid]} · {money(prices[order.lid])} {auto?'inclusos':''}</Text></Pressable>}
 <Text style={{color:'#cabeb5',marginVertical:6}}>{f.s.mode} · Preços de teste</Text>
 <Btn active disabled={busy||!stack.length} text={'Adicionar ao carrinho  ·  '+money(order.price)} onPress={add}/>
 </View>
}
