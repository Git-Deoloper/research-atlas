import {cp,mkdir,rm} from 'node:fs/promises';
const root=new URL('../',import.meta.url),dist=new URL('../dist/',import.meta.url);
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
for(const path of ['index.html','styles.css','src','assets','_headers'])await cp(new URL(path,root),new URL(path,dist),{recursive:true});
console.log('Research Atlas built into dist/. No runtime dependencies or remote services.');
