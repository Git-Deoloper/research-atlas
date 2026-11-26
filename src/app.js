import {STORAGE_KEY,MAX_IMPORT_BYTES,LIMITS,normalizeWorkspace,blankWorkspace,demoWorkspace,newId,stats,filterClaims,removeSource,serialize,parseWorkspace,restoreWorkspace,markdownReport} from './core.js';
const $=id=>document.getElementById(id);
const restored=restoreWorkspace(()=>localStorage.getItem(STORAGE_KEY));
let workspace=restored.workspace||demoWorkspace(),dirty=false,saved=!!restored.workspace,view='claims',submitEditor=null,toastTimer;
if(restored.error){$('storage-warning').textContent=restored.error;$('storage-warning').hidden=false;}
const titles={claims:'Evidence map',sources:'Source library',questions:'Open questions'};
function node(tag,className='',content){const el=document.createElement(tag);if(className)el.className=className;if(content!==undefined)el.textContent=String(content);return el;}
function button(label,className,fn,aria){const el=node('button',className,label);el.type='button';if(aria)el.setAttribute('aria-label',aria);el.addEventListener('click',fn);return el;}
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,6500);}
function update(next,message){
  const focusKey=document.activeElement?.dataset.focusKey;
  workspace=normalizeWorkspace(next);dirty=true;render();
  if(focusKey){for(const element of document.querySelectorAll('[data-focus-key]'))if(element.dataset.focusKey===focusKey){element.focus();break;}}
  if(message)toast(message);
}
function setView(next){view=next;render();}
function render(){
  const summary=stats(workspace);
  document.title=`${workspace.title} — Research Atlas`;
  $('sidebar-title').textContent=workspace.title;$('workspace-title').textContent=workspace.title;
  $('research-question').textContent=workspace.question||'Start with a question worth investigating. Edit your research brief to give this workspace a direction.';
  $('demo-notice').hidden=!workspace.example;
  $('save-status').textContent=dirty?'Unsaved changes':saved?'Saved on this device':workspace.example?'Example · not saved':'In this tab only';
  $('stat-sources').textContent=summary.sources;$('stat-linked').replaceChildren(document.createTextNode(summary.linked),node('span','',`/ ${summary.claims}`));
  $('stat-reviewed').textContent=summary.reviewed;$('stat-open').textContent=summary.open;
  for(const key of ['claims','sources','questions']){
    $(`${key}-view`).hidden=key!==view;$(`nav-${key}`).textContent=key==='questions'?summary.open:workspace[key].length;$(`${key}-count`).textContent=workspace[key].length;
  }
  $('view-breadcrumb').textContent=titles[view];
  for(const nav of document.querySelectorAll('[data-view]')){if(nav.dataset.view===view)nav.setAttribute('aria-current','page');else nav.removeAttribute('aria-current');}
  renderClaims();renderSources();renderQuestions();
}
function renderClaims(){
  const root=$('claims-list');root.replaceChildren();
  const claims=filterClaims(workspace,$('claim-search').value,$('claim-filter').value);
  $('claims-empty').hidden=claims.length>0;
  $('claims-empty-copy').textContent=workspace.claims.length?'No claims match these filters. Try another search or show all claims.':'Write one idea you want to examine, then connect it to a source.';
  $('empty-add-claim').hidden=workspace.claims.length>0;
  for(const claim of claims){
    const card=node('article','claim-card'),top=node('div','claim-top');
    const index=workspace.claims.findIndex(item=>item.id===claim.id)+1;
    top.append(node('span','claim-index',`CLAIM ${String(index).padStart(2,'0')}`),node('span',`review-badge ${claim.status}`,claim.status==='reviewed'?'Reviewed':'Needs review'));
    const actions=node('div','card-actions');actions.append(button('Edit','text-button',()=>editClaim(claim),`Edit claim ${index}`),button('Remove','text-button',()=>{if(confirm('Remove this claim and its evidence links?'))update({...workspace,claims:workspace.claims.filter(item=>item.id!==claim.id)},'Claim removed.');},`Remove claim ${index}`));top.append(actions);
    card.append(top,node('h3','claim-text',claim.text));
    if(claim.evidence.length){
      const links=node('div','evidence-links');
      for(const evidence of claim.evidence){
        const source=workspace.sources.find(item=>item.id===evidence.sourceId),row=node('div','evidence-row');
        row.append(node('span',`badge ${evidence.stance}`,evidence.stance[0].toUpperCase()+evidence.stance.slice(1)));
        const body=node('div');const title=button(source.title,'evidence-source text-button',()=>editEvidence(claim,evidence),`Edit evidence from ${source.title}`);title.title='Edit this evidence link';body.append(title);
        if(evidence.note)body.append(node('p','evidence-note',evidence.note));row.append(body,button('×','unlink-button',()=>update({...workspace,claims:workspace.claims.map(item=>item.id===claim.id?{...item,status:'open',evidence:item.evidence.filter(link=>link.sourceId!==source.id)}:item)},'Evidence link removed; claim marked for review.'),`Unlink ${source.title}`));links.append(row);
      }
      card.append(links);
    }else card.append(node('p','no-evidence','No evidence connected yet. A useful place to begin.'));
    const bottom=node('div','card-bottom'),link=button('+ Connect a source','link-button',()=>editEvidence(claim));
    if(claim.evidence.length>=LIMITS.evidence){link.disabled=true;link.textContent='10 evidence links connected';}
    const status=node('select');status.setAttribute('aria-label',`Review status for claim ${index}`);status.dataset.focusKey=`review-${claim.id}`;
    for(const [value,label]of [['open','Needs review'],['reviewed','Reviewed']]){const option=node('option','',label);option.value=value;option.selected=value===claim.status;status.append(option);}
    status.addEventListener('change',()=>update({...workspace,claims:workspace.claims.map(item=>item.id===claim.id?{...item,status:status.value}:item)},'Review status updated.'));
    bottom.append(link,status);card.append(bottom);root.append(card);
  }
}
function renderSources(){
  const root=$('sources-list');root.replaceChildren();const query=$('source-search').value.toLocaleLowerCase().trim();
  const sources=workspace.sources.filter(source=>[source.title,source.url,source.notes].join(' ').toLocaleLowerCase().includes(query));$('sources-empty').hidden=sources.length>0;
  for(const source of sources){
    const card=node('article','source-card'),index=workspace.sources.findIndex(item=>item.id===source.id)+1;
    card.append(node('span','claim-index',`SOURCE ${String(index).padStart(2,'0')}`),node('h3','',source.title));
    if(source.url){const link=node('a','source-host',new URL(source.url).hostname+' ↗');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';card.append(link);}
    else card.append(node('span','source-host','Local note · no URL'));
    card.append(node('p','source-notes',source.notes||'No source notes recorded.'));
    const uses=workspace.claims.filter(claim=>claim.evidence.some(evidence=>evidence.sourceId===source.id)).length;
    const footer=node('div','source-footer'),actions=node('div','card-actions');footer.append(node('span','',`${uses} claim${uses===1?'':'s'} connected`));
    actions.append(button('Edit','text-button',()=>editSource(source),`Edit source ${source.title}`),button('Remove','text-button',()=>{if(confirm(`Remove this source${uses?` and its ${uses} evidence link${uses===1?'':'s'}`:''}? Affected claims will need review.`))update(removeSource(workspace,source.id),'Source removed.');},`Remove source ${source.title}`));
    footer.append(actions);card.append(footer);root.append(card);
  }
}
function renderQuestions(){
  const root=$('questions-list');root.replaceChildren();$('questions-empty').hidden=workspace.questions.length>0;
  for(const question of workspace.questions){
    const row=node('div',`question-row ${question.done?'done':''}`),label=node('label'),checkbox=node('input');checkbox.type='checkbox';checkbox.checked=question.done;checkbox.dataset.focusKey=`question-${question.id}`;
    checkbox.addEventListener('change',()=>update({...workspace,questions:workspace.questions.map(item=>item.id===question.id?{...item,done:checkbox.checked}:item)}));
    label.append(checkbox,node('span','',question.text));row.append(label,button('Edit','text-button',()=>editQuestion(question),`Edit question: ${question.text}`),button('Remove','text-button',()=>{if(confirm('Remove this question?'))update({...workspace,questions:workspace.questions.filter(item=>item.id!==question.id)},'Question removed.');},`Remove question: ${question.text}`));root.append(row);
  }
}
function field(name,label,{value='',type='text',max=160,required=false,help='',choices=[]}={}){
  const wrap=node('label','field-label',label),input=node(type==='textarea'?'textarea':type==='select'?'select':'input');input.name=name;
  if(type==='select'){for(const [id,title]of choices){const option=node('option','',title);option.value=id;input.append(option);}}
  else{if(type!=='textarea')input.type=type;input.maxLength=max;}
  input.value=value;input.required=required;
  if(type==='url')input.autocomplete='url';
  wrap.append(input);if(help)wrap.append(node('small','',help));return wrap;
}
function openEditor(title,submitLabel,fields,callback){
  $('dialog-title').textContent=title;$('dialog-submit').textContent=submitLabel;$('dialog-fields').replaceChildren(...fields);$('dialog-error').hidden=true;submitEditor=callback;$('editor-dialog').showModal();
}
function editBrief(){openEditor('The research brief','Save brief',[
  field('title','Workspace title',{value:workspace.title,required:true,max:160}),field('question','What are you investigating?',{value:workspace.question,type:'textarea',max:1200,help:'A focused question gives your sources and claims a shared direction.'})
],data=>update({...workspace,title:data.get('title'),question:data.get('question')},'Research brief updated.'));}
function editSource(source=null){
  if(!source&&workspace.sources.length>=LIMITS.sources){toast('This workspace already has 200 sources.');return;}
  openEditor(source?'Edit source':'Add a source',source?'Save source':'Add source',[
    field('title','Source title',{value:source?.title||'',required:true,max:160}),field('url','Source URL (optional)',{value:source?.url||'',type:'url',max:2000,help:'HTTP or HTTPS only. Research Atlas never fetches this URL automatically.'}),field('notes','Source notes',{value:source?.notes||'',type:'textarea',max:6000,help:'Record context, limitations, and passages you can verify. Keep attribution clear.'})
  ],data=>{const next={id:source?.id||newId('source'),title:data.get('title'),url:data.get('url'),notes:data.get('notes')};update({...workspace,sources:source?workspace.sources.map(item=>item.id===source.id?next:item):[...workspace.sources,next]},'Source saved.');});
}
function editClaim(claim=null){
  if(!claim&&workspace.claims.length>=LIMITS.claims){toast('This workspace already has 200 claims.');return;}
  openEditor(claim?'Edit claim':'Add a claim',claim?'Save claim':'Add claim',[
    field('text','What is the claim?',{value:claim?.text||'',type:'textarea',required:true,max:1800,help:'Write one idea that evidence could support, challenge, or qualify.'})
  ],data=>{const next={id:claim?.id||newId('claim'),text:data.get('text'),status:'open',evidence:claim?.evidence||[]};update({...workspace,claims:claim?workspace.claims.map(item=>item.id===claim.id?next:item):[...workspace.claims,next]},claim?'Claim updated and marked for review.':'Claim added. Connect a source to record the evidence.');});
}
function editEvidence(claim,evidence=null){
  const choices=workspace.sources.filter(source=>source.id===evidence?.sourceId||!claim.evidence.some(link=>link.sourceId===source.id)).map(source=>[source.id,source.title]);
  if(!choices.length){toast(workspace.sources.length?'All available sources are already linked. Add another source in the library.':'Add your first source, then connect it to the claim.');setView('sources');if(!workspace.sources.length)editSource();return;}
  openEditor(evidence?'Edit evidence link':'Connect a source','Save evidence',[
    field('sourceId','Source',{type:'select',choices,value:evidence?.sourceId||choices[0][0],required:true}),field('stance','How does it relate to this claim?',{type:'select',choices:[['supports','Supports — evidence in favor'],['challenges','Challenges — counter-evidence'],['context','Context — useful background']],value:evidence?.stance||'context'}),field('note','Your reasoning',{type:'textarea',value:evidence?.note||'',max:1000,help:'Explain the connection, including caveats. A linked source does not automatically prove a claim.'})
  ],data=>{const next={sourceId:data.get('sourceId'),stance:data.get('stance'),note:data.get('note')};update({...workspace,claims:workspace.claims.map(item=>item.id===claim.id?{...item,status:'open',evidence:evidence?item.evidence.map(link=>link.sourceId===evidence.sourceId?next:link):[...item.evidence,next]}:item)},'Evidence linked; claim marked for review.');});
}
function editQuestion(question=null){
  if(!question&&workspace.questions.length>=LIMITS.questions){toast('This workspace already has 200 open questions.');return;}
  openEditor(question?'Edit question':'Add an open question','Save question',[
    field('text','What still needs investigation?',{value:question?.text||'',type:'textarea',max:800,required:true,help:'Name a missing source, an assumption, or a concrete next check.'})
  ],data=>{const next={id:question?.id||newId('question'),text:data.get('text'),done:question?.done||false};update({...workspace,questions:question?workspace.questions.map(item=>item.id===question.id?next:item):[...workspace.questions,next]},'Question saved.');});
}
$('editor-form').addEventListener('submit',event=>{
  event.preventDefault();try{submitEditor(new FormData(event.currentTarget));$('editor-dialog').close();}catch(error){$('dialog-error').textContent=error.message||'Please check these fields.';$('dialog-error').hidden=false;}
});
for(const id of ['close-dialog','cancel-dialog'])$(id).addEventListener('click',()=>$('editor-dialog').close());
for(const nav of document.querySelectorAll('[data-view]'))nav.addEventListener('click',()=>setView(nav.dataset.view));
for(const id of ['add-source','empty-add-source'])$(id).addEventListener('click',()=>editSource());
for(const id of ['add-claim','empty-add-claim'])$(id).addEventListener('click',()=>editClaim());
for(const id of ['add-question','empty-add-question'])$(id).addEventListener('click',()=>editQuestion());
$('edit-brief').addEventListener('click',editBrief);
$('claim-search').addEventListener('input',renderClaims);$('claim-filter').addEventListener('change',renderClaims);$('source-search').addEventListener('input',renderSources);
function resetFilters(){$('claim-search').value='';$('claim-filter').value='all';$('source-search').value='';view='claims';}
function startBlank(){if((dirty||workspace.sources.length||workspace.claims.length)&&!confirm('Start a new workspace in this tab? Download a backup to keep the current work. Your saved device copy is unchanged until you save again.'))return;workspace=blankWorkspace();dirty=true;saved=false;resetFilters();render();editBrief();}
for(const id of ['new-workspace','start-blank'])$(id).addEventListener('click',startBlank);
$('load-example').addEventListener('click',()=>{if((dirty||!workspace.example)&&!confirm('Replace this tab with a fictional example? Download a backup first to keep your current work.'))return;workspace=demoWorkspace();dirty=false;saved=false;resetFilters();render();toast('Fictional research exercise loaded. It has not been saved.');});
$('save-workspace').addEventListener('click',()=>{
  try{localStorage.setItem(STORAGE_KEY,serialize(workspace));saved=true;dirty=false;$('storage-warning').hidden=true;render();toast('Saved on this browser. Download a backup for a portable copy.');}
  catch{toast('Could not save on this device. Download a workspace backup before leaving.');}
});
$('forget-saved').addEventListener('click',()=>{if(!confirm('Delete the saved copy from this browser? The workspace currently open in this tab will stay available.'))return;try{localStorage.removeItem(STORAGE_KEY);saved=false;dirty=true;render();toast('Saved device copy removed. The current tab is unchanged.');}catch{toast('This browser did not allow access to local storage.');}});
function download(filename,content,type){const url=URL.createObjectURL(new Blob([content],{type})),link=node('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export-json').addEventListener('click',()=>{download('research-atlas-workspace.json',serialize(workspace),'application/json;charset=utf-8');toast('Workspace backup downloaded. It contains your notes in plain text.');});
$('export-report').addEventListener('click',()=>{download('research-atlas-report.md',markdownReport(workspace),'text/markdown;charset=utf-8');toast('Research report downloaded with numbered sources and open questions.');});
$('import-json').addEventListener('click',()=>$('import-file').click());
$('import-file').addEventListener('change',async event=>{
  const file=event.target.files?.[0];event.target.value='';if(!file)return;
  if(file.size>MAX_IMPORT_BYTES){toast('Workspace exceeds the 20 MB import limit.');return;}
  let imported;try{imported=parseWorkspace(await file.text());}catch(error){toast(error.message);return;}
  if(!confirm(`Replace this tab with “${imported.title}”? Download a backup first to keep your current work.`))return;
  workspace=imported;dirty=true;saved=false;resetFilters();render();toast('Workspace imported. Save on this device when you are ready.');
});
for(const action of document.querySelectorAll('[data-action]'))action.addEventListener('click',()=>$(action.dataset.action).click());
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
render();
