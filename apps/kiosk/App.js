import React,{useState} from 'react'
import {Modal,Easing,Animated,ScrollView,View,Text,Pressable,Image,useWindowDimensions} from 'react-native'
const {isBread,isTop,quote,cartTotal,describe,categories,catalog,change,layout,prices,total,money}=require('../../packages/builder')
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
const row={flexDirection:'row',alignItems:'center',gap:8}
const title={color:white,fontWeight:'800',fontSize:20}
function Btn({text,onPress,active,disabled,label}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label||text} disabled={disabled} onPress={onPress}
 style={{paddingHorizontal:13,minWidth:44,minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:18,backgroundColor:active?orange:panel,opacity:disabled ? .48 : 1}}>
 <Text style={{color:active?'#23150e':white,fontWeight:'700'}}>{text}</Text></Pressable>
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
 return <Animated.Image source={art[item.id]} resizeMode="stretch" style={{
  position:'absolute',left:(w-size)/2,width:size,height:w*item.height/100,
  bottom:w*(item.y-item.height/2)/100,
  filter:[{dropShadow:{offsetX:0,offsetY:open?8:3,standardDeviation:open?6:3,color:index?'#210c0066':'#0009'}}],
  transform:[{translateY:Animated.multiply(drop,-w*.48)}]
 }}/>
}
export default function App(){
 const [stack,set]=useState([]),[step,go]=useState(0),[open,split]=useState(false)
 const [auto,toggle]=useState(true),[cart,save]=useState([]),[show,view]=useState(false)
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
  setTimeout(()=>{save(c=>[...c,order]);reset();lock(false);view(true)},480)
 }
 const bar={...row,justifyContent:'space-between'}
 return <View style={{flex:1,backgroundColor:'#141316',paddingHorizontal:14,paddingTop:height<700?28:48,paddingBottom:28}}>
 <View style={bar}><Text style={{...title,fontSize:30,fontStyle:'italic',color:orange}}>Montaí</Text>
 <Btn text={'Carrinho · '+cart.length} onPress={()=>view(true)} disabled={busy}/></View>
 <View pointerEvents={busy?'none':'auto'} style={{flex:1}}>
 <ScrollView contentContainerStyle={{gap:10,paddingBottom:18}}>
 <Text style={{...title,marginTop:10}}>Monte seu lanche</Text>
 <View style={{alignSelf:'center',width:w,height:w*.8,overflow:'hidden'}}>
 {layout(stack,open&&stack.length>1).map((item,i)=><Layer key={item.key} item={item} w={w} open={open} index={i}/>)}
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
 <Image source={art[id]} resizeMode="stretch" style={{width:width<370?44:68,height:50}}/>
 <View style={{flex:1}}><Text style={{...title,fontSize:14}}>{catalog[id]}</Text><Text style={{color:orange}}>{money(prices[id])}</Text></View>
 </Pressable>
 <Btn text="−" label={'Retirar '+catalog[id]} disabled={!n} onPress={()=>edit(id,-1)}/>
 <Text style={{color:white}}>{n}</Text>
 <Btn text="+" active label={'Adicionar '+catalog[id]} disabled={full} onPress={()=>edit(id,1)}/>
 </View>})}
 </ScrollView></View>
 {order.lid&&<Pressable disabled={busy} onPress={()=>toggle(!auto)} accessibilityRole="checkbox" accessibilityState={{checked:auto}} style={{minHeight:44,justifyContent:'center'}}>
 <Text style={{color:white}}>{auto?'☑':'☐'} {catalog[order.lid]} · {money(prices[order.lid])} {auto?'inclusos':''}</Text></Pressable>}
 <Text style={{color:'#cabeb5',marginVertical:6}}>Preços de teste</Text>
 <Btn active disabled={busy||!stack.length} text={'Adicionar ao carrinho  ·  '+money(order.price)} onPress={add}/>
 <Modal visible={show} transparent animationType="slide" onRequestClose={()=>view(false)}>
 <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'#0009'}}>
 <View style={{backgroundColor:'#181719',padding:22,paddingBottom:42,borderRadius:24,maxHeight:'85%',gap:16}}>
 <Text style={title}>Seu carrinho</Text>
 <ScrollView>{!cart.length&&<Text style={{color:white}}>Seu carrinho está vazio.</Text>}
 {cart.map((line,i)=><View key={i} style={{gap:8,marginBottom:16}}>
 <View style={bar}><Text style={{color:white}}>Lanche {i+1} · {money(line.price)}</Text>
 <Btn text="Remover" onPress={()=>save(cart.filter((_,j)=>i!==j))}/></View>
 <Text style={{color:'#dacfc6'}}>{describe(line)}</Text></View>)}</ScrollView>
 <Text style={title}>Total · {money(cartTotal(cart))}</Text>
 <Btn text="Voltar à montagem" active onPress={()=>view(false)}/>
 </View></View></Modal>
 </View>
}
