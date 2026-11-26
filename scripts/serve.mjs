import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
export const headers={'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store'};
export const server=createServer(async(req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
  let path;
  try{path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end();return;}
  if(path==='/')path='/index.html';
  if(!/^\/(?:index\.html|styles\.css|src\/(?:app|core)\.js|assets\/[a-zA-Z0-9_-]+\.(?:svg|png))$/.test(path)){res.writeHead(404);res.end();return;}
  try{const bytes=await readFile(resolve(root,'.'+path));res.writeHead(200,{...headers,'Content-Type':types[extname(path)],'Content-Length':bytes.length});res.end(req.method==='HEAD'?undefined:bytes)}catch{res.writeHead(404);res.end();}
});
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log(`Research Atlas: http://127.0.0.1:${server.address().port}`));
