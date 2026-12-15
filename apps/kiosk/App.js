import React,{useState} from 'react'
import {Animated,ScrollView,View,Text,Pressable,Image,useWindowDimensions} from 'react-native'
const {categories,catalog,change,layout,prices,total,money}=require('../../packages/builder')
const art={
 slate:require('./assets/slate.png'),bottom:require('./assets/bottom.png'),
 top:require('./assets/top.png'),beef:require('./assets/beef.png'),
 sauce:require('./assets/sauce.png'),lettuce:require('./assets/lettuce.png'),
 bacon:require('./assets/bacon.png'),onion:require('./assets/onion.png'),
 tomato:require('./assets/tomato.png'),cheddar:require('./assets/cheddar.png')
}
function Layer({item,w}) {
 const drop=React.useRef(new Animated.Value(item.id==='slate'?0:-100)).current
 React.useEffect(()=>{
   Animated.spring(drop,{toValue:0,damping:16,useNativeDriver:true}).start()
 },[drop])
 return <Animated.Image source={art[item.id]} resizeMode="stretch" style={{
   position:'absolute',width:w*item.width/100,height:w*item.height/100,
   left:w*(100-item.width)/200,bottom:w*(item.y-item.height/2)/100,
   transform:[{translateY:drop}]
 }}/>
}
const row={flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8}
function Action({title,press,disabled,label}) {
 return <Pressable accessibilityRole="button" accessibilityLabel={label||title}
 disabled={disabled} onPress={press} style={{opacity:disabled ? .35 : 1,padding:12,minWidth:44,minHeight:44,backgroundColor:'#34302e',borderRadius:14}}>
 <Text style={{color:'#ffab78',fontWeight:'bold',textAlign:'center'}}>{title}</Text></Pressable>
}
export default function App(){
 const [step,setStep]=useState(0)
 const [stack,setStack]=useState([])
 const [open,setOpen]=useState(false)
 const {width,height}=useWindowDimensions()
 const w=Math.min(width-28,height*.36,660)
 return <View style={{flex:1,paddingTop:48,backgroundColor:'#111214',alignItems:'center'}}>
  <Text style={{color:'#ff8646',fontWeight:'bold'}}>DON BURGUERIA</Text>
  <Text style={{fontSize:26,fontWeight:'900',color:'white'}}>Monte seu lanche</Text>
  <View style={{width:w,height:w*.79,overflow:'hidden'}}>
   {layout(stack,open&&stack.length>1).map(item=><Layer key={item.key} item={item} w={w}/>)}
  </View>
  <Text accessibilityLiveRegion="polite" style={{color:'#ffab78',fontSize:22,fontWeight:'800',marginBottom:8}}>Total {money(total(stack))}</Text>
  <View style={row}>
   <Action title={open&&stack.length>1?'Juntar':'Separar'} disabled={stack.length<2} press={()=>setOpen(!open)}/>
   <Action title="Desfazer" disabled={!stack.length} press={()=>setStack(s=>s.slice(0,-1))}/>
   <Action title="Limpar" disabled={!stack.length} press={()=>{setStep(0);setStack([]);setOpen(false)}}/>
  </View>
  <Text style={{color:'#eee',margin:12}}>Preços de teste • {stack.length} {stack.length===1?'camada':'camadas'}</Text>
  <View style={{...row,flexWrap:'wrap',width:'100%',maxWidth:760,marginBottom:12,gap:5}}>
   {categories.map(({label},i)=><Pressable key={label} accessibilityRole="button"
     accessibilityState={{selected:step===i}} onPress={()=>setStep(i)}
     style={{width:'31%',minHeight:44,alignItems:'center',justifyContent:'center',backgroundColor:step===i?'#ff8243':'#27272a',borderRadius:12}}>
     <Text style={{fontWeight:'700',fontSize:13,color:step===i?'#21150e':'white'}}>{i+1} · {label}</Text>
   </Pressable>)}
  </View>
  <ScrollView key={step} style={{width:'100%',maxWidth:760}} contentContainerStyle={{paddingBottom:48,flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:8}}>
  {categories[step].items.map(id=>{
    const name=catalog[id]
    const n=stack.filter(k=>k===id).length
    const full=n>0&&(id==='bottom'||id==='top')
    return <View key={id} style={{width:categories[step].items.length===1?'70%':'46%',borderRadius:16,backgroundColor:n?'#43291d':'#222326'}}>
     <Pressable accessibilityRole="button" accessibilityLabel={'Adicionar '+name+' por '+money(prices[id])} disabled={full} onPress={()=>setStack(s=>change(s,id))} style={{alignItems:'center',paddingVertical:6}}>
      <Image source={art[id]} style={{width:74,height:51}} resizeMode="stretch"/>
      <Text style={{color:'white',fontWeight:'bold',fontSize:13}}>{name}</Text>
      <Text style={{color:'#ffab78',fontWeight:'bold'}}>{money(prices[id])}</Text>
     </Pressable>
     <View style={{...row,gap:1}}>
      <Action title="−" label={'Retirar '+name} disabled={!n} press={()=>setStack(s=>change(s,id,-1))}/>
      <Text style={{color:'white',minWidth:16,textAlign:'center'}}>{n}</Text>
      <Action title="+" label={'Mais '+name} disabled={full} press={()=>setStack(s=>change(s,id))}/>
     </View>
    </View>
  })}
  </ScrollView>
 </View>
}
