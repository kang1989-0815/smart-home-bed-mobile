import {openPrescriptionGeneration,savePrescriptionBatch} from './prescription-generation.js?v=20261223-emr-reference-disabled';
import {bedRecords,activeBed,historyBedFilter,chooseHistoryBed,belongsToBed} from './order-history-bed.js?v=20261222-history-input-field';
import {WmDropdownIcon} from './mobile-icons.js?v=20261218-answer-avatar';
import { renderPatientDiagnoses, getPatientDiagnoses } from './patient-records.js?v=20261211-navigation-refresh';
import { WmConfirm } from './mobile-form.js?v=20261218-welcome-selected';
import { WmSearchField } from './mobile-form.js?v=20261218-welcome-selected';
import { openDatetimePicker } from './datetime-picker.js?v=20261211-navigation-refresh';
import { escapeField as esc, WmButton, WmCategoryNav, WmNavBar, WmPopupHeader, WmEmpty, WmPicker, WmCheckbox, WmTabs, WmTabBar } from './mobile-form.js?v=20261218-welcome-selected';
let issuedOnlyValid=false;
let pendingOpen=false, catalogScroll=0, expandedGroups=new Map();
let referenceBed=null;
let issuedAt='',referenceMode='',referenceScope='个人',referencePeriod=3,examGroup='';
let patientKey='',ctx,kind='检查',view='',category='CT',query='',diagnosis='',selected=[],picked=new Set();
const catalog=[{id:'ct1',kind:'检查',category:'CT',name:'头部CT平扫',department:'放射科',price:120},{id:'ct2',kind:'检查',category:'CT',name:'胸部CT平扫',department:'放射科',price:180},{id:'us1',kind:'检查',category:'超声',name:'腹部超声',department:'超声医学科',price:90},{id:'ecg',kind:'检查',category:'心电图',name:'常规心电图',department:'心电图室',price:30},{id:'lab1',kind:'检验',category:'常规',name:'血常规',department:'检验科',price:18},{id:'lab2',kind:'检验',category:'生化',name:'肝功能',department:'检验科',price:65},{id:'lab3',kind:'检验',category:'生化',name:'血糖',department:'检验科',price:10}];
// 来自用户提供的 CT 目录截图，未展开分类不补造收费项目。
catalog.push(
 {id:'ct-source-enhanced',kind:'检查',category:'CT',name:'CT增强(国产)',department:'ct检查c',price:469},
 {id:'ct-source-clinical',kind:'检查',category:'CT',name:'临床项目',department:'ct检查c',price:96},
 {id:'ct-source-small',kind:'检查',category:'CT',name:'临+小',department:'ct检查c',price:400}
);

function key(){return 'wdm-applications-'+(ctx.patient.id||ctx.patient.number);}
function readJSON(name,fallback){try{const value=JSON.parse(localStorage.getItem(name));return value&&typeof value===typeof fallback?value:fallback;}catch{return fallback;}}
function saved(){const value=readJSON(key(),[]);return Array.isArray(value)?value:[];}
function rows(){const statuses=readJSON(key()+'-statuses',{});return [...saved(),{id:'seed-multi-'+kind,kind,name:kind==='检查'?'家床综合检查':'家床常规检验',date:'2026-12-05 09:30:00',doctor:'李医生',status:'有效',diagnosis:'健康管理随访',items:catalog.filter(r=>r.kind===kind).map(r=>({...r,quantity:1}))},...catalog.filter((_,i)=>[0,2,4].includes(i)).map((r,i)=>({id:'seed-'+r.id,kind:r.kind,name:r.name,date:'2026-12-01 09:30:00',doctor:'李医生',status:'有效',diagnosis:'健康管理随访',items:[{...r,quantity:1}]}))].map(r=>({...r,status:statuses[r.id]||r.status}));}
const examCategories=['ct检查c','放射(急诊)','超声专家门诊','超声医学科','放射','输血科','核医学科','胃肠镜中心','神经内科','康复科','心电图室'];
function categories(){if(kind==='检查')return examCategories;return [...new Set(catalog.filter(r=>r.kind===kind).map(r=>r.category))];}
function beginApplication(){view='new';referenceMode='';category='';examGroup='';pendingOpen=false;catalogScroll=0;expandedGroups.clear();selected=[];diagnosis='';query='';issuedAt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T');}
export function openApplicationOrder(context,type){renderApplicationOrders(context,type);beginApplication();context.rerender();}
export function renderApplicationOrders(context,type,onlyValid=issuedOnlyValid){if(issuedOnlyValid!==onlyValid){issuedOnlyValid=onlyValid;picked.clear();}ctx=context;const current=key();if(patientKey!==current){patientKey=current;view='';selected=[];picked.clear();diagnosis='';query='';}if(kind!==type){kind=type;category=categories()[0];view='';selected=[];picked.clear();}if(view==='new'){const content=referenceMode?referencePage():form();view='';const background=renderApplicationOrders(context,type);view='new';queueMicrotask(()=>{const popup=document.querySelector('#ap-create-popup');if(popup&&!popup.open){popup.showModal();
const catalogPane=popup.querySelector('#ap-projects');
if(catalogPane) catalogPane.scrollTop=catalogScroll;
popup.querySelector('#ap-pending-sheet')?.showModal();}});return background+`<dialog id="ap-create-popup" class="ap-create-popup" aria-label="${referenceMode?'引用申请项目':kind+'开具'}" data-component="WmPopup">${content}</dialog>`;}return `<div class="ap-work ap-issued-list">${rows().filter(r=>r.kind===kind&&(!issuedOnlyValid||r.status==='有效')).map(renderIssuedApplication).join('')||WmEmpty({text:'暂无申请单'})}${applicationActions()}</div>`;}
function renderIssuedApplication(record){
 const status=record.status==='处方'?'处方':record.status;
 const applicationName=record.applicationName||record.templateName||((record.items||[]).length>1||record.name!==record.items?.[0]?.name?record.name:'');
 return `<article class="ap-issued-group" data-component="WmCard" aria-label="${esc(record.name)}">${(record.items||[]).map((project,index)=>`<section class="ap-issued-project ${index?'is-continuation':''}"><div class="ap-issued-title">${index===0?`<label class="ap-issued-check">${WmCheckbox({attributes:`data-ap-check="${esc(record.id)}"`,label:'选择'+record.name,checked:picked.has(record.id),disabled:record.status!=='有效'})}</label>`:''}<strong>${esc(project.name)}</strong><span class="ap-tag ${record.status==='有效'?'ap-tag-active':''}" data-component="WmTag">${esc(status)}</span></div><div class="ap-issued-meta">${index===0?`${applicationName?`<span>${esc(applicationName)}</span>`:''}<time>${esc(record.date)}</time>`:''}<span>${esc(project.department||'未记录科室')}</span><span>×${esc(project.quantity)}</span><span>¥${(Number(project.price||0)*Number(project.quantity||0)).toFixed(2)}</span><span>${esc(record.doctor||'未记录医生')}</span>${project.urgent?'<span class="ap-issued-urgent">急</span>':''}</div></section>`).join('')||WmEmpty({text:'暂无申请项目'})}</article>`;
}

function previewApplicationPrescriptions(chosen){
 const owner=key(),patientId=ctx.patient.id||ctx.patient.number;
 const groups=chosen.map(row=>({title:row.kind+'处方',source:row,diagnosis:row.diagnosis||'',items:row.items.map(item=>({name:item.name,summary:item.department,time:row.date,quantity:Number(item.quantity)||1,unit:'次'}))}));
 openPrescriptionGeneration({context:ctx,groups,onConfirm:drafts=>{
  if(key()!==owner||drafts.some(draft=>{const live=rows().find(row=>row.id===draft.source.id);return !live||live.status!=='有效'||JSON.stringify(live)!==JSON.stringify(draft.source);})){ctx.notify('患者或申请单已改变，请重新选择');return false;}
  const statuses=readJSON(owner+'-statuses',{});
  const entries=drafts.map((draft,index)=>{const row=draft.source;statuses[row.id]='处方';return {id:Date.now()+index,applicationId:row.id,title:row.kind+'处方',date:draft.date.replace('T',' ')+':00',diagnosis:draft.diagnosis,status:'待划价',amount:row.items.reduce((sum,item,i)=>sum+Number(item.price||0)*draft.items[i].quantity,0),items:row.items.map((item,i)=>[item.name,draft.items[i].quantity+'次',item.department])};});
  try{savePrescriptionBatch({rxKey:'wdm-generated-rx-'+patientId,stateKey:owner+'-statuses',entries,state:statuses});}catch(error){ctx.notify(error.message||'保存失败，请重试');return false;}
  picked.clear();ctx.rerender();ctx.notify('已生成处方，请到处方页查看');return true;
 }});
}
function applicationActions(){
 const chosen=rows().filter(row=>picked.has(row.id)&&row.kind===kind);
 const disabled=chosen.length ? '' : ' disabled';
 return `<div class="ap-batch ap-list-actions" data-component="WmSticky">
  <div class="ap-selection-actions"><span>已选 ${chosen.length} 张</span>
   ${WmButton({label:'作废',action:'data-ap-void'+disabled,variant:'outline'})}
   ${WmButton({label:'生成处方',action:'data-ap-generate'+disabled,variant:'outline'})}
   ${WmButton({label:'新建',action:'data-ap-new data-bottom-new',variant:'primary'})}
  </div>
 </div>`;
}

function item(i){return `<div class="ap-item"><strong>${i.urgent?'急 · ':''}${esc(i.name)}</strong><p>${esc(i.department)}　×${i.quantity} <span>¥${(i.price*i.quantity).toFixed(2)}</span></p></div>`;}
function form(){
 const diagnosisText=esc(diagnosis||'请选择诊断');
 return `<div class="ap-work">
   ${WmNavBar({title:'新建临时医嘱',backAttribute:'data-ap-back',backLabel:'返回'})}
   ${WmTabBar({items:['药品','治疗项','中草药','文字','检查','检验'],value:kind,action:'data-ap-create-kind',label:'医嘱分类',className:'order-kind-tabs wm-sketch-tabs'})}
   <div class="ap-opening-fields" data-component="WmForm">
     <div class="ap-time" data-component="WmDatetimePicker">
       <input type="hidden" data-ap-time value="${esc(issuedAt)}">
       <button type="button" data-ap-date title="开具时间" aria-label="选择开具时间" aria-haspopup="dialog"><span data-date-display>${esc(issuedAt.replace('T',' '))}</span><svg class="ap-field-icon" data-component="WmIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3m-10 3h3"/></svg></button>
     </div>
     <button type="button" class="ap-diagnosis-select" data-ap-diagnoses data-component="WmCell" aria-haspopup="dialog">
       <span title="${diagnosisText}">${diagnosisText}</span><svg class="ap-field-icon" data-component="WmIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
     </button>
     ${WmButton({label:'快捷诊断录入',action:'data-ap-quick-diagnosis'})}
   </div>
   <div class="ap-search-toolbar">
     ${WmSearchField({attributes:'id="ap-project-search"',value:query,placeholder:'搜索申请项目',label:'搜索申请项目'})}
     <div class="ap-shortcuts">
       ${WmButton({label:'引用历史',action:'data-ap-reference="history"'})}
       ${WmButton({label:'引用模板',action:'data-ap-reference="template"'})}
     </div>
   </div>
   <div class="ap-catalog">
     ${WmCategoryNav({items:categories(),value:category,attribute:'data-ap-category'})}
     <div id="ap-projects">${projects()}</div>
   </div>
   ${submissionBar()}<p id="ap-error" role="alert"></p>
   ${pendingOpen?pendingSheet():''}
 </div>`;
}

function submissionBar(inSheet=false){
 const total=selected.reduce((sum,row)=>sum+row.price*row.quantity,0);
 return `<div class="ap-submit">
   <button type="button" class="ap-pending-trigger" ${inSheet?'data-ap-pending-close':'data-ap-pending'} aria-expanded="${inSheet}">待开具 <b>${selected.length}</b> <em>¥${total.toFixed(2)}</em></button>
   ${WmButton({label:'录入医嘱',action:'data-ap-save '+(!selected.length?'disabled':'' ),variant:'primary'})}
 </div>`;
}

function pendingSheet(){
 const groups=Map.groupBy ? Map.groupBy(selected,row=>draftGroup(row)) : selected.reduce((map,row)=>{
   const name=draftGroup(row);
   if(!map.has(name)) map.set(name,[]);
   map.get(name).push(row);
   return map;
 },new Map());
 return `<dialog id="ap-pending-sheet" class="ap-pending-sheet" aria-label="待开具申请单" data-component="WmPopup">
   ${WmPopupHeader({title:'待开具申请单（'+selected.length+'项）',actions:WmButton({label:'清空',action:'data-ap-clear '+(selected.length?'':'disabled'),variant:'text'})+WmButton({label:'关闭',action:'data-ap-pending-close',variant:'text'})})}
   <div class="ap-pending-list">${[...groups].map(([name,rows])=>`
     <section class="record-card"><h3>${esc(name)} × ${rows.length}</h3>
       
       ${rows.map(pendingItem).join('')}
     </section>`).join('')||'<p class="wm-empty" data-component="WmEmpty" role="status">没有数据</p>'}</div>
   <p id="ap-pending-error" role="alert"></p>${submissionBar(true)}
 </dialog>`;
}

function draftGroup(row){
 return row.group || projectMetadata[row.id]?.exam || row.category;
}

function pendingItem(row){
 const name=esc(row.name);
 const part=projectMetadata[row.id]?.part;
 return `<div class="ap-selected ap-pending-item">
   <span>${row.urgent?'<b class="ap-urgent-tag">急</b> ':''}${name}${part?` <small>${esc(part)}</small>`:''}</span>
   <button type="button" class="ap-department-trigger" data-component="WmPickerTrigger" data-ap-department="${esc(row.id)}" aria-label="选择执行科室，当前${esc(row.department)}" aria-haspopup="dialog"><span>${esc(row.department)}</span>${WmDropdownIcon()}</button>
   <div data-component="WmStepper">
     <button type="button" data-ap-qty="${row.id}" data-delta="-1" ${row.quantity<=1?'disabled':''} aria-label="减少${name}">−</button>
     <input class="wm-mobile-input" type="number" min="1" max="99" inputmode="numeric" data-ap-number="${row.id}" value="${row.quantity}" aria-label="${name}数量">
     <button type="button" data-ap-qty="${row.id}" data-delta="1" ${row.quantity>=99?'disabled':''} aria-label="增加${name}">＋</button>
   </div>
   <strong>¥${(row.price*row.quantity).toFixed(2)}</strong>
   
   
 </div>`;
}

function projectButton(row,group=''){
 const added=selected.some(item=>item.id===row.id);
 return `<button type="button" class="ap-project" data-ap-add="${row.id}" data-project-group="${esc(group)}" aria-pressed="${added}" aria-label="${added?'移除':'加入'}${esc(row.name)}"><span>${esc(row.name)}</span><small>¥${row.price.toFixed(2)}</small><span aria-hidden="true">${added?'－':'＋'}</span></button>`;
}

function projectButtons(){
 return catalog.filter(row=>row.kind===kind&&row.name.includes(query.trim())).map(row=>projectButton(row)).join('')||'<div class="wm-empty" data-component="WmEmpty" role="status">暂无匹配项目</div>';
}
let applicationEventsInitialized=false;
export function initApplicationOrders(){if(applicationEventsInitialized)return;applicationEventsInitialized=true;
 document.addEventListener('click',async event=>{const button=event.target.closest('[data-ap-create-kind]');if(!button||!ctx||button.dataset.apCreateKind===kind)return;const next=button.dataset.apCreateKind;if(selected.length&&!await WmConfirm({title:'切换医嘱分类',message:'待开立项目尚未录入，切换后将清空，确认切换？',confirmText:'切换'}))return;view='';selected=[];document.dispatchEvent(new CustomEvent('wm-open-order-category',{detail:{category:next}}));});
 document.addEventListener('cancel',event=>{if(event.target.id!=='ap-create-popup')return;event.preventDefault();event.target.querySelector('[data-ap-back]')?.click();},true);
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-ap-pending],[data-ap-pending-close],[data-ap-clear],[data-ap-urgent],[data-ap-new],[data-ap-back],[data-ap-category],[data-ap-add],[data-ap-qty],[data-ap-remove],[data-ap-save],[data-ap-generate],[data-ap-void]');if(!b||!ctx)return;const d=b.dataset;
if(view==='new') catalogScroll=document.querySelector('#ap-projects')?.scrollTop||0;
if('apPending'in d) pendingOpen=true;
if('apPendingClose'in d) pendingOpen=false;
if('apClear'in d) selected=[];
if(d.apUrgent){
 const row=selected.find(item=>item.id===d.apUrgent);
 if(row) row.urgent=!row.urgent;
}
if('apGenerate'in d||'apVoid'in d){const chosen=rows().filter(r=>picked.has(r.id)&&r.status==='有效');if('apGenerate'in d){if(!chosen.length){ctx.notify('请选择有效申请单');return;}previewApplicationPrescriptions(chosen);return;}if(!chosen.length){ctx.notify('请选择有效申请单');return;}if('apVoid'in d&&!await WmConfirm({title:'作废申请单',message:'确认作废已选的 '+chosen.length+' 张申请单？',confirmText:'作废'}))return;try{const statuses=readJSON(key()+'-statuses',{});chosen.forEach(r=>statuses[r.id]='apGenerate'in d?'处方':'已作废');localStorage.setItem(key()+'-statuses',JSON.stringify(statuses));picked.clear();ctx.notify('apGenerate'in d?'已生成处方，请到处方页查看':'申请单已作废');}catch{ctx.notify('保存失败，请重试');}ctx.rerender();return;}if('apNew'in d)beginApplication();if('apBack'in d){if(selected.length&&!await WmConfirm({title:'退出开具',message:'待开立医嘱尚未录入，确认退出？',confirmText:'退出'}))return;view='';selected=[];}if(d.apCategory){category=d.apCategory;query='';examGroup='';catalogScroll=0;expandedGroups.clear();}if(d.apAdd){const r=selected.find(r=>r.id===d.apAdd);if(r)selected=selected.filter(item=>item.id!==r.id);else selected.push({...catalog.find(item=>item.id===d.apAdd),quantity:1,group:d.projectGroup});}if(d.apQty){const r=selected.find(r=>r.id===d.apQty);r.quantity=Math.max(1,Math.min(99,r.quantity+Number(d.delta)));}if(d.apRemove)selected=selected.filter(r=>r.id!==d.apRemove);if('apSave'in d){if(!diagnosis.trim()||!selected.length){const message=selected.length?'请选择诊断后录入':'请先选择申请项目';const error=document.querySelector(pendingOpen?'#ap-pending-error':'#ap-error');if(error){error.textContent=message;error.scrollIntoView({block:'nearest'});}ctx.notify(message);if(selected.length&&pendingOpen){pendingOpen=false;ctx.rerender();}return;}try{const all=saved();all.unshift({id:'AP'+Date.now(),kind,name:selected[0].name+(selected.length>1?'等'+selected.length+'项':''),date:issuedAt.replace('T',' ')+':00',doctor:'李医生',status:'有效',diagnosis:diagnosis.trim(),items:selected.map(r=>({...r}))});localStorage.setItem(key(),JSON.stringify(all));view='';ctx.notify('医嘱已录入');}catch{ctx.notify('保存失败，请重试');return;}}ctx.rerender();});document.addEventListener('input',e=>{if(e.target.id==='ap-project-search'){
 const input=e.target;
 query=input.value;
 input.parentElement.querySelector('[data-wm-search-clear]').hidden=!query;
 document.querySelector('#ap-projects').innerHTML=projects();
}});document.addEventListener('change',e=>{if(e.target.dataset.apCheck){const id=e.target.dataset.apCheck;e.target.checked?picked.add(id):picked.delete(id);ctx.rerender();}if(e.target.dataset.apNumber){const r=selected.find(r=>r.id===e.target.dataset.apNumber);if(r)r.quantity=Math.max(1,Math.min(99,Math.floor(Number(e.target.value)||1)));e.target.value=r?.quantity||1;document.querySelectorAll('.ap-pending-trigger em').forEach(amount=>amount.textContent='¥'+selected.reduce((sum,row)=>sum+row.price*row.quantity,0).toFixed(2));e.target.closest('.ap-pending-item').querySelector('strong').textContent='¥'+(r.price*r.quantity).toFixed(2);e.target.previousElementSibling.disabled=r.quantity<=1;e.target.nextElementSibling.disabled=r.quantity>=99;}});}

// 原系统功能对照后的项目本地封装，引用数据仅使用当前演示患者的本地记录。
document.addEventListener('click',event=>{
 const clear=event.target.closest('[data-ap-search-clear]');
 if(!clear)return;
 const input=clear.parentElement.querySelector('input');
 input.value='';
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.focus();
});

function quickDiagnosis(){
 const dialog=document.createElement('dialog');
 dialog.className='ap-diagnosis-manager';
 dialog.dataset.component='WmPopup';
 dialog.setAttribute('aria-label','快捷诊断录入');
 const render=()=>{
   dialog.innerHTML=`<header class="ap-dx-head"><h2>快捷诊断录入</h2><button type="button" data-manager-close aria-label="关闭快捷诊断录入">×</button></header><div class="ap-dx-body">${renderPatientDiagnoses({...ctx,rerender:render})}</div><footer><button type="button" class="primary-button" data-manager-done>完成</button></footer>`;
   dialog.querySelector('[data-manager-close]').onclick=()=>dialog.close();
   dialog.querySelector('[data-manager-done]').onclick=()=>dialog.close();
 };
 render();
 dialog.addEventListener('close',()=>{dialog.remove();ctx.rerender();},{once:true});
 document.querySelector('#ap-create-popup').append(dialog);
 dialog.showModal();
}

function diagnosisPicker(){
 const names=[...new Set(getPatientDiagnoses(ctx).map(row=>row.name))];
 const dialog=document.createElement('dialog');dialog.className='ap-dialog ap-diagnosis-picker';dialog.dataset.component='WmPopup';dialog.setAttribute('aria-label','选择已有诊断');
 dialog.innerHTML=`<header><h2>请选择诊断</h2><button data-close aria-label="关闭诊断选择">×</button></header><form>${names.length?'':'<p class="wm-empty" data-component="WmEmpty" role="status">暂无诊断，请先通过快捷诊断录入下达</p>'}${names.map((name,i)=>`<label class="ap-diagnosis-option" data-component="WmCheckbox"><input type="checkbox" name="diagnosis" value="${esc(name)}" ${diagnosis.split('；').includes(name)?'checked':''}>${esc(name)}</label>`).join('')}<button class="primary-button" type="submit">确定</button></form>`;
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.querySelector('form').onsubmit=e=>{e.preventDefault();diagnosis=[...dialog.querySelectorAll('input:checked')].map(i=>i.value).join('；');dialog.close();ctx.rerender();};dialog.addEventListener('close',()=>dialog.remove());document.querySelector('#ap-create-popup').append(dialog);dialog.showModal();
}
const templates=[{id:'tpl-ct',kind:'检查',scope:'个人',name:'头部CT检查',items:[{...catalog[0],quantity:1}]},{id:'tpl-us',kind:'检查',scope:'科室',name:'腹部超声检查',items:[{...catalog[2],quantity:1}]},{id:'tpl-ecg',kind:'检查',scope:'全院',name:'常规心电图',items:[{...catalog[3],quantity:1}]},{id:'tpl-lab',kind:'检验',scope:'个人',name:'常规检验组套',items:[{...catalog[4],quantity:1},{...catalog[6],quantity:1}]},{id:'tpl-liver',kind:'检验',scope:'科室',name:'肝功能检查',items:[{...catalog[5],quantity:1}]},{id:'tpl-glu',kind:'检验',scope:'全院',name:'血糖检查',items:[{...catalog[6],quantity:1}]}];
function referenceRows(){const cutoff=new Date();cutoff.setMonth(cutoff.getMonth()-referencePeriod);return (referenceMode==='history'?rows().filter(r=>r.kind===kind&&belongsToBed(r,referenceBed||activeBed(ctx.patient),bedRecords(ctx.patient))):templates.filter(r=>r.kind===kind&&r.scope===referenceScope)).filter(r=>!query.trim()||r.name.includes(query.trim()));}
function referencePage(){const history=referenceMode==='history';return `<div class="ap-work ap-reference-page">${WmNavBar({title:'引用'+(history?'历史':'模板'),backAttribute:'data-ap-reference-back',backLabel:'返回开具'})}${history?historyBedFilter(referenceBed||activeBed(ctx.patient)):''}<section class="ap-reference-tools">${history?'':`<div class="ap-reference-tabs" data-component="WmTabs">${(history?[3,6,12]:['个人','科室','全院']).map(v=>`<button data-ap-reference-filter="${v}" aria-pressed="${history?referencePeriod===v:referenceScope===v}">${history?'最近'+(v===12?'一年':v+'月'):v}</button>`).join('')}</div>`}<div class="ap-search-field">${WmSearchField({attributes:'data-ap-reference-search',value:query,placeholder:'搜索'+(history?'历史':'模板'),label:'搜索引用记录'})}</div></section><div id="ap-reference-list">${referenceList()}</div><div class="ap-submit"><button type="button" class="ap-pending-trigger" data-ap-pending aria-haspopup="dialog">待开具 <b>${selected.length}</b> 项</button><button class="primary-button" data-ap-reference-back>完成引用</button></div>${pendingOpen?pendingSheet():''}</div>`;}
function referenceList(){return referenceRows().map(r=>{
 const allAdded=r.items.every(i=>selected.some(row=>row.id===i.id));
 return `<section class="record-card ap-reference-card" data-component="WmCard"><h2>${esc(r.name)}</h2>${r.date?`<p class="ap-reference-date">${esc(r.date)}</p>`:''}${r.items.map((i,n)=>{
 const added=selected.some(row=>row.id===i.id);
 return `<div class="ap-reference-item" data-component="WmCell"><span>${esc(i.name)}<small>${esc(i.department)} · ×${i.quantity} · ¥${(i.price*i.quantity).toFixed(2)}</small></span><button data-button-purpose="secondary" class="outline-button" data-component="WmButton" data-ap-cite="${r.id}" data-index="${n}" ${added?'disabled':''}>${added?'已引用':'引用'}</button></div>`;
 }).join('')}<div class="ap-reference-card-footer"><span>${r.items.length} 项</span><button data-button-purpose="secondary" class="outline-button ap-cite-all" data-component="WmButton" data-ap-cite="${r.id}" ${allAdded?'disabled':''}>引用全部</button></div></section>`;
 }).join('')||'<div class="wm-empty" data-component="WmEmpty">暂无可引用记录</div>';}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ap-date],[data-ap-quick-diagnosis],[data-ap-diagnoses],[data-ap-reference],[data-ap-reference-back],[data-ap-reference-filter],[data-ap-cite]');if(!b||!ctx)return;const d=b.dataset;if('apDate'in d){openDatetimePicker(document.querySelector('[data-ap-time]'),{title:'开具时间'});return;}if('apQuickDiagnosis'in d){quickDiagnosis();return;}if('apDiagnoses'in d){diagnosisPicker();return;}if(d.apReference){referenceMode=d.apReference;referenceBed=activeBed(ctx.patient);query='';}if('apReferenceBack'in d){referenceMode='';query='';}if(d.apReferenceFilter){if(referenceMode==='history')referencePeriod=Number(d.apReferenceFilter);else referenceScope=d.apReferenceFilter;}if(d.apCite){const source=referenceRows().find(r=>r.id===d.apCite);if(!source)return;const items=d.index===undefined?source.items:[source.items[Number(d.index)]];const added=items.filter(i=>!selected.some(r=>r.id===i.id));added.forEach(i=>selected.push({...i}));ctx.notify(added.length?'已引用 '+added.length+' 项':'这些项目已引用');}ctx.rerender();});
document.addEventListener('input',e=>{if(e.target.matches('[data-ap-time]'))issuedAt=e.target.value;if(e.target.matches('[data-ap-reference-search]')){query=e.target.value;document.querySelector('#ap-reference-list').innerHTML=referenceList();}});

// 示例字典仅表达原系统的层级，不复制原系统收费字典。
const projectMetadata={'ct-source-enhanced':{exam:'ct检查颅脑ct',part:'脑后'},'ct-source-clinical':{exam:'ct检查颅脑ct',part:'脑后'},'ct-source-small':{exam:'ct检查颅脑ct',part:'脑后'},ct1:{exam:'头部CT',part:'头部'},ct2:{exam:'胸部CT',part:'胸部'},us1:{exam:'腹部超声',part:'腹部'},ecg:{exam:'心电图',part:'常规'}};
function projects(){
 if(!category&&!query.trim())return '<div class="wm-empty ap-catalog-empty" data-component="WmEmpty" role="status">选择左侧类别查看项目</div>';
 if(query.trim())return projectButtons();
 const categoryMap={'ct检查c':'CT','超声医学科':'超声','心电图室':'心电图'};
 const available=catalog.filter(r=>r.kind===kind&&r.category===(kind==='检查'?categoryMap[category]:category));
 if(!available.length)return WmEmpty({text:'当前类别暂无本地项目数据'});
 if(kind==='检验'){
   const bundles=templates.filter(t=>t.kind==='检验'&&t.items.length>1&&t.items.some(i=>i.category===category));
   return available.map(row=>projectButton(row)).join('')+bundles.map(bundle=>
     projectGroup(bundle.id,bundle.name,bundle.items,false)).join('');
 }
 const groups=category==='ct检查c' ? ['ct检查颅脑ct','ct检查腹部','ct检查肢体','腹部'] : [...new Set(available.map(i=>projectMetadata[i.id].exam))];if(!groups.includes(examGroup))examGroup=groups[0];
 const examRows=available.filter(row=>projectMetadata[row.id].exam===examGroup);
 const parts=category==='ct检查c' && examGroup==='ct检查颅脑ct' ? ['脑后','脑前部','侧面'] : [...new Set(examRows.map(row=>projectMetadata[row.id].part))];
 return `${WmTabs({items:groups,value:examGroup,action:'data-ap-exam',label:'检查二级分类',className:'ap-exam-groups wm-exam-tabs'})}`+
   (parts.length ? parts.map((part,index)=>projectGroup(examGroup+':'+part,part,examRows.filter(row=>projectMetadata[row.id].part===part),index===0,examGroup)).join('') : WmEmpty({text:'此分类项目尚待核实'}));
}

function projectGroup(id,label,items,initiallyOpen,group=label){
 const open=expandedGroups.get(id)??initiallyOpen;
 return `<details class="ap-project-group" data-ap-group="${esc(id)}" ${open?'open':''} data-component="WmCollapse">
   <summary>${esc(label)} <small>${items.length}</small></summary>
   ${items.map(row=>projectButton(row,group)).join('') || WmEmpty({text:'此部位项目尚待核实'})}
 </details>`;
}

document.addEventListener('toggle',event=>{
 if(event.target instanceof Element&&event.target.matches('[data-ap-group]')&&event.target.isConnected){
   expandedGroups.set(event.target.dataset.apGroup,event.target.open);
 }
},true);
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-ap-exam]');
 if(!button||!ctx)return;
 examGroup=button.dataset.apExam;
 catalogScroll=0;
 ctx.rerender();
});

document.addEventListener('cancel',e=>{if(e.target.id==='ap-pending-sheet'){e.preventDefault();pendingOpen=false;ctx.rerender();return;}if(e.target.id==='ap-create-popup'){e.preventDefault();if(referenceMode){referenceMode='';query='';}else view='';ctx.rerender();}},true);

// 执行科室在待开具项目上逐项保存，复用移动端选择器。
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-ap-department]');
 if(!button || !ctx)return;
 const row=selected.find(item=>item.id===button.dataset.apDepartment);
 if(!row)return;
 const departments=[...new Set([row.department,...catalog.filter(item=>item.kind===row.kind).map(item=>item.department)])];
 WmPicker({title:'选择执行科室',options:departments.map(name=>({label:name,value:name})),value:row.department,parent:document.querySelector('#ap-pending-sheet'),onConfirm:value=>{row.department=value;ctx.rerender();}});
});

export function openAIApplicationEntry(context,type,items){
 initApplicationOrders();
 const matched=items.map(item=>catalog.find(row=>row.kind===type&&row.name===item.name));
 if(matched.some(item=>!item)){context.notify('部分项目未匹配到本地目录，请先核对项目');return;}
 const host=document.createElement('div');host.className='ai-application-entry-host';document.body.append(host);
 const cleanup=()=>{host.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());host.remove();context.rerender();};
 const entryContext={...context,rerender:()=>{if(view!=='new'){cleanup();return;}host.innerHTML=renderApplicationOrders(entryContext,type);}};
 renderApplicationOrders(entryContext,type);view='new';referenceMode='';category='';pendingOpen=matched.length>0;selected=matched.map(item=>({...item,quantity:1}));diagnosis='';query='';issuedAt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T');entryContext.rerender();
}

document.addEventListener('click',e=>{const button=e.target.closest('.ap-reference-page [data-history-bed]');if(!button||!ctx)return;chooseHistoryBed({patient:ctx.patient,bed:referenceBed||activeBed(ctx.patient),parent:button.closest('dialog'),onConfirm:bed=>{referenceBed=bed;query='';ctx.rerender();}});});
