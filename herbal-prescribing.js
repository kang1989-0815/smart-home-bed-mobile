import {bedRecords,activeBed,historyBedFilter,chooseHistoryBed,belongsToBed} from './order-history-bed.js?v=20261222-history-input-field';
import { WmNavBar, WmSearchField, WmButton, WmPicker, WmCheckbox, WmEmpty, WmConfirm, WmBottomPopup, WmPopupHeader, WmTabs, WmCategoryNav, WmTabBar, WmCell, escapeField } from './mobile-form.js?v=20261218-welcome-selected';
import { openDatetimePicker } from './datetime-picker.js?v=20261211-navigation-refresh';

// 独立中药开具流程。药材目录使用本地演示字典。
export function openHerbalPrescribing({patient, products, history=[], initial=null, term='临时', onSwitch, onSave, notify}) {
 const dialog=document.createElement('dialog');
 dialog.className='order-create herbal-prescribing';
 dialog.setAttribute('aria-label','中药开具');
 const prescription={department:'代煎中药房',route:'',frequency:'',herbalPacks:1,days:1,note:'',decoct:false,external:false};
 Object.assign(prescription,initial||{});
 const herbs=(initial?.herbs||[]).map(item=>({...item}));
 let product=null, editing=-1, editor=null, settingsOpen=false;
 const initialTime=initial?.issuedAt||initial?.time?.replace(' ','T')||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T');
 const directory=products.map((item,index)=>({...item,code:item.code||'HERB'+String(index+1).padStart(3,'0'),keys:item.keys||['huangqi hq','dangshen ds','baizhu bz','fuling fl','danggui dg','gancao gc'][index]||'',stock:item.stock??1000,origin:item.origin||'本地演示'}));
 const availableProducts=()=>prescription.department==='代配中药房'?[]:directory;
 const initialState=()=>JSON.stringify({prescription,herbs});
 let savedState='';

 const optionField=(label,name,required=false)=>`<div class="herbal-field"><span>${required?'<i class="herbal-required" aria-hidden="true">*</i>':''}${label}</span>${WmButton({label:'请选择',action:`data-herbal-picker="${name}" aria-label="选择${label}${required?'，必填':''}" ${required?'aria-required="true"':''}`,variant:'text'})}</div>`;
 const numberField=(label,name,value,min,max)=>`<div class="herbal-field"><label for="herbal-${name}">${label}</label><div class="herbal-stepper" data-component="WmStepper"><button type="button" data-herbal-step="-1" aria-label="减少${label}">−</button><input id="herbal-${name}" name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}" aria-label="${label}"><button type="button" data-herbal-step="1" aria-label="增加${label}">＋</button></div></div>`;
 dialog.innerHTML=`${WmNavBar({title:'新建'+term+'医嘱',backAttribute:'data-herbal-cancel'})}<div class="herbal-body">${WmTabBar({items:term==='临时'?['药品','治疗项','中草药','文字','检查','检验']:['药品','治疗项','中草药','文字'],value:'中草药',action:'data-herbal-kind',label:'医嘱分类',className:'order-kind-tabs wm-sketch-tabs'})}<button type="button" class="order-pharmacy-trigger" data-herbal-pharmacy data-component="WmCell" aria-haspopup="dialog"><span class="order-pharmacy-label">药房</span><span class="order-pharmacy-value" data-herbal-pharmacy-value></span><svg class="order-pharmacy-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="herbal-pharmacy-warning" hidden><span>当前药房暂无可开药材（本地演示）</span><button type="button" data-herbal-pharmacy>切换药房 ›</button></div><section class="herbal-card herbal-setting-card"><button type="button" class="herbal-setting-toggle" data-herbal-settings aria-expanded="false"><span>处方设置</span><span data-setting-toggle-text>修改 ›</span></button><div class="herbal-setting-summary"><strong data-herbal-summary></strong><span class="herbal-pharmacy-tag" data-herbal-pharmacy-tag></span><p data-herbal-required role="status"></p></div><div class="herbal-setting-fields" hidden><div class="herbal-field"><span>时间</span><input type="hidden" name="issuedAt"><button type="button" data-herbal-time></button></div>${optionField('用法','route',true)}${optionField('频次','frequency',true)}${numberField('付数','herbalPacks',1,1,99)}${numberField('天数','days',1,1,365)}<div class="herbal-field"><span>代煎 / 外配</span><div class="herbal-checks"><label>${WmCheckbox({attributes:'name="decoct"',label:'代煎'})}代煎</label><label>${WmCheckbox({attributes:'name="external"',label:'外配'})}外配</label></div></div><label class="herbal-field herbal-textarea"><span>整方嘱托</span><textarea name="note" maxlength="200" rows="2" placeholder="请输入整方嘱托（选填）"></textarea><small data-note-counter="note">0/200</small></label></div></section><div class="herbal-search-toolbar order-search-toolbar">${WmSearchField({attributes:'data-herbal-search enterkeyhint="search"',placeholder:'请搜索中草药名称',label:'检索药材'})}<div class="order-reference-actions">${WmButton({label:'引用历史',action:'data-herbal-reference="history"',variant:'outline'})}${WmButton({label:'引用模板',action:'data-herbal-reference="template"',variant:'outline'})}</div></div><div class="herbal-results order-search-results" role="region" aria-label="药材搜索结果" aria-live="polite" aria-busy="false"></div><section class="herbal-card"><h3 data-herbal-product>请选择药材</h3><div class="herbal-field"><span>规格</span><span data-herbal-spec>—</span></div>${numberField('剂量','dose',0,0,9999)}${optionField('单位','unit',true)}<div class="herbal-note-shortcuts" role="group" aria-label="单味嘱托快捷项">${['先煎','后下','包煎','烊化','冲服'].map(note=>WmButton({label:note,action:`data-herbal-note="${note}"`,variant:'outline'})).join('')}</div><label class="herbal-field herbal-textarea"><span>单味嘱托</span><textarea name="herbNote" maxlength="200" rows="2" placeholder="请输入单味嘱托，如先煎、后下（选填）"></textarea><small data-note-counter="herbNote">0/200</small></label>${WmButton({label:'＋ 添加到处方',action:'data-herbal-add',variant:'primary'})}</section><section class="herbal-card herbal-prescription-list" hidden><h3>处方药材</h3><div data-herbal-list></div></section></div><footer>${WmButton({label:'已添加（0）',action:'data-herbal-staged',variant:'text'})}${WmButton({label:'取消',action:'data-herbal-cancel'})}${WmButton({label:'录入医嘱',action:'data-herbal-save',variant:'primary'})}</footer>`;
 const editorCard=dialog.querySelector('[data-herbal-product]').closest('section');
 const editorAnchor=document.createComment('药材属性编辑器');editorCard.before(editorAnchor);editorCard.remove();
 // 保留表单节点，选中项目后与其他医嘱一样在属性弹层中编辑。
 const openEditor=()=>{
  editor?.remove();editor=document.createElement('dialog');editor.className='order-drug-config-sheet herbal-item-sheet';editor.dataset.component='WmPopup';editor.setAttribute('aria-label','药材属性');
  editor.innerHTML=WmPopupHeader({title:'药材属性',actions:WmButton({label:'关闭',action:'data-herbal-editor-close',variant:'text'})});
  editor.append(editorCard);dialog.append(editor);editor.showModal();
  editor.addEventListener('close',()=>{editorCard.hidden=true;editorAnchor.after(editorCard);editor.remove();editor=null;},{once:true});
  editorCard.hidden=false;
 };
 editorAnchor.after(editorCard);editorCard.hidden=true;
 const input=name=>dialog.querySelector(`[name="${name}"]`);
 input('issuedAt').value=initialTime;
 const timeButton=dialog.querySelector('[data-herbal-time]');
 const showTime=()=>timeButton.textContent=input('issuedAt').value.replace('T',' ');
 showTime();input('issuedAt').addEventListener('change',showTime);
 let unit='';
 const syncFields=()=>{for(const name of ['herbalPacks','days','note'])input(name).value=prescription[name];for(const name of ['decoct','external'])input(name).checked=prescription[name];for(const name of ['route','frequency'])dialog.querySelector(`[data-herbal-picker="${name}"]`).textContent=prescription[name]||'请选择';};
 syncFields();
 const refreshSummary=()=>{
  dialog.querySelector('[data-herbal-summary]').textContent=[prescription.route,prescription.frequency,input('herbalPacks').value+'付',input('days').value+'天'].filter(Boolean).join(' · ');
  dialog.querySelector('[data-herbal-pharmacy-tag]').textContent=prescription.department;
  dialog.querySelector('[data-herbal-pharmacy-value]').textContent=prescription.department;dialog.querySelector('[data-herbal-pharmacy]').setAttribute('aria-label','选择药房：'+prescription.department);
  const missing=[!prescription.route?'用法':'',!prescription.frequency?'频次':''].filter(Boolean);const hint=dialog.querySelector('[data-herbal-required]');hint.textContent=missing.length?'请先设置'+missing.join(' / '):'';hint.hidden=!missing.length;
  dialog.querySelector('.herbal-pharmacy-warning').hidden=availableProducts().length>0;
  dialog.querySelector('[data-herbal-save]').disabled=!herbs.length;
 };
 const readPrescription=()=>{for(const name of ['herbalPacks','days'])prescription[name]=Number(input(name).value);prescription.note=input('note').value;for(const name of ['decoct','external'])prescription[name]=input(name).checked;prescription.issuedAt=input('issuedAt').value;};
 const updateControls=()=>{refreshSummary();dialog.querySelectorAll('.herbal-stepper').forEach(box=>{const field=box.querySelector('input');box.querySelector('[data-herbal-step="-1"]').disabled=Number(field.value)<=Number(field.min);box.querySelector('[data-herbal-step="1"]').disabled=Number(field.value)>=Number(field.max);});dialog.querySelectorAll('[data-herbal-picker]').forEach(b=>{b.classList.toggle('is-placeholder',b.textContent==='请选择');const label={department:'药房',route:'用法',frequency:'频次',unit:'单位'}[b.dataset.herbalPicker];b.setAttribute('aria-label',b.textContent==='请选择'?'选择'+label:label+'：'+b.textContent);});dialog.querySelectorAll('[data-note-counter]').forEach(c=>c.textContent=input(c.dataset.noteCounter).value.length+'/200');};
 dialog.addEventListener('input',()=>{readPrescription();updateControls();});dialog.addEventListener('change',()=>{readPrescription();updateControls();});
 const basketIcon=count=>`<span class="order-basket-icon" aria-hidden="true"><svg class="wm-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5Z"/><path d="M14 3v5h5M8 12h8m-8 4h6"/></svg>${count?`<b class="order-basket-badge">${count}</b>`:''}</span>`;
 const list=()=>{updateControls();
  const basket=dialog.querySelector('[data-herbal-staged]');basket.classList.add('order-cart-trigger');basket.innerHTML=basketIcon(herbs.length);basket.setAttribute('aria-label','已添加药材，'+herbs.length+'项');basket.setAttribute('aria-haspopup','dialog');const container=dialog.querySelector('[data-herbal-list]');container.replaceChildren();
  if(!herbs.length){container.innerHTML=WmEmpty({text:'暂无处方药材'});return;}
  herbs.forEach((herb,index)=>{
   const row=document.createElement('div');row.className='herbal-list-row';
   const edit=document.createElement('button');edit.type='button';edit.dataset.herbalEdit=index;edit.textContent=`${herb.name} · ${herb.dose}${herb.unit}${herb.note?' · '+herb.note:''}`;
   const remove=document.createElement('button');remove.type='button';remove.dataset.herbalRemove=index;remove.textContent='移除';row.append(edit,remove);container.append(row);
  });
 };
 const load=(item,index=-1)=>{
  openEditor();product=item;editing=index;unit=item.unit||'g';input('dose').value=item.dose||0;input('herbNote').value=item.note||'';
  dialog.querySelector('[data-herbal-product]').textContent=item.name;dialog.querySelector('[data-herbal-spec]').textContent=item.spec||'饮片';dialog.querySelector('[data-herbal-picker="unit"]').textContent=unit;dialog.querySelector('[data-herbal-add]').textContent=index<0?'＋ 添加到处方':'保存修改';updateControls();
 };
 const results=dialog.querySelector('.herbal-results');
 const searchInput=dialog.querySelector('[data-herbal-search]');
 let searchVersion=0;
 const clearResults=()=>{searchVersion++;results.replaceChildren();results.setAttribute('aria-busy','false');};
 const search=async()=>{
  const query=searchInput.value.trim().toLowerCase();clearResults();
  if(!availableProducts().length){results.innerHTML=WmEmpty({text:'当前药房暂无可开药材'});return;}
  const version=searchVersion;
  results.setAttribute('aria-busy','true');
  const status=document.createElement('p');status.className='herbal-search-status';status.textContent='检索中…';results.append(status);
  // 本地目录异步展示；替换接口时继续沿用请求序号，防止旧结果覆盖新搜索。
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(version!==searchVersion||!dialog.open)return;
  results.replaceChildren();results.setAttribute('aria-busy','false');
  const matches=availableProducts().filter(item=>[item.name,item.code,item.keys].join(' ').toLowerCase().includes(query));
  if(!matches.length){status.textContent='未找到相关药材';results.append(status);return;}
  matches.forEach(item=>{const button=document.createElement('button');button.type='button';button.className='herbal-product-result';button.setAttribute('aria-label','添加'+item.name);button.innerHTML='<strong>'+escapeField(item.name)+'</strong><span class="order-result-spec">'+escapeField(item.spec||'饮片')+'</span><span class="order-result-meta"><b>¥'+Number(item.price||0).toFixed(2)+'</b><span>库存 '+escapeField(item.stock)+'</span><span>'+escapeField(item.origin)+'</span></span>';button.disabled=item.stock<=0;button.onclick=()=>{load(item);updateControls();};results.append(button);});
 };
 dialog.addEventListener('input',event=>{if(event.target===searchInput)search();});
 searchInput.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&event.keyCode!==229){event.preventDefault();search();}});
 searchInput.addEventListener('search',search);
 dialog.addEventListener('click',async event=>{
  if(event.target.closest('dialog')!==dialog&&event.target.closest('dialog')!==editor)return;
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.herbalKind&&button.dataset.herbalKind!=='中草药'){readPrescription();if((herbs.length||initialState()!==savedState)&&!await WmConfirm({title:'切换医嘱分类',message:'处方尚未录入，切换后将放弃当前修改，确认切换？',confirmText:'切换'}))return;dialog.close();onSwitch?.(button.dataset.herbalKind);return;}
 if(button.hasAttribute('data-herbal-settings')){settingsOpen=!settingsOpen;button.setAttribute('aria-expanded',String(settingsOpen));dialog.querySelector('.herbal-setting-fields').hidden=!settingsOpen;dialog.querySelector('[data-setting-toggle-text]').textContent=settingsOpen?'收起 ⌃':'修改 ›';return;}
 if(button.dataset.herbalNote){const field=input('herbNote');field.value=[...new Set([...field.value.split('、').filter(Boolean),button.dataset.herbalNote])].join('、');updateControls();return;}
 if(button.hasAttribute('data-herbal-pharmacy')){
  const pharmacies=['代煎中药房','代配中药房','中药房','延伸药房','中药房(代煎）'];let pending=prescription.department;
  const popup=document.createElement('dialog');popup.className='order-cart-sheet wm-order-picker';popup.setAttribute('aria-label','选择药房');popup.dataset.component='WmPicker';
  popup.innerHTML='<header><button type="button" data-pharmacy-cancel>取消</button><h2>选择药房</h2><button type="button" data-pharmacy-confirm>确定</button></header><div class="wm-order-options" role="listbox" aria-label="药房">'+pharmacies.map(name=>`<button type="button" class="order-picker-option" role="option" data-herbal-department="${escapeField(name)}" aria-selected="${pending===name}">${escapeField(name)}</button>`).join('')+'</div>';
  popup.onclick=async e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-pharmacy-cancel'))popup.close();if(b.dataset.herbalDepartment){pending=b.dataset.herbalDepartment;popup.querySelectorAll('[data-herbal-department]').forEach(option=>option.setAttribute('aria-selected',String(option.dataset.herbalDepartment===pending)));}if(b.hasAttribute('data-pharmacy-confirm')){if(pending!==prescription.department&&herbs.length&&!await WmConfirm({title:'切换药房',message:'切换药房将清空已选药材，确认切换？',confirmText:'切换'}))return;if(pending!==prescription.department){herbs.splice(0);product=null;editing=-1;prescription.department=pending;list();search();}popup.close();}};popup.onclose=()=>popup.remove();dialog.append(popup);popup.showModal();return;
 }
 if(button.hasAttribute('data-herbal-editor-close')){editor.close();return;}
  if(button.hasAttribute('data-herbal-staged')){
 const popup=WmBottomPopup({title:'已添加药材',className:'herbal-staged-popup herbal-standard-popup',parent:dialog});
 const draw=()=>{popup.innerHTML=WmPopupHeader({title:'已添加药材（'+herbs.length+'）',actions:WmButton({label:'清空',action:'data-herbal-clear',variant:'text'})+WmButton({label:'关闭',action:'data-staged-close',variant:'text'})})+herbs.map((h,i)=>`<div class="herbal-staged-row"><div><strong>${escapeField(h.name)}</strong><p>${escapeField(h.spec||'饮片')} · ${escapeField(h.dose)}${escapeField(h.unit)}${h.note?' · '+escapeField(h.note):''}</p></div>${WmButton({label:'修改',action:`data-staged-edit="${i}"`,variant:'text'})}${WmButton({label:'移除',action:`data-staged-remove="${i}"`,variant:'text'})}</div>`).join('')+(herbs.length?'':WmEmpty({text:'暂无已添加药材'}));};
 popup.onclick=async e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-staged-close'))popup.close();if(b.dataset.stagedEdit!==undefined){load(herbs[Number(b.dataset.stagedEdit)],Number(b.dataset.stagedEdit));popup.close();dialog.querySelector('[data-herbal-product]').scrollIntoView({block:'center'});}if(b.dataset.stagedRemove!==undefined){herbs.splice(Number(b.dataset.stagedRemove),1);editing=-1;product=null;list();draw();}if(b.hasAttribute('data-herbal-clear')&&herbs.length&&await WmConfirm({title:'清空药材',message:'确认清空已添加的药材？',confirmText:'清空'})){herbs.splice(0);editing=-1;product=null;list();draw();}};
 popup.onclose=()=>popup.remove();draw();popup.showModal();return;
 }
 if(button.dataset.herbalReference){
   if(!availableProducts().length){notify('当前药房暂无可开药材，请先切换药房');return;}
   const source=button.dataset.herbalReference, isHistory=source==='history';
   let scope='个人',query='',active=0;const staged=new Map();const beds=bedRecords(patient);let bed=activeBed(patient);
   const demoTemplates=()=>Array.from({length:3},(_,i)=>({name:scope+'草药模板 '+(i+1)+'（模拟）',herbs:products.slice(i,i+3).map(h=>({...h,dose:h.dose||10,unit:h.unit||'g',note:'模拟药材'}))}));
   const choices=()=>isHistory?history.filter(row=>belongsToBed(row,bed,beds)):demoTemplates();
   const popup=WmBottomPopup({title:isHistory?'引用历史':'引用草药模板',className:'order-reference-popup order-template-popup herbal-reference-workspace',parent:dialog});
   const draw=()=>{const groups=choices().map((item,index)=>({item,index})).filter(v=>!query||(v.item.name||'').includes(query));if(!groups.some(v=>v.index===active))active=groups[0]?.index??-1;const selected=choices()[active];
    popup.innerHTML=WmNavBar({title:isHistory?'引用历史':'引用模板',backAttribute:'data-reference-close'})+
    (isHistory?historyBedFilter(bed):`<div class="order-reference-toolbar herbal-cite-toolbar">${WmSearchField({attributes:'data-herbal-template-search',value:query,placeholder:'请输入模板名称'})}${WmTabs({items:['个人','科室'],value:scope,action:'data-herbal-scope',label:'模板范围',className:'order-kind-tabs'})}</div>`)+
    `<div class="herbal-cite-body">${WmCategoryNav({items:groups.map(({item})=>isHistory?(item.time||item.name||'草药包'):item.name),value:isHistory?(selected?.time||selected?.name||'草药包'):selected?.name,attribute:'data-herbal-group-name',label:isHistory?'历史草药包':'模板分类'})}<section class="order-template-detail"><header class="order-template-heading"><strong>处方明细</strong>${WmButton({label:'引用全部',action:'data-cite-all data-herbal-cite-all '+(!selected?.herbs?.length?'disabled':''),variant:'outline'})}</header>${(selected?.herbs||[]).map((h,i)=>{const key=(isHistory?bed.number:scope)+':'+active+':'+i;return `<article class="order-cite-card" data-component="WmCell"><div class="order-reference-medication"><strong>${escapeField(h.name)} ${escapeField(h.spec||'饮片')}</strong><p>${escapeField([h.dose+(h.unit||'g'),h.note].filter(Boolean).join(' · '))}</p></div>${WmButton({label:staged.has(key)?'已引用':'引用',action:`data-cite-index="${i}" data-herbal-cite="${i}" ${staged.has(key)?'disabled':''}`,variant:'outline'})}</article>`;}).join('')||WmEmpty({text:'暂无药材明细'})}</section></div><footer><button type="button" data-herbal-cited>已引用 ${staged.size} 项</button>${WmButton({label:'录入',action:'data-herbal-cite-done '+(!staged.size?'disabled':''),variant:'primary'})}</footer>`;
   };
   popup.addEventListener('input',e=>{if(!e.target.matches('[data-herbal-template-search]'))return;query=e.target.value;draw();const field=popup.querySelector('[data-herbal-template-search]');field.focus();field.setSelectionRange(query.length,query.length);});
   popup.onclick=e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-reference-close'))popup.close();if(b.hasAttribute('data-history-bed')){chooseHistoryBed({patient,bed,parent:popup,onConfirm:selected=>{bed=selected;active=0;draw();}});return;}if(b.dataset.herbalScope){scope=b.dataset.herbalScope;active=0;draw();}if(b.dataset.herbalGroupName!==undefined){active=choices().findIndex(item=>(isHistory?(item.time||item.name||'草药包'):item.name)===b.dataset.herbalGroupName);draw();}if(b.hasAttribute('data-herbal-cite-all')||b.dataset.herbalCite!==undefined){(choices()[active]?.herbs||[]).forEach((h,i)=>{if(b.hasAttribute('data-herbal-cite-all')||i===Number(b.dataset.herbalCite))staged.set((isHistory?bed.number:scope)+':'+active+':'+i,{...h});});draw();}if(b.hasAttribute('data-herbal-cited')){const preview=WmBottomPopup({title:'已引用药材',className:'herbal-standard-popup',parent:popup});preview.innerHTML=WmPopupHeader({title:'已引用药材',actions:WmButton({label:'关闭',action:'data-preview-close',variant:'text'})})+'<div class="herbal-popup-content">'+[...staged.values()].map(h=>'<p>'+escapeField(h.name)+' · '+escapeField(h.dose+(h.unit||'g'))+'</p>').join('')+'</div>';preview.onclick=event=>{event.stopPropagation();if(event.target.closest('[data-preview-close]'))preview.close();};preview.onclose=()=>preview.remove();preview.showModal();}if(b.hasAttribute('data-herbal-cite-done')&&staged.size){const imported=[...staged.values()];if(imported.some(h=>!availableProducts().some(p=>p.name===h.name&&p.stock>0))){notify('部分药材不在当前药房目录中，请调整引用项或切换药房');return;}herbs.push(...imported.map(h=>({...availableProducts().find(p=>p.name===h.name),...h})));product=null;editing=-1;list();popup.close();notify('已引用 '+staged.size+' 味药材');}};
   popup.onclose=()=>popup.remove();draw();popup.showModal();return;
  }

  if(button.hasAttribute('data-herbal-cancel')){readPrescription();if((herbs.length||initialState()!==savedState)&&!await WmConfirm({title:'退出中药开具',message:'处方尚未录入，确认退出？',confirmText:'退出'}))return;dialog.close();}
  if(button.hasAttribute('data-herbal-time'))openDatetimePicker(input('issuedAt'),{title:'选择开具时间'});
  if(button.dataset.herbalPicker){
   const field=button.dataset.herbalPicker;
   const options={department:['代配中药房','代煎中药房','中药房','延伸药房','中药房(代煎）'],route:['舌下用药','研粉','雾化吸入','外洗','口服','煎服'],frequency:['QD','BID','TID','PRN','QN'],unit:['g','克','袋']}[field];
   WmPicker({title:'请选择'+({department:'药房',route:'用法',frequency:'频次',unit:'单位'}[field]),options:options.map(value=>({label:value,value})),value:field==='unit'?unit:prescription[field],parent:editor||dialog,onConfirm:value=>{if(field==='unit')unit=value;else prescription[field]=value;button.textContent=value;updateControls();}});
  }
  if(button.dataset.herbalStep){const field=button.parentElement.querySelector('input');field.value=Math.max(Number(field.min),Math.min(Number(field.max),Number(field.value)+Number(button.dataset.herbalStep)));updateControls();}
  if(button.hasAttribute('data-herbal-add')){
   const dose=Number(input('dose').value);if(!product||!unit||!Number.isFinite(dose)||dose<=0||dose>9999){notify('请选择药材、单位并填写有效剂量');return;}
   const item={...product,dose,unit,note:input('herbNote').value.trim()};
   if(editing<0)herbs.push(item);else herbs[editing]=item;
   product=null;editing=-1;input('dose').value=0;input('herbNote').value='';dialog.querySelector('[data-herbal-product]').textContent='请选择药材';dialog.querySelector('[data-herbal-add]').textContent='＋ 添加到处方';list();editor?.close();search();notify('已添加到处方');
  }
  if(button.dataset.herbalEdit!==undefined){load(herbs[Number(button.dataset.herbalEdit)],Number(button.dataset.herbalEdit));updateControls();}
  if(button.dataset.herbalRemove!==undefined){herbs.splice(Number(button.dataset.herbalRemove),1);product=null;editing=-1;list();}
  if(button.hasAttribute('data-herbal-save')){
   for(const field of ['herbalPacks','days'])prescription[field]=Number(input(field).value);
   if(!prescription.department||!prescription.route||!prescription.frequency||!herbs.length||!Number.isInteger(prescription.herbalPacks)||prescription.herbalPacks<1||prescription.herbalPacks>99||!Number.isInteger(prescription.days)||prescription.days<1||prescription.days>365){notify('请完整填写药房、用法、频次、付数、天数并添加药材');return;}
   if(!input('issuedAt').value||!Number.isFinite(Date.parse(input('issuedAt').value))){notify('请选择有效的开具时间');return;}
   if(!availableProducts().length){notify('当前药房暂无可开药材，请先切换药房');return;}
   if(herbs.some(h=>!h.unit||!Number.isFinite(Number(h.dose))||Number(h.dose)<=0)){notify('请检查每味药材的剂量和单位');return;}
   const result={...prescription,note:input('note').value.trim(),decoct:input('decoct').checked,external:input('external').checked,issuedAt:input('issuedAt').value,herbs:herbs.map(item=>({...item}))};
   if(await onSave(result)!==false)dialog.close();
  }
 });
 dialog.addEventListener('cancel',event=>{if(event.target!==dialog)return;event.preventDefault();dialog.querySelector('[data-herbal-cancel]').click();});dialog.addEventListener('close',()=>{searchVersion++;dialog.remove();});document.body.append(dialog);readPrescription();list();savedState=initialState();dialog.showModal();search();
}
