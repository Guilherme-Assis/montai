import {test} from 'node:test'
import assert from 'node:assert/strict'
import {files} from './routes.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
test('telas do painel e do pedido possuem páginas estáticas',()=>{
 for(const path of ['','pedidos/','historico/','cardapio/','equipe/','restaurantes/','senha/','cadastro/'])
  assert.equal(files.get('admin/'+path+'index.html'),'admin.html')
 for(const path of ['','totem/','montar/','carrinho/','pagamento/','senha/'])
  assert.equal(files.get(path+'index.html'),'index.html')
 for(const source of new Set(files.values()))assert.ok(readFileSync(new URL(source,import.meta.url)).length>0)
})
test('recursos e URLs do totem preservam o prefixo da publicação',()=>{
 const js=readFileSync(new URL('index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
 for(const pathname of ['/montai/','/montai/index.html','/montai/totem/','/montai/carrinho','/montai/app/index.html']){
  const base={}
  let url
  vm.runInNewContext(js+"\nkioskRoute('cart')",{location:{pathname,protocol:'https:',origin:'https://example.org'},document:{createElement:()=>base,head:{append(){}}},history:{replaceState(a,b,path){url=path}}})
  assert.equal(base.href,'https://example.org/montai/')
  assert.equal(url,'/montai/carrinho/')
 }
})
test('endereço por loja mantém o slug durante a montagem',()=>{
 const js=readFileSync(new URL('index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
 const base={}
 let url
 vm.runInNewContext(js+"\nkioskRoute('build')",{URLSearchParams,location:{pathname:'/montai/loja/nova-loja/',protocol:'https:',origin:'https://example.org'},document:{createElement:()=>base,head:{append(){}}},history:{replaceState(a,b,path){url=path}}})
 assert.equal(base.href,'https://example.org/montai/')
 assert.equal(url,'/montai/loja/nova-loja/montar/')
})
test('cozinha publicada com o montador compartilhado',()=>assert.equal(files.get('cozinha/index.html'),'cozinha/index.html'))
test('destinos do menu existem também no GitHub Pages',()=>{
 const html=readFileSync(files.get('menu/index.html'),'utf8')
 const links=[...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1],'https://example.org/montai/menu/'))
 assert.ok(links.some(url=>url.pathname==='/montai/cozinha/'&&url.search==='?modo=tv'))
 for(const url of links){
  assert.ok(url.pathname.startsWith('/montai/'))
  assert.ok(files.has(url.pathname.slice(8)+'index.html'),url.href)
 }
})
