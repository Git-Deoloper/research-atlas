import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import {server} from '../scripts/serve.mjs';
let origin;
before(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin=`http://127.0.0.1:${server.address().port}`;});
after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
test('serves the application with correct module type and restrictive headers',async()=>{
  const response=await fetch(origin);assert.equal(response.status,200);assert.match(response.headers.get('content-security-policy'),/connect-src 'none'/);assert.match(await response.text(),/Research Atlas/);
  const code=await fetch(origin+'/src/app.js');assert.equal(code.status,200);assert.match(code.headers.get('content-type'),/javascript/);
});
test('blocks private project files, traversal and write methods',async()=>{
  for(const path of ['/.git/config','/.env','/package.json','/src/../package.json','/%2e%2e%2fpackage.json','/tests/core.test.js','/does-not-exist'])assert.equal((await fetch(origin+path)).status,404,path);
  assert.equal((await fetch(origin,{method:'POST'})).status,405);
});
test('HEAD returns metadata without a body',async()=>{
  const response=await fetch(origin,{method:'HEAD'});assert.equal(response.status,200);assert.ok(Number(response.headers.get('content-length'))>0);assert.equal(await response.text(),'');
});
