import React,{useState} from 'react'
import {ScrollView,View,Text,Pressable,Image,useWindowDimensions} from 'react-native'
const {recipes,toggle}=require('../../packages/builder')
const art={
 slate:require('./assets/slate.png'),bottom:require('./assets/bottom.png'),
 top:require('./assets/top.png'),beef:require('./assets/beef.png'),
 sauce:require('./assets/sauce.png'),lettuce:require('./assets/lettuce.png'),
 bacon:require('./assets/bacon.png'),onion:require('./assets/onion.png'),
 tomato:require('./assets/tomato.png'),cheddar:require('./assets/cheddar.png')
}
art.double=art.beef
const labels={beef:'Carne',double:'2ª carne',cheddar:'Cheddar',bacon:'Bacon',lettuce:'Alface',tomato:'Tomate',onion:'Cebola',sauce:'Molho'}
const sizes={slate:[92,64,0],bottom:[63,49,9],sauce:[59,39,2],lettuce:[70,44,4],beef:[64,51,9],double:[64,51,9],cheddar:[65,42,4],bacon:[68,43,4],tomato:[62,38,4],onion:[56,35,3],top:[65,63,12]}
const row={flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'center'}
function Button({label,selected,press,icon}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={press}
 style={{alignItems:'center',justifyContent:'center',minHeight:48,padding:12,borderRadius:15,backgroundColor:selected?'#ff8447':'#28282c'}}>
 {icon&&<Image source={icon} style={{width:58,height:42}} resizeMode="stretch"/>}
 <Text style={{color:selected?'#21120b':'white',fontWeight:'700'}}>{label}</Text></Pressable>
}
export default function App(){
 const [name,setName]=useState('Corleone')
 const [layers,setLayers]=useState(recipes.Corleone)
 const [open,setOpen]=useState(false)
 const w=Math.min(useWindowDimensions().width-32,680)
 function reset(n){setName(n);setLayers(recipes[n]);setOpen(false)}
 const gap=open?(68-layers.reduce((s,k)=>s+sizes[k][2],0))/(layers.length-1):0
 let y=18
 return <ScrollView style={{backgroundColor:'#101113'}} contentContainerStyle={{paddingVertical:60,alignItems:'center',gap:16}}>
 <Text style={{fontWeight:'900',color:'#ff8447',fontSize:26}}>Don Burgueria</Text>
 <View style={row}>{Object.keys(recipes).map(n=><Button key={n} label={n} selected={name===n} press={()=>reset(n)}/>)}</View>
 <View style={{width:w,height:w}}>
 {layers.map((k,i)=>{
 const [a,b,h]=sizes[k]
 y+=h+(i?gap:0)
 return <Image key={k} source={art[k]} resizeMode="stretch" style={{position:'absolute',width:w*a/100,height:w*b/100,left:w*(100-a)/200,bottom:w*(y-b/2)/100,transform:[{scaleX:k==='double'?-1:1}]}}/>
 })}
 </View>
 <View style={row}><Button label={open?'Fechar lanche':'Ver camadas'} press={()=>setOpen(!open)}/><Button label="Restaurar" press={()=>reset(name)}/></View>
 <View style={[row,{width:w}]}>{Object.keys(labels).map(k=><Button key={k} icon={art[k]} label={labels[k]} selected={layers.includes(k)} press={()=>setLayers(prev=>toggle(prev,k))}/>)}</View>
 </ScrollView>
}
