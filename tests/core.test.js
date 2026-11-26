import test from 'node:test';
import assert from 'node:assert/strict';
import {FORMAT,LIMITS,MAX_IMPORT_BYTES,blankWorkspace,demoWorkspace,normalizeWorkspace,safeURL,parseWorkspace,serialize,stats,filterClaims,removeSource,markdownReport,restoreWorkspace} from '../src/core.js';
const copy=value=>structuredClone(value);
test('empty workspace is valid and has no invented content',()=>{
  const workspace=normalizeWorkspace(blankWorkspace());assert.equal(workspace.example,false);assert.deepEqual(stats(workspace),{sources:0,claims:0,linked:0,reviewed:0,open:0});
});
test('fictional example is explicit in exported data and report',()=>{
  const workspace=demoWorkspace();assert.equal(workspace.example,true);assert.match(markdownReport(workspace),/Fictional demonstration workspace/);
  assert.ok(workspace.sources.every(source=>source.title.includes('fictional')));
});
test('JSON export imports without losing multilingual text or evidence',()=>{
  const workspace=demoWorkspace();workspace.title='بحث الأدلة — café 🌱';workspace.sources[0].notes='Line one\nسطر ثانٍ\n';
  const normalized=normalizeWorkspace(workspace);assert.deepEqual(parseWorkspace(serialize(workspace)),normalized);
});
test('normalization leaves caller data unchanged',()=>{
  const workspace=demoWorkspace(),before=copy(workspace);normalizeWorkspace(workspace);assert.deepEqual(workspace,before);
});
test('source URLs reject script, data, file and credential schemes',()=>{
  for(const value of ['javascript:alert(1)','data:text/html,x','file:///tmp/a','https://person:password@example.com','not a URL'])assert.throws(()=>safeURL(value));
  assert.equal(safeURL('https://example.com/research'),'https://example.com/research');assert.equal(safeURL(''),'');
});
test('unknown properties cannot change object prototypes',()=>{
  const workspace=JSON.parse(JSON.stringify({...demoWorkspace(),unknown:'ignore'}).replace('"format":', '"__proto__":{"polluted":true},"format":'));
  const result=normalizeWorkspace(workspace);assert.equal(Object.hasOwn(result,'__proto__'),false);assert.equal(Object.hasOwn(result,'unknown'),false);assert.equal({}.polluted,undefined);
});
test('duplicate and reserved IDs are rejected',()=>{
  const workspace=demoWorkspace();workspace.sources[1].id=workspace.sources[0].id;assert.throws(()=>normalizeWorkspace(workspace),/unique|existing/);
  for(const value of ['__proto__','constructor','prototype','bad id','<tag>']){const input=demoWorkspace();input.sources[0].id=value;assert.throws(()=>normalizeWorkspace(input),/ID/);}
});
test('orphaned evidence is rejected',()=>{
  const workspace=demoWorkspace();workspace.claims[0].evidence[0].sourceId='missing';assert.throws(()=>normalizeWorkspace(workspace),/existing source/);
});
test('duplicate evidence links and unknown stances are rejected',()=>{
  const workspace=demoWorkspace();workspace.claims[0].evidence.push(copy(workspace.claims[0].evidence[0]));assert.throws(()=>normalizeWorkspace(workspace),/only once/);
  workspace.claims[0].evidence=[{sourceId:workspace.sources[0].id,stance:'proves',note:''}];assert.throws(()=>normalizeWorkspace(workspace),/valid stance/);
});
test('review and question status types are enforced',()=>{
  const workspace=demoWorkspace();workspace.claims[0].status='definitely true';assert.throws(()=>normalizeWorkspace(workspace),/status/);
  workspace.claims[0].status='open';workspace.questions[0].done='false';assert.throws(()=>normalizeWorkspace(workspace),/question/);
});
test('malformed and oversized imports fail before changing a workspace',()=>{
  assert.throws(()=>parseWorkspace('{bad'),/valid JSON/);assert.throws(()=>parseWorkspace('{}'),/version 1/);assert.throws(()=>normalizeWorkspace(null));
  assert.throws(()=>parseWorkspace(' '.repeat(MAX_IMPORT_BYTES+1)),/20 MB/);
});
test('collection and text limits are enforced without silently truncating',()=>{
  const workspace=blankWorkspace();workspace.title='a'.repeat(161);assert.throws(()=>normalizeWorkspace(workspace),/160/);
  workspace.title='Valid';workspace.sources=Array(LIMITS.sources+1).fill({});assert.throws(()=>normalizeWorkspace(workspace),/at most 200/);
});
test('valid maximum-sized multilingual workspace fits its import budget',()=>{
  const workspace=blankWorkspace();workspace.sources=Array.from({length:LIMITS.sources},(_,i)=>({id:`source_${i}`,title:'題'.repeat(160),url:'https://example.com/'+'x'.repeat(1900),notes:'文'.repeat(6000)}));
  workspace.claims=Array.from({length:LIMITS.claims},(_,i)=>({id:`claim_${i}`,text:'論'.repeat(1800),status:'open',evidence:workspace.sources.slice(0,LIMITS.evidence).map(source=>({sourceId:source.id,stance:'context',note:'考'.repeat(1000)}))}));
  workspace.questions=Array.from({length:LIMITS.questions},(_,i)=>({id:`question_${i}`,text:'問'.repeat(800),done:false}));
  const json=serialize(workspace);assert.ok(Buffer.byteLength(json)<MAX_IMPORT_BYTES);assert.deepEqual(parseWorkspace(json),workspace);
});
test('evidence-aware filters find counter-evidence and linked source titles',()=>{
  const workspace=demoWorkspace();assert.equal(filterClaims(workspace,'','challenged').length,1);assert.equal(filterClaims(workspace,'','unlinked').length,1);
  assert.equal(filterClaims(workspace,'interview').length,1);assert.equal(filterClaims(workspace,'no such phrase').length,0);
  workspace.claims[0].status='reviewed';assert.equal(filterClaims(workspace,'','reviewed').length,1);
});
test('source removal drops references and reopens affected reviewed claims',()=>{
  const workspace=demoWorkspace();workspace.claims[0].status='reviewed';const next=removeSource(workspace,'source_a');
  assert.equal(next.sources.length,2);assert.equal(next.claims[0].evidence.length,1);assert.equal(next.claims[0].status,'open');assert.equal(workspace.sources.length,3);
  assert.deepEqual(normalizeWorkspace(next),next);
});
test('report uses the actual source order and includes open questions',()=>{
  const report=markdownReport(demoWorkspace());assert.match(report,/\*\*Supports\*\* \[1\]/);assert.match(report,/\*\*Challenges\*\* \[3\]/);assert.match(report,/## Open questions/);assert.match(report,/- \[x\]/);
  assert.match(report,/https:\/\/example.com\/research\/sample-interviews/);
});
test('report escapes raw HTML and Markdown in user-entered text',()=>{
  const workspace=blankWorkspace();workspace.title='<img src=x onerror=alert(1)> [click](javascript:alert(1))';
  const report=markdownReport(workspace);assert.doesNotMatch(report,/<img|\[click\]\(javascript:/);assert.match(report,/&lt;img/);
});
test('storage failure leaves a warning and does not overwrite anything',()=>{
  let reads=0;const state=restoreWorkspace(()=>{reads++;throw new Error('Storage disabled')});assert.equal(reads,1);assert.equal(state.workspace,null);assert.match(state.error,/not been overwritten/);
  assert.equal(restoreWorkspace(()=>null).workspace,null);assert.deepEqual(restoreWorkspace(()=>serialize(blankWorkspace())).workspace,blankWorkspace());
});
test('no report requires a remote API or a fabricated citation',()=>{
  const report=markdownReport(blankWorkspace());assert.match(report,/No sources recorded/);assert.match(report,/No claims recorded/);assert.equal(blankWorkspace().format,FORMAT);
});
