import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
test('all directly referenced interface controls exist exactly once',async()=>{
  const html=await read('../index.html'),script=await read('../src/app.js');
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);assert.equal(new Set(ids).size,ids.length);
  const known=new Set(ids);for(const match of script.matchAll(/\$\('([^']+)'\)/g))assert.ok(known.has(match[1]),`Missing control: ${match[1]}`);
  for(const match of html.matchAll(/data-action="([^"]+)"/g))assert.ok(known.has(match[1]),`Missing action: ${match[1]}`);
});
test('offline processing has no external scripts, network clients or unsafe markup sinks',async()=>{
  const html=await read('../index.html'),script=await read('../src/app.js');assert.doesNotMatch(html,/<script[^>]+src="https?:/);assert.doesNotMatch(script,/\.innerHTML\s*=|\beval\s*\(|\bfetch\s*\(|XMLHttpRequest/);
  assert.match(html,/aria-live="polite"/);assert.match(html,/type="module"/);assert.match(html,/class="skip-link"/);
});
