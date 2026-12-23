import { hydrateEditableOrder, calculateOrderQuantity } from './order-edit-values.js?v=20261223-edit';
import {openPrescriptionGeneration,savePrescriptionBatch} from './prescription-generation.js?v=20261223-emr-reference-disabled';
import {historyBedFilter,chooseHistoryBed,belongsToBed} from './order-history-bed.js?v=20261222-history-input-field';
import {renderApplicationOrders,openApplicationOrder} from './applications.js?v=20261223-emr-reference-disabled';
import { orderGroups, normalizeGroups, makeGroup } from './order-groups.js?v=20261221-groups';
import { openHerbalPrescribing } from './herbal-prescribing.js?v=20261222-history-picker';
import { openDatetimePicker } from './datetime-picker.js?v=20261211-navigation-refresh';
import { bedRecords, activeBed } from './bed-history.js?v=20261211-navigation-refresh';
import { WmSearchField, WmConfirm, WmNavBar, WmButton, WmCell, WmEmpty, WmTabs, WmSticky, WmPicker, WmDropdownIcon, WmSidebar, WmCategoryNav, WmBottomPopup, WmPopupHeader, WmCheckbox, WmTabBar, WmPickerTrigger, WmStepperField, updateStepper, WmInputField } from './mobile-form.js?v=20261223-emr-reference-disabled';
// WinDesign Mobile 本地组合组件；按患者保存演示医嘱。
let term='临时',category='药品',selected=new Set(),ctx,patientId='',onlyValid=false;
const initialRows=()=>seedRows.map(r=>({...r}));
let rows=[
 {id:1,term:'临时',category:'药品',text:'奴皮试液 3ml*50瓶/盒 每次0.25ml 静滴 QD 1天 1瓶',time:'2026-11-24 14:37:28',status:'有效'},
 {id:2,term:'临时',category:'药品',text:'[甲]贝羚胶囊（12#）0.3g*1瓶/瓶 每次1瓶 测试用法3 QD 1天 1瓶',time:'2026-11-23 21:39:23',status:'有效'},
 {id:3,term:'临时',category:'药品',text:'[甲]贝羚胶囊（12#）0.3g*1瓶/瓶 每次0.3g 口服 BID 1天 2瓶',time:'2026-11-23 13:52:14',status:'有效'},
 {id:4,term:'临时',category:'药品',text:'奴皮试液 3ml*50瓶/盒 每次0.25ml 静滴 QD 1天 1瓶',time:'2026-10-15 14:50:42',status:'有效'},
 {id:5,term:'临时',category:'药品',text:'[甲]保和丸 200粒*1瓶/瓶 每次1瓶 口服 BID 1天 1瓶',time:'2026-10-15 14:39:42',status:'处方'},
 {id:6,term:'长期',category:'药品',text:'日常用药随访与核对',time:'2026-11-20 08:00:00',status:'有效'},
 {id:7,term:'临时',category:'治疗项',text:'基础护理 每日一次',time:'2026-11-24 09:00:00',status:'有效'},
 {id:8,term:'长期',category:'文字',text:'每日记录体温及血压',time:'2026-11-20 09:00:00',status:'有效'},
 {id:9,term:'临时',category:'中草药',text:'中草药处方随访',time:'2026-11-22 10:00:00',status:'有效'}];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 固定界面演示数据，剂量与配伍仅用于验证交互。
const herbalDemoRows=[
 {id:91001,term:'临时',category:'中草药',name:'草药整方示例一',status:'有效',time:'2026-12-10 09:30:00',issuedAt:'2026-12-10T09:30',department:'中药房',route:'煎服',frequency:'BID',herbalPacks:3,days:3,decoct:true,external:false,note:'',herbs:[{name:'黄芪',spec:'饮片',dose:15,unit:'g',price:0.18,note:''},{name:'党参',spec:'饮片',dose:10,unit:'g',price:0.32,note:''},{name:'白术',spec:'饮片',dose:10,unit:'g',price:0.25,note:''}]},
 {id:91002,term:'临时',category:'中草药',name:'草药整方示例二',status:'处方',time:'2026-12-09 14:20:00',issuedAt:'2026-12-09T14:20',department:'代配中药房',route:'煎服',frequency:'QD',herbalPacks:2,days:2,decoct:false,external:true,note:'',herbs:[{name:'茯苓',spec:'饮片',dose:15,unit:'g',price:0.12,note:'单味嘱托示例'},{name:'当归',spec:'饮片',dose:10,unit:'g',price:0.3,note:''},{name:'甘草',spec:'饮片',dose:6,unit:'g',price:0.09,note:''}]},
 {id:91003,term:'长期',category:'中草药',name:'长期草药整方示例',status:'有效',time:'2026-12-08 10:00:00',issuedAt:'2026-12-08T10:00',department:'代煎中药房',route:'外洗',frequency:'QD',herbalPacks:1,days:1,decoct:false,external:false,note:'',herbs:[{name:'蒲公英',spec:'饮片',dose:15,unit:'g',price:0.16,note:''}]}
].map(row=>({...row,quantity:row.herbalPacks,unit:'付',price:row.herbs.reduce((sum,item)=>sum+item.price*item.dose,0)}));
rows=[...rows.filter(row=>row.category!=='中草药'),...herbalDemoRows];
const seedRows=rows.map(r=>({...r,...([1,2].includes(r.id)?{groupId:'seed-drug-group'}:{})}));
const storageKey=()=> 'wdm-orders-'+patientId;
function persist(){try{localStorage.setItem(storageKey(),JSON.stringify(rows));return true;}catch{ctx.notify('保存失败，请重试');return false;}}
function visible(){return rows.filter(r=>r.term===term&&r.category===category&&(!onlyValid||r.status==='有效'));}
let herbStatus='全部', herbId='', herbEditingId='';
function renderHerbalOrders(){
 const all=rows.filter(row=>row.category==='中草药'&&row.term===term&&row.herbs&&!['已作废','已停止'].includes(row.status));
 const filtered=all.filter(row=>herbStatus==='全部'||(herbStatus==='已生成'?row.status==='处方':row.status==='有效'));
 const current=filtered.find(row=>String(row.id)===herbId);
 return `<section class="herbal-order-workspace"><div class="herbal-filter-panel" data-component="WmCard">${WmTabs({items:['全部','未生成','已生成'],value:herbStatus,action:'data-herb-status',label:'草药处方状态',className:'herbal-status-tabs wm-herbal-tabs',labels:Object.fromEntries(['全部','未生成','已生成'].map(status=>[status,status+' '+all.filter(row=>status==='全部'||(status==='已生成'?row.status==='处方':row.status==='有效')).length]))})}<div class="herbal-order-select-field" data-component="WmCell"><span class="herbal-order-select-label">草药医嘱</span>${WmPickerTrigger({label:current?current.time+' · '+current.department:'请选择',action:'data-herb-select',placeholder:!current})}</div></div>${current?`<article class="herbal-card"><div class="herbal-prescription-heading"><p>${escape([current.route,current.frequency,current.herbalPacks+'付',current.days+'天',current.decoct?'代煎':'',current.external?'外配':'',current.note].filter(Boolean).join(' · '))}</p><span class="herbal-prescription-status ${current.status==='处方'?'is-generated':'is-pending'}" data-component="WmTag">${current.status==='处方'?'已生成':'未生成'}</span></div>${current.herbs.map(item=>`<div class="herbal-list-row">${escape(item.name)} · ${escape(item.dose)}${escape(item.unit)} ${escape(item.note||'')}</div>`).join('')}<div class="herbal-order-actions">${current.status==='有效'?WmButton({label:'修改',action:`data-herb-edit="${current.id}"`})+(term==='长期'?WmButton({label:'停止',action:`data-herb-stop="${current.id}"`}):'')+WmButton({label:'作废',action:`data-herb-void="${current.id}"`})+WmButton({label:'生成处方',action:`data-herb-generate="${current.id}"`,variant:'primary'}):''}</div></article>`:WmEmpty({text:'请选择草药医嘱'})}<div class="order-actions herbal-bottom-actions">${WmButton({label:'新建',action:'data-order-new data-bottom-new',variant:'primary'})}</div></section>`;
}

function renderOrderCards(list){
 const single=r=>`<article class="order-card ${r.status==='处方'?'order-prescribed':''}" data-component="WmCell"><label class="orders-check" data-component="WmCheckbox">${WmCheckbox({attributes:`data-order-select="${r.id}"`,label:'选择医嘱 '+r.id,checked:selected.has(r.id),disabled:r.status!=='有效'})}</label><div class="order-content">${r.herbs?`<div class="herb-order-summary">${escape([r.route,r.frequency,r.herbalPacks+'付',r.days+'天',r.department,r.decoct?'代煎':'',r.external?'外配':''].filter(Boolean).join(' · '))}</div><div class="herb-order-items">${r.herbs.map(h=>`<p><strong>${escape(h.name)}</strong><span>${escape(h.spec||'饮片')} · ${escape(h.dose)}${escape(h.unit||'g')}</span>${h.note?`<small>${escape(h.note)}</small>`:''}</p>`).join('')}</div>${r.note?`<p>整方嘱托：${escape(r.note)}</p>`:''}`:`<p>${escape(r.text)}</p>`}<div class="order-meta"><time>${r.time}</time><span>${escape(r.department||'西药房')}</span><span>${escape(ctx.patient.doctor||'管理员')}</span></div></div><span class="status status-${r.status==='有效'?'green':['已作废','已停止'].includes(r.status)?'gray':'blue'}">${r.status}</span></article>`;
 return orderGroups(list).map(group=>{if(group.length===1)return single(group[0]);const first=group[0],enabled=group.filter(r=>r.status==='有效');return `<article class="order-card order-group-card ${group.every(r=>r.status==='处方')?'order-prescribed':''}" data-component="WmCard" aria-label="成组医嘱，${group.length}项"><label class="orders-check" data-component="WmCheckbox">${WmCheckbox({attributes:`data-order-select="${first.id}"`,label:'选择整组医嘱，'+group.length+'项',checked:enabled.length>0&&enabled.every(r=>selected.has(r.id)),disabled:!enabled.length})}</label><div class="order-group-bracket">${group.map(r=>`<div class="order-group-member"><p>${escape(r.text||describe(r))}</p><span class="status status-${r.status==='有效'?'green':['已作废','已停止'].includes(r.status)?'gray':'blue'}">${escape(r.status)}</span>${r.note?`<small>${escape(r.note)}</small>`:''}</div>`).join('')}</div><div class="order-meta order-group-meta"><time>${escape(first.time||'')}</time><span>${escape(first.department||'西药房')}</span><span>${escape(ctx.patient.doctor||'管理员')}</span></div></article>`;}).join('');
}
function WmTagLocal(text){return `<span class="order-group-tag" data-component="WmTag">${text}</span>`;}

export function renderOrders(context){ctx=context;const id=String(ctx.patient.id||ctx.patient.number);if(patientId!==id){patientId=id;selected.clear();try{rows=JSON.parse(localStorage.getItem(storageKey())||'null')||initialRows();}catch{rows=initialRows();}const existing=new Set(rows.map(row=>row.id));rows.push(...herbalDemoRows.filter(row=>!existing.has(row.id)).map(row=>({...row,herbs:row.herbs.map(item=>({...item}))})));}if(term==='长期'&&['检查','检验'].includes(category))category='药品';const medicalTech=term==='临时'&&['检查','检验'].includes(category);const list=visible(),enabled=list.filter(r=>r.status==='有效');return `<section class="orders-workspace" data-component="WmOrders"><div class="orders-term"><div class="orders-term-tabs" role="tablist" aria-label="医嘱期限">${['临时','长期'].map(t=>`<button role="tab" data-order-term="${t}"  aria-selected="${term===t}">${t}</button>`).join('')}</div><button type="button" class="order-filter" data-order-filter role="switch" aria-checked="${onlyValid}"><span>仅显示有效医嘱</span><span class="order-switch-track" aria-hidden="true"></span></button></div>${WmTabs({items:term==='临时'?['药品','治疗项','中草药','文字','检查','检验']:['药品','治疗项','中草药','文字'],value:category,action:'data-order-category',label:'医嘱分类',className:'orders-categories wm-order-category-tabs'})}${medicalTech?renderApplicationOrders(ctx,category,onlyValid):category==='中草药'?renderHerbalOrders():`<div class="orders-selection"><label class="orders-check" data-component="WmCheckbox"><input type="checkbox" data-order-all ${enabled.length&&enabled.every(r=>selected.has(r.id))?'checked':''} ${!enabled.length?'disabled':''}><span>全选</span></label><span>已选 ${list.filter(r=>selected.has(r.id)).length} 项</span></div><div class="orders-list">${list.length?renderOrderCards(list):`<div class="wm-empty" data-component="WmEmpty" role="status"><h3>${category==='中草药'?'中草药功能暂未开放':'暂无医嘱'}</h3></div>`}</div><div class="order-actions"><span>已选 ${selected.size} 项</span><button data-component="WmButton" data-button-purpose="secondary" data-order-edit ${orderGroups(list.filter(r=>selected.has(r.id)&&r.status==='有效')).length===1?'':'disabled'}>修改</button>${term==='长期'?`<button data-component="WmButton" data-button-purpose="secondary" data-order-stop ${selected.size?'':'disabled'}>停止</button>`:''}<button data-component="WmButton" data-button-purpose="danger" data-order-void ${selected.size?'':'disabled'}>作废</button><button data-order-rx ${selected.size?'':'disabled'}>生成处方</button>${WmButton({label:'新建',action:'data-order-new data-bottom-new',variant:'primary'})}</div>`}</section>`;}

const dictionary={药品:[
 {name:'阿莫西林胶囊',spec:'0.25g×30粒/盒',unit:'粒',dose:'0.5',doseUnit:'g',price:18.6,stock:126,manufacturer:'华北制药股份有限公司',route:'口服'},
 {name:'布洛芬缓释胶囊',spec:'0.3g×20粒/盒',unit:'粒',dose:'0.3',doseUnit:'g',price:26.8,stock:84,manufacturer:'中美天津史克制药有限公司',route:'口服'},
 {name:'二甲双胍片',spec:'0.5g×60片/瓶',unit:'片',dose:'0.5',doseUnit:'g',price:19.2,stock:203,manufacturer:'中美上海施贵宝制药有限公司',route:'口服'},
 {name:'氨氯地平片',spec:'5mg×28片/盒',unit:'片',dose:'5',doseUnit:'mg',price:32,stock:67,manufacturer:'辉瑞制药有限公司',route:'口服'},
 {name:'缬沙坦胶囊',spec:'80mg×28粒/盒',unit:'粒',dose:'80',doseUnit:'mg',price:41.5,stock:52,manufacturer:'北京诺华制药有限公司',route:'口服'},
 {name:'奥美拉唑肠溶胶囊',spec:'20mg×14粒/盒',unit:'粒',dose:'20',doseUnit:'mg',price:15.8,stock:95,manufacturer:'阿斯利康制药有限公司',route:'口服'},
 {name:'氯雷他定片',spec:'10mg×12片/盒',unit:'片',dose:'10',doseUnit:'mg',price:14.9,stock:118,manufacturer:'拜耳医药保健有限公司',route:'口服'},
 {name:'复方氨酚烷胺片',spec:'12片/盒',unit:'片',dose:'1',doseUnit:'片',price:12.6,stock:76,manufacturer:'吉林省吴太感康药业有限公司',route:'口服'},
 {name:'生理氯化钠溶液',spec:'0.9% 100ml/袋',unit:'袋',dose:'100',doseUnit:'ml',price:4.5,stock:42,manufacturer:'华润双鹤药业股份有限公司',route:'静脉滴注'},
 {name:'吸入用布地奈德混悬液',spec:'1mg/2ml×5支/盒',unit:'支',dose:'1',doseUnit:'mg',price:38,stock:31,manufacturer:'阿斯利康制药有限公司',route:'雾化吸入'},
 {name:'葡萄糖注射液',spec:'5% 250ml/袋',unit:'袋',dose:'250',doseUnit:'ml',price:6.2,stock:58,manufacturer:'中国大冢制药有限公司',route:'静脉滴注'},
 {name:'维生素C片',spec:'100mg×100片/瓶',unit:'片',dose:'100',doseUnit:'mg',price:8.8,stock:144,manufacturer:'东北制药集团沈阳第一制药有限公司',route:'口服'}
],中草药:[{name:'黄芪',spec:'饮片 · 1g/克',unit:'g',dose:15,price:0.18},{name:'党参',spec:'饮片 · 1g/克',unit:'g',dose:10,price:0.32},{name:'白术',spec:'饮片 · 1g/克',unit:'g',dose:10,price:0.25},{name:'茯苓',spec:'饮片 · 1g/克',unit:'g',dose:15,price:0.12},{name:'当归',spec:'饮片 · 1g/克',unit:'g',dose:10,price:0.3},{name:'甘草',spec:'饮片 · 1g/克',unit:'g',dose:6,price:0.09}],治疗项:[{name:'测血压',unit:'次',price:10},{name:'基础护理',unit:'次',price:20},{name:'换药',unit:'次',price:30},{name:'静脉采血',unit:'次',price:8},{name:'肌内注射',unit:'次',price:6},{name:'雾化吸入治疗',unit:'次',price:18},{name:'血糖测定',unit:'次',price:10},{name:'导尿护理',unit:'次',price:25},{name:'压疮护理',unit:'次',price:35},{name:'红外线治疗',unit:'次',price:15},{name:'康复训练',unit:'次',price:40},{name:'心电监测',unit:'小时',price:12},{name:'吸氧',unit:'小时',price:5}],文字:['每日记录体温及血压','监测血糖并记录','观察饮食及睡眠情况','记录每日出入量','低盐低脂饮食','糖尿病饮食指导','加强跌倒预防','协助翻身并观察皮肤','观察疼痛变化','保持导管通畅','指导呼吸功能训练','按时复诊及随访'].map(name=>({name,price:0}))};
function openHerbalEntry(initial=null){
 const editingId=initial?.id;
 openHerbalPrescribing({patient:ctx.patient,products:dictionary.中草药,history:rows.filter(row=>row.herbs&&row.category==='中草药'&&row.term===term),initial,term,notify:ctx.notify,onSwitch:next=>document.dispatchEvent(new CustomEvent('wm-open-order-category',{detail:{category:next}})),onSave:prescription=>{
  const previous=rows;
  const record={...prescription,id:editingId??Date.now(),term,category:'中草药',name:'中草药处方',status:'有效',bedNumber:activeBed(ctx.patient).number,time:prescription.issuedAt.replace('T',' ')+(prescription.issuedAt.length===16?':00':''),quantity:prescription.herbalPacks,unit:'付',price:prescription.herbs.reduce((sum,item)=>sum+Number(item.price||0)*item.dose,0)};
  rows=[record,...rows.filter(row=>row.id!==record.id)];if(!persist()){rows=previous;return false;}herbId=String(record.id);category='中草药';ctx.rerender();ctx.notify('中草药医嘱已录入');return true;
 }});
}
function newOrder(initial=[]){
 if((initial[0]?.category||category)==='中草药'){openHerbalEntry();return;}
 let herbHeader={route:'',frequency:'',herbalPacks:1,days:1,department:'中药房',note:'',decoct:false,external:false};
 let draft=initial.map(item=>({...item})),editing=-1,currentCategory=initial[0]?.category||category,chosen=null,drugPopup=null,pharmacy='西药房';
 const groupSelection=new Set();
 const d=document.createElement('dialog');d.className='order-create';d.dataset.component='WmPopup';d.setAttribute('aria-label','新建医嘱');
 const draw=()=>{
 d.dataset.createCategory=currentCategory;
 d.innerHTML=`${WmNavBar({title:'新建'+term+'医嘱',backAttribute:'data-create-close',backLabel:'返回'})}<div class="order-create-body">${WmTabBar({items:term==='临时'?['药品','治疗项','中草药','文字','检查','检验']:['药品','治疗项','中草药','文字'],value:currentCategory,action:'data-create-kind',label:'医嘱分类',className:'order-kind-tabs wm-sketch-tabs',disabledItems:[]})}${currentCategory==='药品'?`<button type="button" class="order-pharmacy-trigger" data-component="WmCell" data-pharmacy aria-haspopup="dialog" aria-label="选择药房：${escape(pharmacy)}"><span class="order-pharmacy-label">药房</span><span class="order-pharmacy-value">${escape(pharmacy)}</span><svg class="order-pharmacy-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`:''}${currentCategory==='文字'?'<button type="button" class="order-text-add" data-add-text>＋ 添加文字医嘱</button>':''}<div class="order-search-toolbar"><div class="order-reference-actions">${WmButton({label:'引用历史',action:'data-order-reference="history" '+(editing>=0?'disabled':''),variant:'outline'})}${WmButton({label:'引用模板',action:'data-order-reference="template" '+(editing>=0?'disabled':''),variant:'outline'})}</div>${WmSearchField({attributes:'id="order-search"',placeholder:currentCategory==='药品'?'请搜索药品名称':'搜索项目名称',label:'搜索医嘱项目'})}</div><div class="order-search-results"></div><form class="order-item-config" data-component="WmForm" hidden><label data-component="WmDatetimePicker">开具时间<input type="datetime-local" class="wm-mobile-input" name="issuedAt" required value="${new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T')}"></label><label>项目名称<input class="wm-mobile-input" name="name" required maxlength="100" placeholder="请选择项目或输入文字医嘱" ${currentCategory==='文字'?'':'readonly'}></label>${currentCategory==='文字'?'':`<label>规格<input class="wm-mobile-input" name="spec" readonly></label><label>每次剂量<input class="wm-mobile-input" name="dose" type="number" min="0.01" step="0.01" value="1" required></label><label>单位<input class="wm-mobile-input" name="unit" required></label>${['药品','中草药'].includes(currentCategory)?`<label>用法<select name="route"><option>口服</option><option>外用</option><option>静滴</option></select></label><label>频次<select name="frequency" required><option value="">请选择频次</option><option>QD</option><option>BID</option><option>TID</option><option>PRN</option></select></label><label>天数<input class="wm-mobile-input" type="number" name="days" min="1" max="365" value="1" required></label>`:''}<label>总量<input class="wm-mobile-input" name="quantity" type="number" min="1" max="9999" value="1" required></label><label>${currentCategory==='治疗项'?'执行科室':'药房'}<select name="department"><option>${currentCategory==='治疗项'?'护理科':'西药房'}</option><option>全科医学科</option></select></label>`}<label>嘱托<input class="wm-mobile-input" name="note" maxlength="200" placeholder="选填"></label><button class="primary-button" type="submit">${editing<0?'加入待开立':'保存修改'}</button></form><section class="order-drafts" hidden><h3>待开立医嘱（${draft.length}）</h3>${draft.map((r,i)=>`<article><button data-component="WmButton" data-button-purpose="secondary" data-draft-edit="${i}"><strong>${escape(r.name)}</strong><small>${escape(describe(r))}</small></button><button data-component="WmButton" data-button-purpose="danger" data-draft-remove="${i}" aria-label="移除${escape(r.name)}">移除</button></article>`).join('')||'<p class="wm-empty" data-component="WmEmpty" role="status">暂无待开立医嘱</p>'}</section></div><footer><button type="button" class="order-cart-trigger" data-open-cart data-component="WmButton" aria-haspopup="dialog" aria-expanded="false" aria-label="查看待开立项目，${draft.length}项"><span class="order-basket-icon" aria-hidden="true">${ctx.icon('report')}${draft.length?`<b class="order-basket-badge">${draft.length}</b>`:''}</span></button><button data-component="WmButton" data-button-purpose="primary" class="primary-button" data-create-save ${draft.length?'':'disabled'}>录入医嘱</button></footer>`;
 if(currentCategory==='中草药'){
 const area=document.createElement('section');area.className='herb-header';area.dataset.component='WmForm';
 const pickerFields=[['department','药房',false],['route','用法',true],['frequency','频次',true]];
 area.innerHTML=`<h3>整方属性</h3>${pickerFields.map(([key,label,required])=>`<div class="herb-cell" data-component="WmCell"><span class="herb-field-label">${required?'<span class="wm-required" aria-hidden="true">*</span>':''}${label}</span><button type="button" class="herb-picker-trigger ${herbHeader[key]?'':'is-placeholder'}" data-herb-picker="${key}" data-component="WmPicker" aria-label="${label}${required?'，必填':''}：${escape(herbHeader[key]||'请选择')}" aria-haspopup="dialog"><span data-picker-label>${escape(herbHeader[key]||'请选择')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button></div>`).join('')}${[['herbalPacks','付数',99,'付'],['days','天数',365,'天']].map(([key,label,max,unit])=>`<div class="herb-cell" data-component="WmCell"><label for="herb-${key}">${label}</label><div class="herb-stepper" data-component="WmStepper"><button type="button" data-herb-step="${key}" data-delta="-1" aria-label="减少${label}" ${herbHeader[key]<=1?'disabled':''}>−</button><input id="herb-${key}" aria-label="${label}" inputmode="numeric" type="number" min="1" max="${max}" step="1" data-herb="${key}" value="${herbHeader[key]}"><button type="button" data-herb-step="${key}" data-delta="1" aria-label="增加${label}" ${herbHeader[key]>=max?'disabled':''}>＋</button><small>${unit}</small></div></div>`).join('')}<div class="herb-cell" data-component="WmCell"><span id="herb-services-label">代煎 / 外配</span><div class="herb-checkbox-group" role="group" aria-labelledby="herb-services-label">${[['decoct','代煎'],['external','外配']].map(([key,label])=>`<label class="herb-checkbox" data-component="WmCheckbox"><input type="checkbox" data-herb="${key}" ${herbHeader[key]?'checked':''}><span class="herb-checkbox-icon" aria-hidden="true"></span><span>${label}</span></label>`).join('')}</div></div><div class="herb-cell herb-note" data-component="WmInput"><label for="herb-note">整方嘱托</label><textarea id="herb-note" data-herb="note" maxlength="200" rows="2" placeholder="请输入整方嘱托（选填）">${escape(herbHeader.note)}</textarea><small><span data-note-count>${herbHeader.note.length}</span>/200</small></div>`;
 const updateNumber=input=>{const key=input.dataset.herb;herbHeader[key]=Number(input.value);area.querySelector(`[data-herb-step="${key}"][data-delta="-1"]`).disabled=Number(input.value)<=1;area.querySelector(`[data-herb-step="${key}"][data-delta="1"]`).disabled=Number(input.value)>=Number(input.max);};
 area.oninput=e=>{const key=e.target.dataset.herb;if(key==='note'){herbHeader.note=e.target.value;area.querySelector('[data-note-count]').textContent=e.target.value.length;}if(e.target.type==='number')updateNumber(e.target);};
 area.onchange=e=>{const key=e.target.dataset.herb;if(!key)return;if(e.target.type==='checkbox')herbHeader[key]=e.target.checked;else if(e.target.type==='number'){e.target.value=String(Math.max(1,Math.min(Number(e.target.max),Math.round(Number(e.target.value)||1))));updateNumber(e.target);}};
 area.onclick=e=>{const step=e.target.closest('[data-herb-step]');if(step){const input=area.querySelector(`[data-herb="${step.dataset.herbStep}"]`);input.value=String(Math.max(1,Math.min(Number(input.max),(Number(input.value)||1)+Number(step.dataset.delta))));updateNumber(input);return;}const trigger=e.target.closest('[data-herb-picker]'),key=trigger?.dataset.herbPicker;if(!key)return;e.stopPropagation();const labels={department:'药房',route:'用法',frequency:'频次'},options={department:['中药房','代配中药房','中药房（代煎）'],route:['口服','舌下用药','研粉','外用','煎服'],frequency:['QD','BID','TID','PRN','QID','QN','Q8H','Q12H','TIW','ST']},picker=document.createElement('dialog');picker.className='order-cart-sheet wm-order-picker';picker.dataset.component='WmPicker';picker.setAttribute('aria-label','选择'+labels[key]);picker.innerHTML=`<header><button type="button" data-cancel>取消</button><h2>选择${labels[key]}</h2><button type="button" data-confirm>确定</button></header><div class="wm-order-options" role="listbox" aria-label="${labels[key]}">${options[key].map(x=>`<button type="button" role="option" class="order-picker-option" data-value="${x}" aria-selected="${herbHeader[key]===x}">${x}</button>`).join('')}</div>`;let value=herbHeader[key];picker.onclick=ev=>{ev.stopPropagation();const b=ev.target.closest('button');if(!b)return;if(b.dataset.value){value=b.dataset.value;picker.querySelectorAll('[data-value]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));}if(b.hasAttribute('data-confirm')){if(!value){ctx.notify('请选择'+labels[key]);return;}herbHeader[key]=value;trigger.querySelector('[data-picker-label]').textContent=value;trigger.classList.remove('is-placeholder');trigger.setAttribute('aria-label',labels[key]+'：'+value);picker.close();}if(b.hasAttribute('data-cancel'))picker.close();};picker.onclose=()=>picker.remove();d.append(picker);picker.showModal();};
 d.querySelector('.order-search-toolbar').before(area);
 }
 d.querySelectorAll('form>label').forEach(label=>label.dataset.component='WmCell');d.querySelectorAll('form input').forEach(input=>input.dataset.component='WmInput');d.querySelectorAll('form select').forEach(select=>select.dataset.component='WmPicker');
 d.querySelectorAll('form select').forEach(select=>{
  select.hidden=true;select.required=false;const trigger=document.createElement('button');trigger.type='button';trigger.className='order-picker-trigger';trigger.dataset.component='WmPicker';trigger.textContent=select.options[select.selectedIndex]?.text||'请选择';select.after(trigger);
  trigger.onclick=event=>{event.stopPropagation();const popup=document.createElement('dialog');popup.className='order-cart-sheet';popup.dataset.component='WmPicker';popup.setAttribute('aria-label','选择'+select.parentElement.firstChild.textContent);popup.innerHTML='<header><h2>请选择</h2><button type="button" data-picker-close>取消</button></header>'+[...select.options].filter(o=>o.value).map(o=>'<button type="button" class="order-picker-option" data-picker-value="'+escape(o.value)+'">'+escape(o.text)+'</button>').join('');popup.onclick=e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-picker-close'))popup.close();if(b.dataset.pickerValue){select.value=b.dataset.pickerValue;trigger.textContent=b.textContent;popup.close();}};popup.onclose=()=>popup.remove();d.append(popup);popup.showModal();};
 });

 if(currentCategory==='文字'){
 const form=d.querySelector('.order-item-config');form.hidden=false;form.classList.add('order-text-inline-form');
 d.querySelector('[data-add-text]')?.remove();d.querySelector('.order-search-toolbar').classList.add('order-text-reference-toolbar');d.querySelector('.order-search-toolbar .wm-standard-search').hidden=true;d.querySelector('.order-search-results').hidden=true;const textActions=document.createElement('div');textActions.className='order-text-form-actions';const submit=form.querySelector('[type="submit"]');submit.before(textActions);textActions.append(d.querySelector('.order-text-reference-toolbar'),submit);
 const name=form.querySelector('[name="name"]');name.placeholder='请输入文字医嘱内容';name.maxLength=200;name.setAttribute('aria-label','文字医嘱内容');
 const contentLabel=name.parentElement;contentLabel.classList.add('order-text-entry');contentLabel.dataset.component='WmInput';const textarea=document.createElement('textarea');textarea.name='name';textarea.className='wm-mobile-input';textarea.required=true;textarea.maxLength=200;textarea.rows=3;textarea.placeholder='请输入医嘱内容';textarea.setAttribute('aria-label','医嘱内容，必填');textarea.value=name.value;contentLabel.replaceChildren();contentLabel.insertAdjacentHTML('beforeend','<span class="order-text-entry-label"><i aria-hidden="true">*</i>医嘱内容</span>');contentLabel.append(textarea);const counter=document.createElement('small');counter.className='order-text-counter';counter.textContent=textarea.value.length+'/200';contentLabel.append(counter);textarea.oninput=()=>counter.textContent=textarea.value.length+'/200';form.querySelector('[name="note"]').closest('label').remove();
 const timestamp=form.querySelector('[name="issuedAt"]');timestamp.type='hidden';const dateRow=timestamp.parentElement;dateRow.classList.add('order-text-date-row');for(const node of [...dateRow.childNodes]){if(node.nodeType===3&&node.textContent.trim()){const label=document.createElement('span');label.className='order-text-date-label';label.textContent=node.textContent.trim();node.replaceWith(label);}}const dateButton=document.createElement('button');dateButton.type='button';dateButton.className='order-text-date wm-date-trigger';dateButton.dataset.component='WmDatetimePicker';dateButton.setAttribute('aria-haspopup','dialog');dateButton.setAttribute('aria-label','选择开具时间');const renderDate=()=>{dateButton.innerHTML='<span data-date-display>'+escape(timestamp.value.replace('T',' '))+'</span><svg class="wm-date-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>';};renderDate();timestamp.after(dateButton);dateButton.onclick=()=>openDatetimePicker(timestamp,{title:'选择执行时间'});timestamp.onchange=renderDate;
 if(editing>=0){textarea.value=draft[editing].name;counter.textContent=textarea.value.length+'/200';timestamp.value=draft[editing].issuedAt||timestamp.value;renderDate();}
 form.querySelector('[type="submit"]').textContent=editing>=0?'更新待开立':'＋ 添加到待开立';
 }
 const results=q=>{d.querySelector('.order-search-results').innerHTML=dictionary[currentCategory].filter(r=>!q||r.name.includes(q)).map((r)=>`<button type="button" data-pick-name="${escape(r.name)}"><strong>${escape(r.name)}</strong><span class="order-result-spec">${escape(r.spec||r.unit||'')}</span>${currentCategory==='药品'?`<span class="order-result-meta"><b>¥${Number(r.price).toFixed(2)}</b><span>库存 ${r.stock}</span><span>${escape(r.manufacturer)}</span></span>`:(currentCategory==='文字'?'':`<span class="order-result-meta">参考价 ¥${Number(r.price||0).toFixed(2)}</span>`)}</button>`).join('')||'<p class="wm-empty" data-component="WmEmpty" role="status">暂无匹配项目</p>';};results('');d.querySelector('#order-search').oninput=e=>results(e.target.value.trim());
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(!data.name.trim())return;if(['药品','中草药'].includes(currentCategory)&&!data.frequency){ctx.notify('请选择频次');return;}if(currentCategory!=='文字'&&!chosen){ctx.notify('请先选择项目');return;}const row={...data,category:currentCategory,price:chosen?.price||0};if(editing<0)draft.push(row);else draft[editing]=row;editing=-1;chosen=null;draw();ctx.notify('已加入待开立');};
 };
 const openDrugConfig=(product,row=null)=>{
  const value=row||{name:product.name,spec:product.spec,dose:product.dose||'1',unit:product.doseUnit||product.unit,frequency:'',route:product.route||'口服',days:1,quantity:0,department:currentCategory==='中草药'?'中药房':currentCategory==='药品'?pharmacy:currentCategory==='治疗项'?'护理科':'',note:'',issuedAt:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T')};
  const itemCategory=currentCategory;
  drugPopup?.remove();drugPopup=document.createElement('dialog');drugPopup.className='order-drug-config-sheet';drugPopup.dataset.component='WmPopup';drugPopup.setAttribute('aria-label','药品属性');
  const frequencies=['BID','QD','Q8H','临时','QID','QN','TID','输液后','TIW','BIW','Q8H2','Q3H','ST','QW','QOD','QH','放疗后','qd放疗后','Q5D','Q4H','Q30M','Q2H','PRN','Q12H','Q6H'];
  const routes=['口服','静脉滴注','静脉推注','肌内注射','皮下注射','雾化吸入','外用'];
  const stepper=(label,name,val,min,max,step='1',unit='')=>`<div class="order-drug-field"><label>${label}</label><div class="order-drug-stepper" data-component="WmStepper"><button type="button" data-drug-step="${name}" data-delta="-1" aria-label="减少${label}">−</button><input class="wm-mobile-input" type="number" name="${name}" value="${escape(val)}" min="${min}" max="${max}" step="${step}" inputmode="${step==='1'?'numeric':'decimal'}" aria-label="${label}"><button type="button" data-drug-step="${name}" data-delta="1" aria-label="增加${label}">＋</button>${unit?`<small>${escape(unit)}</small>`:''}</div></div>`;
  const pickerField=(label,name,selected)=>`<div class="order-drug-field"><label><em>*</em> ${label}</label><button type="button" data-drug-picker="${name}" class="order-drug-select ${selected?'':'is-placeholder'}">${escape(selected||'请选择')}<span>›</span></button><input type="hidden" name="${name}" value="${escape(selected||'')}"></div>`;
  drugPopup.innerHTML=`<div class="order-drug-sheet-head"><header><span></span><h2>药品属性</h2><button type="button" data-drug-cancel aria-label="关闭药品属性">×</button></header></div><form class="order-drug-sheet-content"><section class="order-drug-summary"><div class="order-drug-title"><strong>${escape(value.name)}</strong><span>${escape(value.spec||product.spec||'—')}</span></div><div class="order-result-meta"><b>¥${Number(product.price||0).toFixed(2)}</b><span>库存 ${product.stock??'—'}</span><span>${escape(product.manufacturer||value.manufacturer||'—')}</span></div></section><div class="order-drug-attributes"><div class="order-drug-field"><label>时间</label><button type="button" class="order-drug-select" data-drug-date><span data-date-label>${escape(value.issuedAt.replace('T',' '))}</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/></svg></button><input type="hidden" name="issuedAt" value="${escape(value.issuedAt)}"></div>${stepper('剂量','dose',value.dose??0,0,9999,'0.01',value.unit)}${pickerField('单位','unit',value.unit)}${pickerField('用法','route',value.route)}${pickerField('频次','frequency',value.frequency)}${stepper('天数','days',value.days??1,1,365,'1','天')}${stepper('总量','quantity',value.quantity??0,0,9999,'1',product.unit||value.unit)}<div class="order-drug-field"><label for="order-drug-note">嘱托</label><textarea id="order-drug-note" class="wm-mobile-input" name="note" maxlength="200" placeholder="请输入">${escape(value.note||'')}</textarea></div><input type="hidden" name="name" value="${escape(value.name)}"><input type="hidden" name="spec" value="${escape(value.spec||product.spec||'')}"><input type="hidden" name="department" value="${escape(value.department||'西药房')}"></div></form><footer><button data-component="WmButton" data-button-purpose="primary" type="button" class="primary-button" data-drug-submit>${row?'保存修改':'加入待开立'}</button></footer>`;
  if(itemCategory!=='药品'&&itemCategory!=='中草药'){
   drugPopup.querySelector('h2').textContent=itemCategory==='文字'?'文字医嘱':'治疗项属性';
   const summary=drugPopup.querySelector('.order-drug-summary');summary.innerHTML=itemCategory==='文字'?'<strong>文字医嘱</strong>':`<strong>${escape(value.name)}</strong><small>${escape(product.spec||product.unit||'次')} · 单价 ¥${Number(product.price||0).toFixed(2)}</small>`;
   if(itemCategory==='文字'){
    drugPopup.querySelectorAll('.order-drug-field').forEach(el=>{if(!el.querySelector('[data-drug-date]'))el.remove();});
    const input=drugPopup.querySelector('[name="name"]');input.type='text';input.className='wm-mobile-input';input.required=true;input.maxLength=200;input.placeholder='请输入文字医嘱内容';input.value=value.name||'';const label=document.createElement('label');label.className='order-drug-field order-text-content';label.innerHTML='<span>医嘱内容 <em>*</em></span>';input.before(label);label.append(input);
   }else{
    ['unit','route','frequency','days','quantity'].forEach(name=>{const input=drugPopup.querySelector(`[name="${name}"]`);if(input)input.closest('.order-drug-field').remove();});
    drugPopup.querySelector('[name="dose"]').min=1;drugPopup.querySelector('[name="dose"]').step=1;
    const note=drugPopup.querySelector('textarea').closest('.order-drug-field');note.insertAdjacentHTML('beforebegin',`<div class="order-drug-field"><label>单位</label><span>${escape(product.unit||'次')}</span><input type="hidden" name="unit" value="${escape(product.unit||'次')}"></div>${pickerField('执行科室','department',value.department||'护理科')}`);
    drugPopup.querySelectorAll('input[name="department"]')[1]?.remove();
   }
  }
  if(itemCategory==='中草药'){
   drugPopup.querySelector('h2').textContent='药材属性';
   ['route','frequency','days','quantity','issuedAt'].forEach(name=>{const input=drugPopup.querySelector(`[name="${name}"]`);input?.closest('.order-drug-field')?.remove();});
   drugPopup.querySelector('label[for="order-drug-note"]').textContent='单味嘱托';
   drugPopup.querySelector('[data-drug-submit]').textContent=row?'更新药材':'添加到处方';
  }
  drugPopup.onclick=event=>{const button=event.target.closest('button');if(!button)return;event.stopPropagation();
   if(button.hasAttribute('data-drug-cancel')){drugPopup.close();return;}
   if(button.dataset.drugStep){const input=drugPopup.querySelector(`[name="${button.dataset.drugStep}"]`),step=Number(input.step)||1,next=Math.max(Number(input.min),Math.min(Number(input.max),Number(input.value||0)+Number(button.dataset.delta)*step));input.value=Number(next.toFixed(step<1?2:0));return;}
   if(button.dataset.chip){drugPopup.querySelector(`[name="${button.dataset.chip}"]`).value=button.dataset.value;drugPopup.querySelectorAll(`[data-chip="${button.dataset.chip}"]`).forEach(x=>x.setAttribute('aria-pressed',String(x===button)));return;}
   if(button.hasAttribute('data-drug-date')){
    const input=drugPopup.querySelector('[name="issuedAt"]');
    input.addEventListener('change',()=>{button.querySelector('[data-date-label]').textContent=input.value.replace('T',' ');},{once:true});
    openDatetimePicker(input,{title:'选择开具时间'});
    return;
   }
   if(button.dataset.drugPicker||button.hasAttribute('data-drug-date')){
    const field=button.dataset.drugPicker,isDate=button.hasAttribute('data-drug-date'),units=[product.unit,product.doseUnit,'片','粒','mg','g','ml','袋'].filter((x,i,a)=>x&&a.indexOf(x)===i),options=field==='department'?['护理科','全科医学科','康复科']:field==='unit'?units:field==='route'?routes:frequencies,title=isDate?'选择时间':'选择'+({unit:'单位',route:'用法',frequency:'频次',department:'执行科室'}[field]),picker=document.createElement('dialog');
    picker.className='order-cart-sheet order-unit-picker wm-order-picker';picker.dataset.component=isDate?'WmDatetimePicker':'WmPicker';picker.setAttribute('aria-label',title);
    let pending=isDate?drugPopup.querySelector('[name="issuedAt"]').value:drugPopup.querySelector(`[name="${field}"]`).value;
    const parts=pending.split(/[-T:]/).map(Number),year=parts[0]||new Date().getFullYear();
    const column=(name,values,selected,suffix='')=>`<div class="wm-order-wheel" role="listbox" aria-label="${name}">${values.map(v=>`<button type="button" role="option" aria-selected="${v===selected}" data-wheel="${name}" data-number="${v}">${String(v).padStart(name==='年'?4:2,'0')}${suffix}</button>`).join('')}</div>`;
    picker.innerHTML=`<header><button type="button" data-close>取消</button><h2>${title}</h2><button type="button" data-confirm>确定</button></header>`+(isDate?`<div class="wm-order-wheels">${column('年',Array.from({length:11},(_,i)=>year-5+i),year,'年')}${column('月',Array.from({length:12},(_,i)=>i+1),parts[1],'月')}${column('日',Array.from({length:new Date(year,parts[1],0).getDate()},(_,i)=>i+1),parts[2],'日')}${column('时',Array.from({length:24},(_,i)=>i),parts[3],'时')}${column('分',Array.from({length:60},(_,i)=>i),parts[4],'分')}</div>`:`<div class="wm-order-options" role="listbox" aria-label="${title}">${options.map(x=>`<button class="order-picker-option" type="button" role="option" aria-selected="${x===pending}" data-option="${escape(x)}">${escape(x)}</button>`).join('')}</div>`);
    picker.onclick=e=>{e.stopPropagation();const hit=e.target.closest('button');if(!hit)return;
     if(hit.dataset.option){pending=hit.dataset.option;picker.querySelectorAll('[data-option]').forEach(x=>x.setAttribute('aria-selected',String(x===hit)));}
     if(hit.dataset.wheel){const parent=hit.parentElement;parent.querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',String(x===hit)));if(['年','月'].includes(hit.dataset.wheel)){const y=Number(picker.querySelector('[data-wheel="年"][aria-selected="true"]').dataset.number),m=Number(picker.querySelector('[data-wheel="月"][aria-selected="true"]').dataset.number),day=Number(picker.querySelector('[data-wheel="日"][aria-selected="true"]').dataset.number),days=new Date(y,m,0).getDate();picker.querySelector('[aria-label="日"]').outerHTML=column('日',Array.from({length:days},(_,i)=>i+1),Math.min(day,days),'日');}}
     if(hit.hasAttribute('data-confirm')){if(isDate){const numbers=['年','月','日','时','分'].map(n=>picker.querySelector(`[data-wheel="${n}"][aria-selected="true"]`).dataset.number.padStart(n==='年'?4:2,'0'));pending=numbers.slice(0,3).join('-')+'T'+numbers.slice(3).join(':');drugPopup.querySelector('[name="issuedAt"]').value=pending;button.querySelector('[data-date-label]').textContent=pending.replace('T',' ');}else{if(!pending){ctx.notify('请选择一项');return;}drugPopup.querySelector(`[name="${field}"]`).value=pending;button.innerHTML=escape(pending)+'<span>›</span>';button.classList.remove('is-placeholder');if(field==='unit')drugPopup.querySelector('.order-drug-stepper small').textContent=pending;}picker.close();}
     if(hit.hasAttribute('data-close'))picker.close();
    };picker.onclose=()=>picker.remove();d.append(picker);picker.showModal();picker.querySelectorAll('[aria-selected="true"]').forEach(x=>x.scrollIntoView({block:'center'}));return;
   }
   if(button.hasAttribute('data-drug-submit')){const panel=drugPopup.querySelector('form');if(!panel.reportValidity())return;const form=new FormData(panel),data=Object.fromEntries(form);if((itemCategory==='药品'&&(!data.unit||!data.route||!data.frequency))||(itemCategory==='中草药'&&!data.unit)){ctx.notify('请选择单位、用法和频次');return;}if(itemCategory!=='文字'&&(Number(data.dose)<=0||(itemCategory==='药品'&&(Number(data.days)<1||Number(data.quantity)<1)))){ctx.notify('请检查剂量、疗程和总量');return;}if(!data.name?.trim()){ctx.notify('请输入医嘱内容');return;}const item={...data,groupId:row?.groupId,quantity:itemCategory==='治疗项'?data.dose:data.quantity,category:itemCategory,quantityUnit:product.unit||value.unit,price:product.price,manufacturer:product.manufacturer,stock:product.stock};if(row?.groupId&&draft.some(r=>r.groupId===row.groupId&&r!==row&&r.frequency!==item.frequency)){ctx.notify('成组药品频次必须一致！请先取消成组再修改');return;}if(editing<0)draft.push(item);else draft[editing]=item;editing=-1;chosen=null;drugPopup.close();draw();ctx.notify(row?'已保存修改':'已加入待开立');}
  };
  drugPopup.onclose=()=>{drugPopup.remove();if(drugPopup?.isConnected===false)drugPopup=null;};d.append(drugPopup);drugPopup.showModal();
 };
 d.onclick=async e=>{
 const b=e.target.closest('button');if(!b||b.closest('.order-cart-sheet,.order-reference-popup,.order-drug-config-sheet'))return;
 if(b.hasAttribute('data-create-close')){if(draft.length&&!await WmConfirm({title:'退出开具',message:'待开立医嘱尚未录入，确认退出？',confirmText:'退出'}))return;d.close();}
 if(b.hasAttribute('data-add-text')){editing=-1;openDrugConfig({name:'',price:0});}
 if(b.hasAttribute('data-pharmacy')){const popup=document.createElement('dialog');popup.className='order-cart-sheet wm-order-picker';popup.dataset.component='WmPicker';let pending=pharmacy;popup.innerHTML='<header><button data-cancel>取消</button><h2>选择药房</h2><button data-confirm>确定</button></header><div class="wm-order-options">'+['西药房','延伸药房','恒苑药房','住院药房','门诊药房'].map(x=>`<button class="order-picker-option" data-pharmacy-value="${x}" aria-selected="${x===pending}">${x}</button>`).join('')+'</div>';popup.onclick=event=>{event.stopPropagation();const hit=event.target.closest('button');if(!hit)return;if(hit.dataset.pharmacyValue){pending=hit.dataset.pharmacyValue;popup.querySelectorAll('[data-pharmacy-value]').forEach(x=>x.setAttribute('aria-selected',String(x===hit)));}if(hit.hasAttribute('data-confirm')){pharmacy=pending;popup.close();draw();}if(hit.hasAttribute('data-cancel'))popup.close();};popup.onclose=()=>popup.remove();d.append(popup);popup.showModal();}
 if(b.dataset.createKind){const next=b.dataset.createKind;if(['检查','检验','中草药'].includes(next)){if(draft.length&&!await WmConfirm({title:'切换医嘱分类',message:'待开立项目尚未录入，切换后将清空，确认切换？',confirmText:'切换'}))return;d.close();document.dispatchEvent(new CustomEvent('wm-open-order-category',{detail:{category:next}}));return;}currentCategory=next;editing=-1;chosen=null;draw();}
 if(b.dataset.orderReference){
 const history=b.dataset.orderReference==='history';
 const picker=document.createElement('dialog');picker.className='order-reference-popup';picker.dataset.component='WmPopup';picker.setAttribute('aria-label',history?'引用医嘱历史':'引用医嘱模板');
 let scope='个人', query='', templateIndex=0;
 const beds=bedRecords(ctx.patient);
 let bed=activeBed(ctx.patient);
 const staged=new Map();const referenceGroupPrefix="cite-"+Date.now()+":";
 const demoHistory=beds.flatMap((record,bedIndex)=>Array.from({length:3},(_,index)=>{
 const sample=dictionary[currentCategory]?.[(index+bedIndex)%Math.max(1,dictionary[currentCategory]?.length||1)]||{};
 const names=['每日记录血压与体温（模拟）','健康教育与随访记录（模拟）','生活方式指导（模拟）'];
 return {...sample,id:'demo-history:'+record.number+':'+currentCategory+':'+term+':'+index,category:currentCategory,term,bedNumber:record.number,name:currentCategory==='文字'?names[index]:(sample.name||'历史医嘱示例'),department:currentCategory==='治疗项'?'护理科':currentCategory==='文字'?'全科医学科':pharmacy,dose:sample.dose||1,unit:sample.doseUnit||sample.unit||'次',route:currentCategory==='药品'?'口服':'',frequency:currentCategory==='药品'?'BID':'',days:index+1,quantity:index+1,note:'',time:record.date+' 09:'+String(index*10).padStart(2,'0')+':00',demo:true};
 }));
 const historical=[...rows.filter(row=>row.category===currentCategory&&row.term===term&&row.name),...demoHistory];
 const products=dictionary[currentCategory];
 const templateNames=scopeName=>scopeName==='个人' ? ['常用医嘱','个人备用','近期常用'] : ['科室常用','科室备用'];
 const bedLabel=item=>item.date+' ~';
 const items=()=>history
  ? historical.filter(row=>(row.bedNumber || beds[0].number)===bed.number)
  : products.filter((_,i)=>i%templateNames(scope).length===templateIndex);
 const keyFor=(row,index)=>history ? 'history:'+row.id : 'template:'+scope+':'+templateIndex+':'+index;
 const title=history?'引用历史':'引用模板';
 picker.classList.toggle('order-template-popup', !history);
 picker.innerHTML=WmNavBar({title,backAttribute:'data-reference-back'})+
  `<div class="order-reference-content">
   ${history?'':`<div class="order-reference-toolbar">${WmSearchField({attributes:'id="order-reference-search"',placeholder:'请输入模板名称',label:'搜索模板名称'})}${WmTabs({items:['个人','科室'],value:scope,action:'data-reference-scope',label:'模板范围',className:'order-kind-tabs'})}</div>`}
   <div class="order-reference-list"></div>
  </div>${WmSticky({content:`<button type="button" class="order-reference-count" data-reference-staged aria-label="查看待录入列表">已引用 <b data-reference-count>0</b> 项</button>${WmButton({label:'录入',action:'data-reference-done disabled',variant:'primary'})}`})}`;
 if(history)picker.querySelector('.order-reference-content').insertAdjacentHTML('beforebegin',historyBedFilter(bed));
 const renderResults=()=>{
  const names=templateNames(scope);
  const visible=names.map((name,index)=>({name,index})).filter(({name})=>name.includes(query));
  if(!history && !visible.some(item=>item.index===templateIndex))templateIndex=visible[0]?.index ?? -1;
  const records=items();
  const keys=records.map(keyFor);
  const cards=orderGroups(records).map(group=>{
   const row=group[0],index=records.indexOf(row),cited=group.every(item=>staged.has(keyFor(item,records.indexOf(item))));
   const content=group.map(item=>`<div class="order-reference-medication"><div class="order-reference-title"><strong class="order-reference-name">${escape(item.name||'医嘱')}</strong><span class="order-reference-spec">${escape(item.spec||'')}</span></div><p class="order-reference-summary">${escape(referenceInstructions(item))} <span class="order-reference-pharmacy">${escape(item.department||pharmacy)}</span></p></div>`).join('');
   return WmCell({className:'order-cite-card',content:group.length>1?`<div class="order-reference-group order-group-bracket">${content}</div>`:content,footer:`<div>${WmButton({label:cited?'已引用':group.length>1&&!(history&&currentCategory==='药品')?'引用整组':'引用',action:`data-cite-index="${index}" ${cited?'disabled':''}`})}</div>`});
  }).join('');
  const content=cards || WmEmpty({text:history?'暂无可引用记录':'当前模板暂无医嘱'});
  picker.querySelector('.order-reference-list').innerHTML=history ? content : `
   ${WmCategoryNav({items:visible.map(item=>item.name),value:names[templateIndex],attribute:'data-template-name',label:'模板分类'})}
   <section class="order-template-detail" aria-label="模板医嘱">
    <div class="order-template-heading"><h3>模板医嘱</h3>${WmButton({label:'引用全部',action:'data-cite-all '+(keys.some(key=>!staged.has(key))?'':'disabled'),variant:'outline'})}</div>
    ${visible.length ? content : WmEmpty({text:'暂无匹配模板'})}
   </section>`;
  picker.querySelector('[data-reference-count]').textContent=staged.size;
  picker.querySelector('[data-reference-done]').disabled=!staged.size;
 };
 picker.oninput=event=>{query=event.target.value.trim();renderResults();};
 picker.onclick=event=>{
  const hit=event.target.closest('button');
  if(!hit || hit.disabled || hit.hasAttribute('data-wm-search-clear'))return;
  event.stopPropagation();
  if(hit.hasAttribute('data-reference-back')){picker.close();return;}
  if(hit.hasAttribute('data-reference-staged')){
   const sheet=WmBottomPopup({title:'待录入列表',className:'order-staged-sheet',parent:picker});
   const renderStaged=()=>{
    sheet.innerHTML=`${WmPopupHeader({title:'待录入（'+staged.size+'项）',actions:WmButton({label:'清空',action:'data-staged-clear '+(staged.size?'':'disabled'),variant:'text'})+WmButton({label:'关闭',action:'data-staged-close aria-label="关闭待录入列表"',variant:'text'})})}<div class="order-staged-content">${[...staged].map(([key,row])=>WmCell({className:'order-cite-card',content:`<strong class="order-staged-name">${escape(row.name||'医嘱')}</strong><p>${escape(stagedSummary(row))}</p>`,footer:`<div>${WmButton({label:'移除',action:`data-staged-remove="${escape(key)}" aria-label="移除${escape(row.name||'医嘱')}"`,variant:'text'})}</div>`})).join('')||WmEmpty({text:'暂无待录入医嘱'})}</div>${WmSticky({content:`<span class="order-reference-count">已引用 <b>${staged.size}</b> 项</span>${WmButton({label:'录入',action:'data-staged-submit '+(staged.size?'':'disabled'),variant:'primary'})}`})}`;
   };
   sheet.onclick=ev=>{
    ev.stopPropagation();
    const button=ev.target.closest('button');
    if(!button||button.disabled)return;
    if(button.hasAttribute('data-staged-close')){sheet.close();return;}
    if(button.hasAttribute('data-staged-remove'))staged.delete(button.dataset.stagedRemove);
    if(button.hasAttribute('data-staged-clear'))staged.clear();
    if(button.hasAttribute('data-staged-submit')){
     draft.push(...normalizeGroups([...staged.values()].map(r=>({...r}))));
     sheet.close();picker.close();draw();return;
    }
    renderStaged();renderResults();
   };
   sheet.onclose=()=>{sheet.remove();renderResults();};
   picker.append(sheet);renderStaged();sheet.showModal();return;
  }
  if(hit.hasAttribute('data-reference-done')){
   draft.push(...normalizeGroups([...staged.values()].map(r=>({...r}))));
   picker.close();
   draw();
   return;
  }
  if(hit.hasAttribute('data-history-bed')){
   chooseHistoryBed({patient:ctx.patient,bed,parent:picker,onConfirm:selected=>{bed=selected;hit.closest('.order-history-form-field').outerHTML=historyBedFilter(bed);renderResults();}});
   return;
  }
  if(hit.dataset.referenceScope){
   scope=hit.dataset.referenceScope;
   templateIndex=0;
   picker.querySelectorAll('[data-reference-scope]').forEach(button=>button.setAttribute('aria-pressed',String(button===hit)));
  }
  if(hit.dataset.templateName!==undefined)templateIndex=templateNames(scope).indexOf(hit.dataset.templateName);
  if(hit.dataset.citeIndex!==undefined || hit.hasAttribute('data-cite-all')){
   items().forEach((row,index)=>{
    const key=keyFor(row,index);
    
    if(hit.hasAttribute('data-cite-all') || hit.dataset.citeIndex===String(index) || (items()[Number(hit.dataset.citeIndex)]?.groupId && items()[Number(hit.dataset.citeIndex)].groupId===row.groupId)){
     staged.set(key,{...row,groupId:row.groupId?referenceGroupPrefix+row.groupId:undefined,category:currentCategory,department:row.department||pharmacy,
      quantity:row.quantity||1,days:row.days||1,issuedAt:undefined});
    }
   });
  }
  renderResults();
 };
 picker.onclose=()=>picker.remove();
 d.append(picker);
 renderResults();
 picker.showModal();

 }
 if(b.dataset.pickName){chosen=dictionary[currentCategory].find(r=>r.name===b.dataset.pickName);editing=-1;openDrugConfig(chosen);}
 if(b.hasAttribute('data-open-cart')){
 const cart=WmBottomPopup({title:'待开立医嘱',className:'order-basket-sheet',parent:d});b.setAttribute('aria-expanded','true');
 let editAfterClose=null;
 const cartFeedback=message=>{const el=cart.querySelector('[data-cart-feedback]');el.textContent=message;el.hidden=false;};
 const renderCart=()=>{normalizeGroups(draft);cart.innerHTML=WmPopupHeader({title:'待开立（'+draft.length+'项）',actions:WmButton({label:'成组',action:'data-cart-group',variant:'text'})+WmButton({label:'取消成组',action:'data-cart-ungroup',variant:'text'})+WmButton({label:'关闭',action:'data-cart-close',variant:'text'})})+'<p class="order-basket-feedback" data-cart-feedback role="alert" hidden></p><div class="order-basket-list">'+orderGroups(draft).map(group=>`<section class="order-basket-group ${group.length>1?'is-grouped':''}" data-component="WmCard">${group.length>1?'<div class="order-group-heading">'+WmTagLocal('组')+group.length+'项</div>':''}<div class="${group.length>1?'order-group-bracket':''}">${group.map(r=>{const i=draft.indexOf(r);return `<div class="order-basket-row"><label data-component="WmCheckbox">${WmCheckbox({attributes:`data-cart-select="${i}"`,label:'选择'+r.name,checked:groupSelection.has(i)})}</label><div class="order-basket-copy"><strong>${escape(r.name)}</strong><p>${escape(describe({...r,name:''}))}</p></div><div class="order-basket-actions">${WmButton({label:'修改',action:`data-cart-edit="${i}"`,variant:'text'})}${WmButton({label:'移除',action:`data-cart-remove="${i}"`,variant:'text'})}</div></div>`;}).join('')}</div></section>`).join('')+(draft.length?'':WmEmpty({text:'暂无待开立医嘱，请先添加项目'}))+'</div>';};
 cart.onchange=event=>{if(event.target.matches('[data-cart-select]')){const i=Number(event.target.dataset.cartSelect);event.target.checked?groupSelection.add(i):groupSelection.delete(i);}};
 cart.onclick=async event=>{event.stopPropagation();const hit=event.target.closest('button');if(!hit)return;
 if(hit.hasAttribute('data-cart-group')){const result=makeGroup(draft,groupSelection,'group-'+Date.now());if(result.error){cartFeedback(result.error);return;}draft=result.items;groupSelection.clear();renderCart();}
 if(hit.hasAttribute('data-cart-ungroup')){const ids=new Set(draft.filter((r,i)=>groupSelection.has(i)).map(r=>r.groupId).filter(Boolean));if(!ids.size){cartFeedback('请选择需要取消的医嘱组');return;}draft.forEach(r=>{if(ids.has(r.groupId))delete r.groupId;});groupSelection.clear();renderCart();}
 if(hit.hasAttribute('data-cart-close'))cart.close();
 if(hit.dataset.cartEdit!==undefined){editAfterClose=Number(hit.dataset.cartEdit);cart.close();}
 if(hit.dataset.cartRemove!==undefined){draft.splice(Number(hit.dataset.cartRemove),1);normalizeGroups(draft);groupSelection.clear();renderCart();}
 };

 cart.onclose=()=>{d.querySelector('[data-open-cart]')?.setAttribute('aria-expanded','false');cart.remove();draw();if(editAfterClose!==null){editing=editAfterClose;const row=draft[editing];currentCategory=row.category;openDrugConfig(dictionary[currentCategory].find(p=>p.name===row.name)||row,row);}};renderCart();cart.showModal();
 }

 if(b.dataset.draftRemove!==undefined){draft.splice(Number(b.dataset.draftRemove),1);editing=-1;draw();}
 if(b.dataset.draftEdit!==undefined&&draft[Number(b.dataset.draftEdit)]?.category==='文字'){editing=Number(b.dataset.draftEdit);currentCategory='文字';draw();return;}
 if(b.dataset.draftEdit!==undefined){editing=Number(b.dataset.draftEdit);const row=draft[editing];currentCategory=row.category;openDrugConfig(dictionary[currentCategory].find(p=>p.name===row.name)||row,row);}
 if(b.hasAttribute('data-create-save')){const herbs=draft.filter(r=>r.category==='中草药');if(herbs.length&&(!herbHeader.route||!herbHeader.frequency||herbHeader.herbalPacks<1||herbHeader.days<1)){ctx.notify('请完整填写整方用法、频次、付数和天数');return;}const pending=draft.filter(r=>r.category!=='中草药');if(herbs.length){const group={...herbHeader,category:'中草药',name:'中草药处方',herbs:herbs.map(r=>({...r})),quantity:herbHeader.herbalPacks,unit:'付',price:herbs.reduce((n,r)=>n+Number(r.price||0)*Number(r.dose||0),0),issuedAt:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T')};pending.push(group);}const added=pending.map((r,i)=>({...r,id:Date.now()+i,bedNumber:activeBed(ctx.patient).number,term,status:'有效',text:describe(r),time:r.issuedAt?r.issuedAt.replace('T',' ')+':00':new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'medium'}).format(new Date())}));const previous=rows;rows=[...added,...rows];if(!persist()){rows=previous;return;}category=draft[0].category;d.close();ctx.rerender();ctx.notify('医嘱已录入');}
 };
 d.onclose=()=>d.remove();document.body.append(d);draw();d.showModal();
}
function referenceInstructions(row) {
 const summary=stagedSummary(row);
 const spec=String(row.spec || '').trim();
 return spec && summary.startsWith(spec) ? summary.slice(spec.length).trimStart() : summary;
}
function stagedSummary(row) {
 const summary=String(row.text || describe(row));
 const name=String(row.name || '').trim();
 return name && summary.startsWith(name) ? summary.slice(name.length).trimStart() : summary;
}
function describe(r){if(r.herbs)return [r.route,r.frequency,r.herbalPacks+'付',r.days+'天',r.department,r.decoct?'代煎':'',r.external?'外配':'',r.note,...r.herbs.map(h=>h.name+' '+h.dose+(h.unit||'g')+(h.note?'（'+h.note+'）':''))].filter(Boolean).join('；');return [r.name,r.spec,r.dose?'每次'+r.dose+(r.unit||''):'',r.route,r.frequency,r.days?r.days+'天':'',r.quantity?'总量'+r.quantity+(r.quantityUnit||r.unit||''):'',r.herbalPacks?r.herbalPacks+'付':'',r.herbalPreparation,r.note].filter(Boolean).join(' ');}
function previewOrderPrescriptions(chosen){
 const owner=patientId;const originals=chosen.map(row=>({...row}));
 const groups=orderGroups(originals).map(group=>({title:group[0].category==='中草药'?'中草药处方':group[0].category==='治疗项'?'治疗处方':group[0].category==='文字'?'文字医嘱处方':'西成药处方',source:group,items:group.flatMap(row=>row.herbs?row.herbs.map(h=>({name:h.name,summary:[h.spec,h.dose+(h.unit||'g'),h.note].filter(Boolean).join(' · '),time:row.time,quantity:row.herbalPacks,unit:'付',editQuantity:false})): [{name:row.name||row.text,summary:row.name?referenceInstructions(row):'',doctor:ctx.patient.doctor||'管理员',time:row.time,days:row.category==='药品'?Number(row.days||row.text?.match(/(\d+)天/)?.[1])||1:undefined,quantity:Number(row.quantity||row.text?.match(/(?:总量)?(\d+(?:\.\d+)?)(?:瓶|粒|片|袋|盒|支|次|ml|g)\s*$/)?.[1])||1,unit:row.quantityUnit||row.unit||row.text?.match(/(瓶|粒|片|袋|盒|支|次|ml|g)\s*$/)?.[1]||'次',editQuantity:row.category!=='文字'}])}));
 openPrescriptionGeneration({context:ctx,groups,onConfirm:drafts=>{
  if(owner!==patientId||originals.some(original=>{const live=rows.find(row=>row.id===original.id);return !live||live.status!=='有效'||JSON.stringify(live)!==JSON.stringify(original);})){ctx.notify('医嘱或患者已改变，请重新选择');return false;}
  const entries=drafts.map((draft,index)=>{const source=draft.source,first=source[0];const details=source.map((row,i)=>row.herbs?row:{...row,days:draft.items[i].days??row.days,quantity:draft.items[i].quantity});
   return {id:Date.now()+index,orderId:first.id,orderIds:source.map(row=>row.id),groupId:first.groupId,title:draft.title,date:draft.date.replace('T',' ')+':00',diagnosis:draft.diagnosis,status:'待划价',amount:details.reduce((sum,row)=>sum+(row.herbs?Number(row.price||0)*Number(row.herbalPacks):row.category==='文字'?0:Number(row.price||0)*Number(row.quantity||1)),0),items:details.flatMap(row=>row.herbs?row.herbs.map(h=>[h.name+' '+(h.spec||''),(Number(h.dose)*Number(row.herbalPacks))+(h.unit||'g'),row.department]):[[row.name?describe(row):(row.text||'医嘱'),row.category==='文字'?'—':row.quantity+(row.quantityUnit||row.unit||'次'),row.department||'']]),orderDetails:details};
  });
  const updated=rows.map(row=>originals.some(item=>item.id===row.id)?{...row,status:'处方'}:row);
  try{savePrescriptionBatch({rxKey:'wdm-generated-rx-'+owner,stateKey:storageKey(),entries,state:updated});}catch(error){ctx.notify(error.message||'保存失败，请重试');return false;}
  rows=updated;selected.clear();ctx.rerender();ctx.notify('已生成处方，请到处方页查看');return true;
 }});
}
function editIssuedOrders(records){
 const originals=records.map(row=>({...row})),owner=patientId;
 records=records.map(hydrateEditableOrder);
 if(!records.length||records.some(row=>row.status!=='有效')){ctx.notify('请选择有效医嘱');return;}
 const dialog=document.createElement('dialog');dialog.className='order-create order-issued-editor';dialog.dataset.component='WmPopup';dialog.setAttribute('aria-label','修改医嘱');
 const field=(label,name,value,type='text',required=false)=>type==='number'?WmStepperField({label,name,value,min:name==='days'||name==='quantity'&&Number.isInteger(Number(value))?1:0.01,max:9999,step:name==='days'||name==='quantity'&&Number.isInteger(Number(value))?1:0.01,initial:1,unit:'',id:'issued-'+name+'-'+Math.random().toString(36).slice(2),required}):`<label class="order-issued-field"><span>${label}${required?' <em>*</em>':''}</span><input class="wm-mobile-input" name="${name}" type="${type}" value="${escape(value??'')}" ${required?'required':''} ${type==='number'?'min="0.01" step="any"':''}></label>`;
 const drugFields=(row,index)=>{
  const hidden=(name,value)=>`<input type="hidden" name="${name}" value="${escape(value??'')}" data-no-picker>`;
  const stepper=(label,name,value,unit='')=>WmStepperField({label,name,value,min:name==='days'?1:0.01,max:9999,step:name==='days'?1:0.01,initial:1,unit,id:`issued-${index}-${name}`,required:false});
  return `<header class="issued-drug-heading"><div><h3>${escape(row.name)}</h3><p>${escape(row.spec)}</p></div><span class="issued-term-tag">${escape(row.term||term)}医嘱</span>${WmButton({label:'×',action:'data-issued-cancel aria-label="关闭修改医嘱"',variant:'text'})}</header>${hidden('name',row.name)}${hidden('spec',row.spec)}${hidden('department',row.department)}<div class="issued-dose-row">${stepper('单次剂量','dose',row.dose)}<label class="issued-dose-unit"><span class="sr-only">剂量单位</span><input type="hidden" name="unit" value="${escape(row.unit)}"></label></div>${field('用法','route',row.route,'text',true)}${field('频次','frequency',row.frequency,'text',true)}${stepper('天数','days',row.days,'天')}<div class="order-issued-field issued-total-row"><span>总量</span><div class="issued-total-value"><output data-quantity-display>${escape(row.quantity)} ${escape(row.quantityUnit)}</output><small data-quantity-hint>原总量</small></div>${hidden('quantity',row.quantity)}${hidden('quantityUnit',row.quantityUnit)}</div>`;
 };
 dialog.innerHTML=WmNavBar({title:'修改'+term+'医嘱',backAttribute:'data-issued-cancel'})+`<form class="order-issued-edit-form">${records.map((row,index)=>`<fieldset data-issued-index="${index}"><legend>${records.length>1?'组内医嘱 '+(index+1):'医嘱内容'}</legend>${row.category==='药品'?drugFields(row,index):row.category==='文字'?`<label class="order-issued-field"><span>医嘱内容 <em>*</em></span><textarea class="wm-mobile-input" name="name" maxlength="200" required rows="4">${escape(row.name||row.text||'')}</textarea></label>`:field('项目名称','name',row.name||row.text,'text',true)+field('规格','spec',row.spec)+field('每次剂量','dose',row.dose,'number',true)+field('单位','unit',row.unit||'次','text',true)+(row.category==='药品'?field('用法','route',row.route||'口服','text',true)+field('频次','frequency',row.frequency||'QD','text',true)+field('天数','days',row.days,'number',true):'')+field('总量','quantity',row.quantity,'number',true)+field('总量单位','quantityUnit',row.quantityUnit,'text',true)}${row.category==='药品'?'':field('执行科室','department',row.department||'')}<details class="order-issued-more"><summary><span>更多设置（执行时间、嘱托）</span><time data-issued-time>${escape((row.issuedAt||row.time||'').replace('T',' '))}</time><span aria-hidden="true">›</span></summary>${field('执行时间','issuedAt',(row.issuedAt||row.time||'').replace(' ','T').slice(0,16),'datetime-local',false)}${WmInputField({label:'嘱托',name:'note',value:row.note||'',placeholder:'请输入嘱托（选填）',maxlength:200,className:'order-issued-note'})}</details></fieldset>`).join('')}<p role="alert" data-issued-error hidden></p></form><footer>${WmButton({label:'取消',action:'data-issued-cancel',variant:'outline'})}${WmButton({label:'更新',action:'data-issued-save',variant:'primary'})}</footer>`;
 dialog.querySelectorAll('input[name="name"],input[name="spec"]').forEach(input=>input.readOnly=true);
 dialog.querySelectorAll('input[name="route"]:not([data-no-picker]),input[name="frequency"]:not([data-no-picker]),input[name="unit"]:not([data-no-picker]),input[name="quantityUnit"]:not([data-no-picker]),input[name="department"]:not([data-no-picker])').forEach(input=>{
  const choices=input.name==='route'?['口服','静脉滴注','静脉推注','肌内注射','皮下注射','雾化吸入','外用']:input.name==='frequency'?['QD','BID','TID','QID','QN','PRN','ST','QOD','Q8H','Q12H']:['unit','quantityUnit'].includes(input.name)?['g','mg','ml','粒','片','袋','瓶','次','小时']:['西药房','中药房','代煎中药房','护理科','全科医学科'];
  input.type='hidden';const button=document.createElement('button');button.type='button';button.className='order-issued-picker';button.textContent=(input.value||'请选择')+' ›';button.setAttribute('aria-label','选择'+input.closest('label').querySelector('span').textContent.replace('*','').trim());input.after(button);
  button.onclick=()=>WmPicker({title:button.getAttribute('aria-label'),options:[...new Set([input.value,...choices].filter(Boolean))].map(value=>({label:value,value})),value:input.value,parent:dialog,onConfirm:value=>{input.value=value;button.textContent=value+' ›';input.dispatchEvent(new Event('change',{bubbles:true}));}});
 });
 dialog.querySelectorAll('input[name="issuedAt"]').forEach(input=>{input.type='hidden';const button=document.createElement('button');button.type='button';button.className='order-issued-picker';const update=()=>{button.textContent=input.value.replace('T',' ')+' ›';input.closest('fieldset').querySelector('[data-issued-time]').textContent=input.value.replace('T',' ');};update();input.after(button);input.addEventListener('change',update);button.onclick=()=>openDatetimePicker(input,{title:'选择开具时间'});});

 dialog.querySelectorAll('.wm-stepper input').forEach(updateStepper);
 const recalculate=event=>{if(!['dose','unit','quantityUnit','frequency','days'].includes(event.target.name))return;const fieldset=event.target.closest('fieldset');const index=Number(fieldset.dataset.issuedIndex);if(records[index].category!=='药品')return;const values=Object.fromEntries([...fieldset.querySelectorAll('input')].map(input=>[input.name,input.value]));const quantity=calculateOrderQuantity({...records[index],...values});const hint=fieldset.querySelector('[data-quantity-hint]');if(quantity!==null){fieldset.querySelector('[name="quantity"]').value=quantity;fieldset.querySelector('[data-quantity-display]').textContent=quantity+' '+(values.quantityUnit||values.unit);hint.textContent='自动计算';hint.classList.remove('is-unresolved');fieldset.dataset.quantityUnresolved='';}else{hint.textContent='待核对换算';hint.classList.add('is-unresolved');fieldset.dataset.quantityUnresolved='true';}};
 dialog.querySelectorAll('[data-issued-index]').forEach(fieldset=>{const index=Number(fieldset.dataset.issuedIndex);if(records[index].category!=='药品')return;const row=records[index];const hint=fieldset.querySelector('[data-quantity-hint]');hint.textContent=calculateOrderQuantity(row)===null?'原总量':'自动计算';fieldset.querySelectorAll('.order-issued-field>span em').forEach(star=>star.parentElement.prepend(star));fieldset.querySelector('legend').hidden=true;});
 dialog.addEventListener('input',recalculate);dialog.addEventListener('change',recalculate);
 const close=async()=>{if(await WmConfirm({title:'退出修改',message:'尚未保存的修改将丢失，确认退出？',confirmText:'退出',parent:dialog}))dialog.close();};
 dialog.onclick=async event=>{const button=event.target.closest('button');if(!button)return;if(button.hasAttribute('data-stepper-delta')){event.stopPropagation();const input=button.closest('.wm-stepper').querySelector('input');input.value=String(Math.round(Math.max(Number(input.min),Math.min(Number(input.max),Number(input.value||0)+Number(button.dataset.stepperDelta)*Number(input.step)))*100)/100);updateStepper(input);input.dispatchEvent(new Event('input',{bubbles:true}));return;}if(button.hasAttribute('data-issued-cancel')){await close();return;}if(button.hasAttribute('data-issued-resume')){dialog.dataset.review='';dialog.querySelector('[data-issued-review-note]')?.remove();dialog.querySelectorAll('fieldset input,fieldset textarea,fieldset button').forEach(input=>input.disabled=false);dialog.querySelectorAll('.wm-stepper input').forEach(updateStepper);dialog.querySelector('[data-issued-save]').textContent='更新';button.remove();return;}if(!button.hasAttribute('data-issued-save'))return;
 const form=dialog.querySelector('form');if(!form.reportValidity())return;
 const updates=records.map((record,index)=>{const fields=dialog.querySelector(`[data-issued-index="${index}"]`);const data=Object.fromEntries([...fields.querySelectorAll('input,textarea')].map(input=>[input.name,input.value.trim()]));return {...record,...data,time:data.issuedAt.replace('T',' ')+':00'};});
 const error=updates.some(row=>!row.issuedAt||!Number.isFinite(Date.parse(row.issuedAt))||!row.name?.trim()||(row.category!=='文字'&&(!row.unit||!row.quantityUnit||!(Number(row.dose)>0)||!(Number(row.quantity)>0)))||(row.category==='药品'&&(!row.route||!row.frequency||!Number.isInteger(Number(row.days))||Number(row.days)<1)));
 const grouped=updates.filter(row=>row.groupId);const frequencyMismatch=grouped.some(row=>grouped.some(other=>row.groupId===other.groupId&&row.frequency!==other.frequency));
 if(error||frequencyMismatch||dialog.querySelector('[data-quantity-unresolved="true"]')){const el=dialog.querySelector('[data-issued-error]');el.hidden=false;el.textContent=frequencyMismatch?'成组药品频次必须一致':dialog.querySelector('[data-quantity-unresolved="true"]')?'单位或频次换算不明确，请核对后再更新':'请完整填写医嘱，剂量和总量须大于0，天数须为正整数';return;}
 if(owner!==patientId||originals.some(original=>JSON.stringify(rows.find(item=>item.id===original.id))!==JSON.stringify(original))||updates.some(row=>rows.find(item=>item.id===row.id)?.status!=='有效')){ctx.notify('医嘱状态已改变，请重新选择');return;}
 if(dialog.dataset.review!=='true'){dialog.dataset.review='true';dialog.querySelector('form').insertAdjacentHTML('afterbegin','<p data-issued-review-note role="status">待提交：请核对修改内容，点击底部提交医嘱后保存。</p>');dialog.querySelectorAll('fieldset input,fieldset textarea,fieldset button:not([data-issued-cancel])').forEach(input=>input.disabled=true);button.textContent='提交医嘱';button.insertAdjacentHTML('beforebegin',WmButton({label:'继续修改',action:'data-issued-resume',variant:'outline'}));ctx.notify('已更新待提交内容，请核对后提交医嘱');return;}
 const previous=rows;rows=rows.map(row=>{const update=updates.find(item=>item.id===row.id);return update?{...update,text:describe(update)}:row;});if(!persist()){rows=previous;return;}selected.clear();dialog.close();ctx.rerender();ctx.notify('医嘱修改已保存');};
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
}
export function initOrders(){
 document.addEventListener('wm-open-order-category',event=>{const next=event.detail?.category;if(!ctx||!['药品','治疗项','中草药','文字','检查','检验'].includes(next))return;category=next;term='临时';selected.clear();if(['检查','检验'].includes(next))openApplicationOrder(ctx,next);else{ctx.rerender();newOrder();}});
 
 document.addEventListener('click',async e=>{
 const herbal=e.target.closest('[data-herb-status],[data-herb-select],[data-herb-edit],[data-herb-stop],[data-herb-void],[data-herb-generate]');
 if(herbal){
  if(herbal.dataset.herbStatus){herbStatus=herbal.dataset.herbStatus;herbId='';ctx.rerender();return;}
  const available=rows.filter(row=>row.herbs&&row.category==='中草药'&&row.term===term&&!['已作废','已停止'].includes(row.status)&&(herbStatus==='全部'||(herbStatus==='已生成'?row.status==='处方':row.status==='有效')));
  if(herbal.hasAttribute('data-herb-select')){if(!available.length){ctx.notify('暂无草药医嘱');return;}WmPicker({title:'选择草药医嘱',options:available.map(row=>({label:row.time+' · '+row.department,value:String(row.id)})),value:herbId,onConfirm:value=>{herbId=value;ctx.rerender();}});return;}
  if(herbal.dataset.herbStop){const record=rows.find(row=>String(row.id)===herbal.dataset.herbStop);if(!record||record.term!=='长期'||record.status!=='有效')return;if(!await WmConfirm({title:'停止整方',message:'确认停止此长期草药整方？',confirmText:'停止'}))return;const previous=rows;rows=rows.map(row=>row===record?{...row,status:'已停止',stoppedAt:new Date().toISOString()}:row);if(!persist()){rows=previous;return;}herbId='';ctx.rerender();ctx.notify('长期草药医嘱已停止');return;}
  if(herbal.dataset.herbEdit){if(rows.find(row=>String(row.id)===herbal.dataset.herbEdit)?.status!=='有效')return;herbEditingId=herbal.dataset.herbEdit;document.querySelector('[data-order-new]').click();return;}
  const id=Number(herbal.dataset.herbVoid||herbal.dataset.herbGenerate);
  selected.clear();selected.add(id);
  if(herbal.dataset.herbVoid){if(!await WmConfirm({title:'作废整方',message:'确认作废此草药整方？',confirmText:'作废'}))return;rows.find(row=>row.id===id).status='已作废';persist();ctx.rerender();return;}
  const record=rows.find(row=>row.id===id);if(!record||record.status!=='有效')return;previewOrderPrescriptions([record]);return;
 }
 const t=e.target.closest('[data-order-term]'),c=e.target.closest('[data-order-category]');if(t||c){if(t)term=t.dataset.orderTerm;if(c)category=c.dataset.orderCategory;selected.clear();ctx.rerender();}
 if(e.target.closest('[data-order-filter]')){onlyValid=!onlyValid;selected.clear();ctx.rerender();document.querySelector('[data-order-filter]')?.focus({preventScroll:true});}
 if(e.target.closest('[data-order-new]')){
  if(category==='中草药')openHerbalEntry(herbEditingId?rows.find(row=>String(row.id)===herbEditingId):null);
  else newOrder();
  herbEditingId='';
 }
 const action=e.target.closest('[data-order-edit],[data-order-stop],[data-order-void],[data-order-rx]');if(!action)return;const chosen=rows.filter(r=>selected.has(r.id)&&r.status==='有效');if(!chosen.length)return;
 if(action.hasAttribute('data-order-edit')){if(orderGroups(chosen).length!==1){ctx.notify('请选择一条医嘱或一组医嘱修改');return;}editIssuedOrders(chosen);return;}
 if(action.hasAttribute('data-order-stop')){if(chosen.some(row=>row.term!=='长期')){ctx.notify('仅长期医嘱支持停止');return;}if(!await WmConfirm({title:'停止医嘱',message:'确认停止已选的 '+chosen.length+' 项长期医嘱？停止后将不可继续开立。',confirmText:'停止'}))return;const previous=rows;const stoppedAt=new Date().toISOString();rows=rows.map(row=>chosen.some(item=>item.id===row.id)?{...row,status:'已停止',stoppedAt}:row);if(!persist()){rows=previous;return;}selected.clear();ctx.rerender();ctx.notify('长期医嘱已停止');return;}
 
 if(action.hasAttribute('data-order-void')){if(!await WmConfirm({title:'作废医嘱',message:'确认作废已选的 '+chosen.length+' 项医嘱？',confirmText:'作废'}))return;chosen.forEach(r=>r.status='已作废');}
 else{previewOrderPrescriptions(chosen);return;}
 persist();selected.clear();ctx.rerender();ctx.notify('医嘱已更新');
 });
 document.addEventListener('change',e=>{if(e.target.matches('[data-order-all]')){visible().filter(r=>r.status==='有效').forEach(r=>e.target.checked?selected.add(r.id):selected.delete(r.id));ctx.rerender();}if(e.target.matches('[data-order-select]')){const id=Number(e.target.dataset.orderSelect),row=rows.find(r=>r.id===id);rows.filter(r=>r.status==='有效'&&(row?.groupId?r.groupId===row.groupId:r.id===id)).forEach(r=>e.target.checked?selected.add(r.id):selected.delete(r.id));ctx.rerender();}});
}

export function openAIOrderEntry(context,items){const products=items.map(item=>dictionary['治疗项'].find(product=>product.name===item.name));if(products.some(item=>!item)){context.notify('部分项目未匹配到本地治疗项目目录');return;}renderOrders(context);newOrder(items.map((item,index)=>({name:item.name,category:'治疗项',unit:'次',quantity:1,dose:1,department:'护理科',note:item.advice||'',price:products[index].price,issuedAt:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T')})));}
