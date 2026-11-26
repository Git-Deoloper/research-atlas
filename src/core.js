export const FORMAT = 'research-atlas-v1';
export const STORAGE_KEY = 'research-atlas.workspace.v1';
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
export const LIMITS = Object.freeze({sources:200, claims:200, questions:200, evidence:10});
export const STANCES = Object.freeze(['supports','challenges','context']);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function text(value, label, max, required=false) {
  if (typeof value !== 'string') throw new TypeError(`${label} must be text.`);
  const clean=value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
  if (required && !clean) throw new TypeError(`${label} is required.`);
  if (clean.length>max) throw new RangeError(`${label} exceeds ${max.toLocaleString()} characters.`);
  return clean;
}
function id(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(value) || ['__proto__','prototype','constructor'].includes(value)) throw new TypeError('An item has an invalid ID.');
  return value;
}
export function safeURL(value) {
  const input=text(value,'Source URL',2000);
  if (!input) return '';
  let url;
  try {url=new URL(input)} catch {throw new TypeError('Use a complete http:// or https:// source URL.');}
  if (!['http:','https:'].includes(url.protocol) || !url.hostname || url.username || url.password) throw new TypeError('Source URLs must use HTTP or HTTPS and cannot contain credentials.');
  return url.href;
}
function list(value,label,max) {
  if(!Array.isArray(value)) throw new TypeError(`${label} must be a list.`);
  if(value.length>max) throw new RangeError(`${label} supports at most ${max} items.`);
  return value;
}
export function normalizeWorkspace(raw) {
  if(!record(raw)||raw.format!==FORMAT) throw new TypeError('This is not a Research Atlas version 1 workspace.');
  const sources=list(raw.sources,'Sources',LIMITS.sources).map(source=>{
    if(!record(source))throw new TypeError('Invalid source.');
    return {id:id(source.id),title:text(source.title,'Source title',160,true),url:safeURL(source.url),notes:text(source.notes,'Source notes',6000)};
  });
  const sourceIds=new Set(sources.map(source=>source.id));
  const claims=list(raw.claims,'Claims',LIMITS.claims).map(claim=>{
    if(!record(claim)||!['open','reviewed'].includes(claim.status))throw new TypeError('Invalid claim or review status.');
    const evidence=list(claim.evidence,'Evidence per claim',LIMITS.evidence).map(link=>{
      if(!record(link)||!sourceIds.has(link.sourceId)||!STANCES.includes(link.stance))throw new TypeError('Evidence must link to an existing source with a valid stance.');
      return {sourceId:id(link.sourceId),stance:link.stance,note:text(link.note,'Evidence note',1000)};
    });
    if(new Set(evidence.map(link=>link.sourceId)).size!==evidence.length)throw new TypeError('Link a source only once per claim.');
    return {id:id(claim.id),text:text(claim.text,'Claim',1800,true),status:claim.status,evidence};
  });
  const questions=list(raw.questions,'Open questions',LIMITS.questions).map(question=>{
    if(!record(question)||typeof question.done!=='boolean')throw new TypeError('Invalid open question.');
    return {id:id(question.id),text:text(question.text,'Open question',800,true),done:question.done};
  });
  const ids=[...sources,...claims,...questions].map(item=>item.id);
  if(new Set(ids).size!==ids.length)throw new TypeError('Workspace item IDs must be unique.');
  return {format:FORMAT,example:raw.example===true,title:text(raw.title,'Workspace title',160,true),question:text(raw.question,'Research question',1200),sources,claims,questions};
}
export function blankWorkspace() {return {format:FORMAT,example:false,title:'Untitled research',question:'',sources:[],claims:[],questions:[]};}
export function newId(prefix='item') {
  const bytes=new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  return `${prefix}_${Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')}`;
}
export function stats(workspace) {
  return {sources:workspace.sources.length,claims:workspace.claims.length,linked:workspace.claims.filter(claim=>claim.evidence.length>0).length,reviewed:workspace.claims.filter(claim=>claim.status==='reviewed').length,open:workspace.questions.filter(question=>!question.done).length};
}
export function filterClaims(workspace,query='',filter='all') {
  const q=query.toLocaleLowerCase().trim(),sources=new Map(workspace.sources.map(source=>[source.id,source]));
  return workspace.claims.filter(claim=>{
    const body=[claim.text,...claim.evidence.flatMap(link=>[link.note,sources.get(link.sourceId)?.title||''])].join(' ').toLocaleLowerCase();
    const matches=filter==='all'||filter==='unlinked'&&!claim.evidence.length||filter==='reviewed'&&claim.status==='reviewed'||filter==='challenged'&&claim.evidence.some(link=>link.stance==='challenges');
    return (!q||body.includes(q))&&matches;
  });
}
export function removeSource(workspace,sourceId) {
  return {...workspace,sources:workspace.sources.filter(source=>source.id!==sourceId),claims:workspace.claims.map(claim=>{
    const evidence=claim.evidence.filter(link=>link.sourceId!==sourceId);
    return {...claim,evidence,status:evidence.length!==claim.evidence.length?'open':claim.status};
  })};
}
export function serialize(workspace) {return JSON.stringify(normalizeWorkspace(workspace),null,2);}
export function parseWorkspace(input) {
  if(typeof input!=='string')throw new TypeError('The imported workspace must be JSON text.');
  if(new TextEncoder().encode(input).byteLength>MAX_IMPORT_BYTES)throw new RangeError('Workspace exceeds the 20 MB import limit.');
  let data;
  try{data=JSON.parse(input)}catch{throw new TypeError('This file is not valid JSON.');}
  return normalizeWorkspace(data);
}
export function restoreWorkspace(readStored) {
  try{const value=readStored();return {workspace:value?parseWorkspace(value):null,error:null};}
  catch{return {workspace:null,error:'The saved workspace could not be opened. It has not been overwritten. Import a backup or start a new workspace.'};}
}
const md=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([\\`*_{}\[\]()#+.!|~\-])/g,'\\$1');
const markdownURL=value=>value.replace(/[()< >]/g,char=>encodeURIComponent(char));
export function markdownReport(input) {
  const workspace=normalizeWorkspace(input),numbers=new Map(workspace.sources.map((source,index)=>[source.id,index+1]));
  const summary=stats(workspace);
  const lines=[`# ${md(workspace.title)}`,'',...(workspace.example?['**Fictional demonstration workspace. The sample observations are invented, not academic sources.**','']:[]),'## Research question','',md(workspace.question)||'No question recorded.','',`Sources: ${summary.sources} · Claims: ${summary.claims} · Claims with evidence: ${summary.linked} · Reviewed: ${summary.reviewed}`,'','## Claims and evidence',''];
  if(!workspace.claims.length)lines.push('No claims recorded.','');
  for(const claim of workspace.claims){
    lines.push(`### ${md(claim.text)}`,'',`Review status: ${claim.status==='reviewed'?'Reviewed by the workspace author':'Needs review'}`,'');
    if(!claim.evidence.length)lines.push('No sources linked.','');
    for(const evidence of claim.evidence){
      lines.push(`- **${evidence.stance[0].toUpperCase()+evidence.stance.slice(1)}** [${numbers.get(evidence.sourceId)}]${evidence.note?`: ${md(evidence.note)}`:''}`);
    }
    lines.push('');
  }
  lines.push('## Open questions','');
  if(!workspace.questions.length)lines.push('No questions recorded.');
  for(const question of workspace.questions)lines.push(`- [${question.done?'x':' '}] ${md(question.text)}`);
  lines.push('','## Sources','');
  if(!workspace.sources.length)lines.push('No sources recorded.');
  for(const source of workspace.sources){
    const title=md(source.title);
    lines.push(`${numbers.get(source.id)}. ${source.url?`[${title}](${markdownURL(source.url)})`:title}`);
    if(source.notes)lines.push('',...md(source.notes).split('\n').map(line=>`   ${line}`),'');
  }
  lines.push('','---','This report reproduces user-entered research notes. Evidence labels record the author’s interpretation; they do not verify a claim or establish consensus.','');
  return lines.join('\n');
}
export function demoWorkspace() {
  return normalizeWorkspace({format:FORMAT,example:true,title:'Rethinking the weekly update',question:'Could a fictional product team replace its weekly status meeting with a written update while keeping decisions clear?',sources:[
    {id:'source_a',title:'Sample interview notes — fictional',url:'https://example.com/research/sample-interviews',notes:'Fictional demonstration only. Three imagined team members prefer an asynchronous update for routine progress; one values the chance to ask follow-up questions.'},
    {id:'source_b',title:'Sample time log — fictional',url:'https://example.com/research/sample-time-log',notes:'Invented training data. A six-person team spends 30 minutes in a weekly meeting. Preparation and reading time for an alternative have not been measured.'},
    {id:'source_c',title:'Sample retrospective — fictional',url:'',notes:'Fictional example. A previous written update left one decision without a clearly named owner. This is an illustration, not a real study.'}
  ],claims:[
    {id:'claim_a',text:'A written update could reduce time spent on routine status sharing.',status:'open',evidence:[{sourceId:'source_a',stance:'supports',note:'The imagined interviews suggest a preference for async progress updates.'},{sourceId:'source_b',stance:'context',note:'A baseline exists, but reading and preparation time still need measurement.'}]},
    {id:'claim_b',text:'A written update alone would keep every decision clear.',status:'open',evidence:[{sourceId:'source_c',stance:'challenges',note:'The fictional retrospective includes an ownership gap. Test a named decision-owner field.'}]},
    {id:'claim_c',text:'A short discussion could be reserved for unresolved questions.',status:'open',evidence:[]}
  ],questions:[
    {id:'question_a',text:'How much preparation and reading time does the written format require?',done:false},
    {id:'question_b',text:'What would count as a successful two-week trial?',done:false},
    {id:'question_c',text:'Label all demonstration notes as fictional.',done:true}
  ]});
}
