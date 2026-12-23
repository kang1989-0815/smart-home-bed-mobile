import { WmConfirm, WmSearchField, WmCheckbox, WmButton } from './mobile-form.js?v=20261218-welcome-selected';
import { WmReadOnlyField, escapeField as esc } from './mobile-form.js?v=20261218-welcome-selected';
let ctx,kind='西医',stage='建床诊断',source='搜索下达';
const catalogue=[{name:'高血压',kind:'西医'},{name:'糖尿病',kind:'西医'},{name:'腰椎间盘突出',kind:'西医'},{name:'夏季热病',kind:'中医'},{name:'肝郁肾虚证',kind:'中医'},{name:'痰热阻肺证',kind:'中医'}];
const cache=new Map();
const key=()=>`wdm-diagnoses-${ctx.patient.id||ctx.patient.number||ctx.patient.name}`;
function records(){if(!cache.has(key())){try{const saved=JSON.parse(localStorage.getItem(key())||'null');cache.set(key(),saved||[{id:'initial',name:ctx.patient.diagnosis||'健康管理随访',kind:'西医',stage:'建床诊断',main:true,date:'2026-11-20',doctor:ctx.patient.doctor||'李医生'}]);}catch{cache.set(key(),[]);}}return cache.get(key());}
function save(rows){try{localStorage.setItem(key(),JSON.stringify(rows));cache.set(key(),rows);ctx.rerender();return true;}catch{ctx.notify('保存失败，请重试');return false;}}
export function renderPatientInformation(context){ctx=context;const p=ctx.patient;const group=(title,rows)=>`<section class="record-card patient-info-group" data-component="WmCellGroup"><h2 class="block-title">${title}</h2><dl>${rows.map(([label,value])=>WmReadOnlyField(label,value||'—')).join('')}</dl></section>`;return `<div class="patient-record-content">${group('家床信息',[['主治医师',p.doctor||'李医生'],['责任护士','张护士'],['主诊诊断',records().find(r=>r.main&&r.stage==='建床诊断')?.name||p.diagnosis||'健康管理随访'],['建床日期',p.date||'2026-11-20'],['就诊类型','医保'],['家床类别',p.kind||'西医'],['就诊卡号',p.number||p.bed],['穿戴设备','无']])}${group('基本信息',[['姓名',p.name],['性别 / 年龄',`${p.sex||'男'} / ${p.age||36}岁`],['联系电话','138****0000'],['出生日期','—'],['民族','汉族'],['婚姻状况','—'],['证件','身份证（未录入）'],['家庭住址','—']])}${group('家属信息',[['姓名','—'],['与患关系','家属'],['年龄','—'],['联系电话','—'],['家庭住址','—']])}</div>`;}
export function renderPatientDiagnoses(context){ctx=context;const rows=records().filter(r=>r.kind===kind&&r.stage===stage);return `<div class="patient-record-content diagnosis-workspace"><div class="dx-toolbar"><div class="dx-segments" data-component="WmTabs">${['西医','中医'].map(k=>`<button data-dx-kind="${k}" aria-pressed="${kind===k}">${k}</button>`).join('')}</div>${WmSearchField({attributes:'id="dx-inline-search"',placeholder:'搜索下达',label:'搜索下达诊断'})}<button class="dx-more outline-button" data-dx-more data-component="WmButton">更多</button></div><button type="button" class="dx-patient-type" data-dx-type-open data-component="WmCell" aria-haspopup="dialog"><span>患者类型</span><span class="dx-type-control">${esc(patientType())}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m6 9 6 6 6-6"/></svg></span></button><div class="dx-segments dx-stage">${['建床诊断','撤床诊断'].map(s=>`<button data-dx-stage="${s}" aria-pressed="${stage===s}">${s}</button>`).join('')}</div>${rows.length?rows.map(r=>`<section class="record-card dx-card" data-component="WmCard"><div><strong>${esc(r.name)}</strong><span class="status status-${r.main?'blue':'gray'}">${r.main?'主诊':'辅诊'}</span><span class="dx-kind" data-component="WmTag">${r.kind==='西医'?'西':'中'}</span></div><p>${esc(r.doctor)} 下达 · ${r.date}</p><div class="dx-card-actions">${WmButton({label:r.main?'设为辅诊':'设为主诊',action:`data-dx-action="${r.main?'secondary':'main'}" data-dx-id="${r.id}"`,variant:'text'})}${WmButton({label:'取消下达',action:`data-dx-action="remove" data-dx-id="${r.id}"`,variant:'text'})}</div></section>`).join(''):'<div class="wm-empty" data-component="WmEmpty" role="status">暂无诊断</div>'}</div>`;}
function sheet(){let d=document.querySelector('#dx-sheet');if(!d){d=document.createElement('dialog');d.id='dx-sheet';d.className='dx-sheet';d.dataset.component='WmPopup';document.body.append(d);}return d;}
function patientType(){return localStorage.getItem(key()+'-patient-type')||'普通家床患者';}
function openSearch(initialQuery=''){
 const d=sheet();d.dataset.component='WmPopup';const batch=source!=='搜索下达';let searchKind=kind,scope='个人',query=initialQuery;const picked=new Map();
 const history=readHistory();
 const draw=()=>{
 const list=source==='历史诊断'?history:catalogue.filter((r,i)=>source!=='常用诊断'||scope==='个人'||i%2===0);
 d.innerHTML=`<div class="sheet-head"><h2>${source}</h2><button data-dx-close class="icon-button" aria-label="关闭诊断搜索">×</button></div>
 <div class="dx-filter-row">${source==='常用诊断'?`<div class="dx-segments dx-scope-tabs" data-component="WmTabs">${['个人','科室'].map(v=>`<button data-dx-scope="${v}" aria-pressed="${scope===v}">${v}</button>`).join('')}</div>`:''}
 <div class="dx-segments dx-kind-segment" data-component="WmTabs">${['西医','中医'].map(v=>`<button data-dx-search-kind="${v}" aria-pressed="${searchKind===v}">${v}</button>`).join('')}</div></div>
 ${WmSearchField({attributes:'id="dx-search"',value:query,placeholder:'搜索诊断名称',label:'搜索诊断'})}<div class="dx-search-results"></div>${batch?'<button data-component="WmButton" data-button-purpose="primary" class="primary-button" data-dx-reference>引用（'+picked.size+'）</button>':''}`;
 const results=()=>{d.querySelector('.dx-search-results').innerHTML=list.filter(r=>r.kind===searchKind&&r.name.includes(query)).map(r=>{
 const exists=records().some(row=>row.name===r.name&&row.kind===r.kind&&row.stage===stage);
 return batch?`<label class="dx-reference-option" data-component="WmCheckbox">${WmCheckbox({attributes:`value="${esc(r.name)}"`,label:r.name,checked:picked.has(r.name),disabled:exists})}<span>${esc(r.name)}</span>${exists?'<small>已下达</small>':''}</label>`:`<button data-dx-select="${esc(r.name)}" data-select-kind="${r.kind}" ${exists?'disabled':''}><span>${esc(r.name)}</span><span>${exists?'已下达':'＋ 下达'}</span></button>`;
 }).join('')||'<p class="wm-empty" data-component="WmEmpty">暂无匹配诊断</p>';};results();
 d.querySelector('#dx-search').oninput=e=>{query=e.target.value.trim();results();};
 d.querySelectorAll('[data-dx-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.dxScope;draw();});
 d.querySelectorAll('[data-dx-search-kind]').forEach(b=>b.onclick=()=>{searchKind=b.dataset.dxSearchKind;draw();});
 d.querySelector('.dx-search-results').onchange=e=>{const r=list.find(r=>r.name===e.target.value);if(!r)return;e.target.checked?picked.set(r.name,r):picked.delete(r.name);d.querySelector('[data-dx-reference]').textContent='引用（'+picked.size+'）';};
 const confirm=d.querySelector('[data-dx-reference]');if(confirm){confirm.disabled=!picked.size;d.querySelector('.dx-search-results').addEventListener('change',()=>confirm.disabled=!picked.size);confirm.onclick=()=>{const rows=records().map(r=>({...r}));picked.forEach(r=>{if(!rows.some(v=>v.name===r.name&&v.kind===r.kind&&v.stage===stage))rows.push(makeDiagnosis(r,rows));});if(save(rows)){d.close();ctx.notify('诊断已引用');}};}
 };draw();d.showModal();
}
function readHistory(){return Array.from(new Map(records().map(r=>[r.kind+':'+r.name,{name:r.name,kind:r.kind}])).values());}
function makeDiagnosis(r,rows){return {id:'dx-'+Date.now()+'-'+rows.length,name:r.name,kind:r.kind,stage,main:!rows.some(v=>v.stage===stage&&v.main),date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date()),doctor:'李医生'};}
function moreActions(){const d=sheet();d.dataset.component='WmActionSheet';d.innerHTML='<div class="sheet-head"><h2>更多操作</h2></div><button data-dx-source="常用诊断">常用诊断<small>个人 / 科室</small></button><button data-dx-source="历史诊断">历史诊断<small>引用本地既往诊断</small></button><button disabled>AI 诊疗方案<small>尚未接入</small></button><button data-dx-close>取消</button>';d.showModal();}
export function initPatientRecords(){document.addEventListener('click',async e=>{if(e.target.closest('[data-dx-more]')){moreActions();return;}const k=e.target.closest('[data-dx-kind]');if(k){kind=k.dataset.dxKind;ctx.rerender();}const s=e.target.closest('[data-dx-stage]');if(s){stage=s.dataset.dxStage;ctx.rerender();}if(e.target.closest('[data-dx-add]')){source='搜索下达';openSearch();}const src=e.target.closest('[data-dx-source]');if(src){source=src.dataset.dxSource;sheet().close();openSearch();}if(e.target.closest('[data-dx-close]'))sheet().close();const choice=e.target.closest('[data-dx-select]');if(choice){const rows=records();if(rows.some(r=>r.name===choice.dataset.dxSelect&&r.stage===stage&&r.kind===(choice.dataset.selectKind||kind))){ctx.notify('该诊断已下达');return;}const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());if(save([...rows,{id:'dx-'+Date.now(),name:choice.dataset.dxSelect,kind:choice.dataset.selectKind||kind,stage,main:!rows.some(r=>r.stage===stage&&r.main),date,doctor:'李医生'}])){sheet().close();ctx.notify('诊断已下达');}}const menu=e.target.closest('[data-dx-menu]');if(menu){const d=sheet();d.dataset.component='WmActionSheet';d.innerHTML=`<h2>诊断操作</h2>${[['main','设为主诊'],['secondary','设为辅诊'],['remove','取消下达']].map(([a,t])=>`<button data-dx-action="${a}" data-dx-id="${menu.dataset.dxMenu}">${t}</button>`).join('')}<button data-dx-close>取消</button>`;d.showModal();}const action=e.target.closest('[data-dx-action]');if(action){const rows=records().map(r=>({...r})),row=rows.find(r=>r.id===action.dataset.dxId);if(!row)return;if(action.dataset.dxAction==='main')rows.forEach(r=>{if(r.stage===row.stage)r.main=r.id===row.id;});if(action.dataset.dxAction==='secondary')row.main=false;if(action.dataset.dxAction==='remove'&&!await WmConfirm({title:'取消下达',message:'确认取消该诊断的下达？',confirmText:'取消下达'}))return;const next=action.dataset.dxAction==='remove'?rows.filter(r=>r.id!==row.id):rows;if(save(next)){sheet().close();ctx.notify('诊断已更新');}}});}

// 申请开具共享同一患者诊断来源，避免已取消诊断重新出现。
export function getPatientDiagnoses(context){ctx=context;return records().map(row=>({...row}));}

// 搜索框输入直接进入诊断检索，患者类型仅保存到本地演示数据。
document.addEventListener('input',e=>{
 if(e.target.id==='dx-inline-search'&&e.target.value.trim()){
  const value=e.target.value;source='搜索下达';openSearch(value);
  const input=document.querySelector('#dx-search');input.focus();
 }
});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-dx-patient-type]')){
  try{localStorage.setItem(key()+'-patient-type',e.target.value);}catch{ctx.notify('保存失败，请重试');}
 }
});

// WinDesign Mobile Picker：底部选择、取消不修改、确定后回填。
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-dx-type-open]'))return;
 const d=document.createElement('dialog');d.className='dx-type-picker';d.dataset.component='WmPicker';d.setAttribute('aria-label','选择患者类型');
 d.innerHTML=`<header><button type="button" data-type-cancel>取消</button><h2>患者类型</h2><button type="button" data-type-confirm>确定</button></header><div class="dx-type-options" role="radiogroup" aria-label="患者类型">${['普通家床患者','中风病人','其他'].map(v=>`<label><input type="radio" name="patient-type" value="${v}" ${v===patientType()?'checked':''}><span>${v}</span></label>`).join('')}</div>`;
 d.querySelector('[data-type-cancel]').onclick=()=>d.close();
 d.querySelector('[data-type-confirm]').onclick=()=>{try{localStorage.setItem(key()+'-patient-type',d.querySelector('input:checked').value);d.close();ctx.rerender();}catch{ctx.notify('保存失败，请重试');}};
 d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
});
