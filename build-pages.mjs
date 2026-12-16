import {files} from './routes.mjs'
import {copyFileSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
const site=new URL('./dist/pages/',import.meta.url)
rmSync(site,{recursive:true,force:true})
for(const [path,source] of files){
 const target=new URL(path,site)
 mkdirSync(new URL('.',target),{recursive:true})
 copyFileSync(new URL(source,import.meta.url),target)
}
writeFileSync(new URL('.nojekyll',site),'')
