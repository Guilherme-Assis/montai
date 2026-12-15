const recipes = {
 Corleone:['slate','bottom','sauce','lettuce','beef','double','cheddar','bacon','tomato','onion','top'],
 Rizzuto:['slate','bottom','sauce','beef','cheddar','bacon','onion','top']
}
function toggle(layers,id){
 const selected=new Set(layers)
 if(selected.delete(id)){
   if(id==='beef')selected.delete('double')
 }else{
   selected.add(id)
   if(id==='double')selected.add('beef')
 }
 return recipes.Corleone.filter(x=>selected.has(x))
}
module.exports={recipes,toggle}
