import { WmNavBar, WmSearchField, WmButton, WmPicker, WmCheckbox, WmEmpty, WmConfirm, WmBottomPopup, WmPopupHeader, WmTabs, WmCategoryNav, WmCell, escapeField } from './mobile-form.js?v=20261211-navigation-refresh';
import { openDatetimePicker } from './datetime-picker.js?v=20261211-navigation-refresh';

// 独立中药开具流程。药材目录使用本地演示字典。
export function openHerbalPrescribing({products, history=[], initial=null, onSave, notify}) {
 const dialog=document.createElement('dialog');
 dialog.className='order-create herbal-prescribing';
 dialog.setAttribute('aria-label','中药开具');
 const prescription={department:'',route:'',frequency:'',herbalPacks:1,days:1,note:'',decoct:false,external:false};
 Object.assign(prescription,initial||{});
 const herbs=(initial?.herbs||[]).map(item=>({...item}));
 let product=null, editing=-1;
 const optionField=(label,name,required=false)=>`<div class="herbal-field"><span>${required?'<i class="herbal-required" aria-hidden="true">*</i>':''}${label}</span>${WmButton({label:'请选择',action:`data-herbal-picker="${name}" aria-label="选择${label}"`,variant:'text'})}</div>`;
 const numberField=(label,name,value,min,max)=>`<div class="herbal-field"><label for="herbal-${name}">${label}</label><div class="herbal-stepper" data-component="WmStepper"><button type="button" data-herbal-step="-1" aria-label="减少${label}">−</button><input id="herbal-${name}" name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}" aria-label="${label}"><button type="button" data-herbal-step="1" aria-label="增加${label}">＋</button></div></div>`;
 dialog.innerHTML=`${WmNavBar({title:'中药开具',backAttribute:'data-herbal-cancel'})}<div class="herbal-body"><section class="herbal-card">${optionField('药房','department',true)}<div class="herbal-field"><span>时间</span><input type="hidden" name="issuedAt"><button type="button" data-herbal-time></button></div>${optionField('用法','route',true)}${optionField('频次','frequency',true)}${numberField('付数','herbalPacks',1,1,99)}${numberField('天数','days',1,1,365)}<div class="herbal-field"><span>代煎 / 外配</span><div class="herbal-checks"><label>${WmCheckbox({attributes:'name="decoct"',label:'代煎'})}代煎</label><label>${WmCheckbox({attributes:'name="external"',label:'外配'})}外配</label></div></div><label class="herbal-field herbal-textarea"><span>整方嘱托</span><textarea name="note" maxlength="200" rows="2" placeholder="请输入整方嘱托（选填）"></textarea><small data-note-counter="note">0/200</small></label></section><div class="herbal-search-toolbar">${WmSearchField({attributes:'data-herbal-search',placeholder:'检索药材名称',label:'检索药材'})}<div class="herbal-reference-actions">${WmButton({label:'引用历史',action:'data-herbal-reference="history"'})}${WmButton({label:'引用模板',action:'data-herbal-reference="template"'})}</div></div><div class="herbal-results"></div><section class="herbal-card"><h3 data-herbal-product>请选择药材</h3><div class="herbal-field"><span>规格</span><span data-herbal-spec>—</span></div>${numberField('剂量','dose',0,0,9999)}${optionField('单位','unit',true)}<label class="herbal-field herbal-textarea"><span>单味嘱托</span><textarea name="herbNote" maxlength="200" rows="2" placeholder="请输入单味嘱托，如先煎、后下（选填）"></textarea><small data-note-counter="herbNote">0/200</small></label>${WmButton({label:'＋ 添加到处方',action:'data-herbal-add',variant:'primary'})}</section><section class="herbal-card" hidden><h3>处方药材</h3><div data-herbal-list></div></section></div><footer>${WmButton({label:'已添加（0）',action:'data-herbal-staged',variant:'text'})}${WmButton({label:'取消',action:'data-herbal-cancel'})}${WmButton({label:'录入',action:'data-herbal-save',variant:'primary'})}</footer>`;
 const input=name=>dialog.querySelector(`[name="${name}"]`);
 input('issuedAt').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T');
 const timeButton=dialog.querySelector('[data-herbal-time]');
 const showTime=()=>timeButton.textContent=input('issuedAt').value.replace('T',' ');
 showTime();input('issuedAt').addEventListener('change',showTime);
 let unit='';
 const syncFields=()=>{for(const name of ['herbalPacks','days','note'])input(name).value=prescription[name];for(const name of ['decoct','external'])input(name).checked=prescription[name];for(const name of ['department','route','frequency'])dialog.querySelector(`[data-herbal-picker="${name}"]`).textContent=prescription[name]||'请选择';};
 syncFields();
 const updateControls=()=>{dialog.querySelectorAll('.herbal-stepper').forEach(box=>{const field=box.querySelector('input');box.querySelector('[data-herbal-step="-1"]').disabled=Number(field.value)<=Number(field.min);box.querySelector('[data-herbal-step="1"]').disabled=Number(field.value)>=Number(field.max);});dialog.querySelectorAll('[data-herbal-picker]').forEach(b=>b.classList.toggle('is-placeholder',b.textContent==='请选择'));dialog.querySelectorAll('[data-note-counter]').forEach(c=>c.textContent=input(c.dataset.noteCounter).value.length+'/200');};
 dialog.addEventListener('input',updateControls);
 const basketIcon=count=>`<span class="order-basket-icon" aria-hidden="true"><svg class="wm-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5Z"/><path d="M14 3v5h5M8 12h8m-8 4h6"/></svg>${count?`<b class="order-basket-badge">${count}</b>`:''}</span>`;
 const list=()=>{updateControls();
  const basket=dialog.querySelector('[data-herbal-staged]');basket.classList.add('order-cart-trigger');basket.innerHTML=basketIcon(herbs.length);basket.setAttribute('aria-label','查看待开立药材，'+herbs.length+'项');basket.setAttribute('aria-haspopup','dialog');const container=dialog.querySelector('[data-herbal-list]');container.replaceChildren();
  if(!herbs.length){container.innerHTML=WmEmpty({text:'暂无处方药材'});return;}
  herbs.forEach((herb,index)=>{
   const row=document.createElement('div');row.className='herbal-list-row';
   const edit=document.createElement('button');edit.type='button';edit.dataset.herbalEdit=index;edit.textContent=`${herb.name} · ${herb.dose}${herb.unit}${herb.note?' · '+herb.note:''}`;
   const remove=document.createElement('button');remove.type='button';remove.dataset.herbalRemove=index;remove.textContent='移除';row.append(edit,remove);container.append(row);
  });
 };
 const load=(item,index=-1)=>{
  product=item;editing=index;unit=item.unit||'g';input('dose').value=item.dose||0;input('herbNote').value=item.note||'';
  dialog.querySelector('[data-herbal-product]').textContent=item.name;dialog.querySelector('[data-herbal-spec]').textContent=item.spec||'饮片';dialog.querySelector('[data-herbal-picker="unit"]').textContent=unit;dialog.querySelector('[data-herbal-add]').textContent=index<0?'＋ 添加到处方':'更新药材';
 };
 dialog.addEventListener('input',event=>{
  updateControls();if(!event.target.matches('[data-herbal-search]'))return;
  const results=dialog.querySelector('.herbal-results');results.replaceChildren();
  const query=event.target.value.trim();if(!query)return;
  products.filter(item=>item.name.includes(query)).forEach(item=>{const button=document.createElement('button');button.type='button';button.textContent=item.name+' '+item.spec;button.onclick=()=>{load(item);results.replaceChildren();};results.append(button);});
 });
 dialog.addEventListener('click',async event=>{
  if(event.target.closest('dialog')!==dialog)return;
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-herbal-staged')){
 const popup=WmBottomPopup({title:'已添加药材',className:'herbal-staged-popup herbal-standard-popup',parent:dialog});
 const draw=()=>{popup.innerHTML=WmPopupHeader({title:'已添加药材（'+herbs.length+'）',actions:WmButton({label:'清空',action:'data-herbal-clear',variant:'text'})+WmButton({label:'关闭',action:'data-staged-close',variant:'text'})})+herbs.map((h,i)=>`<div class="herbal-staged-row"><div><strong>${h.name}</strong><p>${h.spec||'饮片'} · ${h.dose}${h.unit}${h.note?' · '+h.note:''}</p></div>${WmButton({label:'修改',action:`data-staged-edit="${i}"`,variant:'text'})}${WmButton({label:'移除',action:`data-staged-remove="${i}"`,variant:'text'})}</div>`).join('')+(herbs.length?'':WmEmpty({text:'暂无已添加药材'}));};
 popup.onclick=async e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-staged-close'))popup.close();if(b.dataset.stagedEdit!==undefined){load(herbs[Number(b.dataset.stagedEdit)],Number(b.dataset.stagedEdit));popup.close();dialog.querySelector('[data-herbal-product]').scrollIntoView({block:'center'});}if(b.dataset.stagedRemove!==undefined){herbs.splice(Number(b.dataset.stagedRemove),1);editing=-1;product=null;list();draw();}if(b.hasAttribute('data-herbal-clear')&&herbs.length&&await WmConfirm({title:'清空药材',message:'确认清空已添加的药材？',confirmText:'清空'})){herbs.splice(0);editing=-1;product=null;list();draw();}};
 popup.onclose=()=>popup.remove();draw();popup.showModal();return;
 }
 if(button.dataset.herbalReference){
   const source=button.dataset.herbalReference, isHistory=source==='history';
   let scope='个人',query='',active=0;const staged=new Map();
   const demoTemplates=()=>Array.from({length:3},(_,i)=>({name:scope+'草药模板 '+(i+1)+'（模拟）',herbs:products.slice(i,i+3).map(h=>({...h,dose:h.dose||10,unit:h.unit||'g',note:'模拟药材'}))}));
   const choices=()=>isHistory?history:demoTemplates();
   const popup=WmBottomPopup({title:isHistory?'引用草药历史':'引用草药模板',className:'order-reference-popup order-template-popup herbal-reference-workspace',parent:dialog});
   const draw=()=>{const groups=choices().map((item,index)=>({item,index})).filter(v=>!query||(v.item.name||'').includes(query));if(!groups.some(v=>v.index===active))active=groups[0]?.index??-1;const selected=choices()[active];
    popup.innerHTML=WmNavBar({title:isHistory?'引用草药历史':'引用模板',backAttribute:'data-reference-close'})+
    (isHistory?'':`<div class="order-reference-toolbar herbal-cite-toolbar">${WmSearchField({attributes:'data-herbal-template-search',value:query,placeholder:'请输入模板名称'})}${WmTabs({items:['个人','科室'],value:scope,action:'data-herbal-scope',label:'模板范围',className:'order-kind-tabs'})}</div>`)+
    `<div class="herbal-cite-body">${WmCategoryNav({items:groups.map(({item})=>isHistory?(item.time||item.name||'草药包'):item.name),value:isHistory?(selected?.time||selected?.name||'草药包'):selected?.name,attribute:'data-herbal-group-name',label:isHistory?'历史草药包':'模板分类'})}<section class="order-template-detail"><header class="order-template-heading"><strong>处方明细</strong>${WmButton({label:'引用全部',action:'data-cite-all data-herbal-cite-all '+(!selected?.herbs?.length?'disabled':''),variant:'outline'})}</header>${(selected?.herbs||[]).map((h,i)=>{const key=scope+':'+active+':'+i;return `<article class="order-cite-card" data-component="WmCell"><div class="order-reference-medication"><strong>${escapeField(h.name)} ${escapeField(h.spec||'饮片')}</strong><p>${escapeField([h.dose+(h.unit||'g'),h.note].filter(Boolean).join(' · '))}</p></div>${WmButton({label:staged.has(key)?'已引用':'引用',action:`data-cite-index="${i}" data-herbal-cite="${i}" ${staged.has(key)?'disabled':''}`,variant:'outline'})}</article>`;}).join('')||WmEmpty({text:'暂无药材明细'})}</section></div><footer><button type="button" data-herbal-cited>已引用 ${staged.size} 项</button>${WmButton({label:'录入',action:'data-herbal-cite-done '+(!staged.size?'disabled':''),variant:'primary'})}</footer>`;
   };
   popup.addEventListener('input',e=>{if(!e.target.matches('[data-herbal-template-search]'))return;query=e.target.value;draw();const field=popup.querySelector('[data-herbal-template-search]');field.focus();field.setSelectionRange(query.length,query.length);});
   popup.onclick=e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-reference-close'))popup.close();if(b.dataset.herbalScope){scope=b.dataset.herbalScope;active=0;draw();}if(b.dataset.herbalGroupName!==undefined){active=choices().findIndex(item=>(isHistory?(item.time||item.name||'草药包'):item.name)===b.dataset.herbalGroupName);draw();}if(b.hasAttribute('data-herbal-cite-all')||b.dataset.herbalCite!==undefined){(choices()[active]?.herbs||[]).forEach((h,i)=>{if(b.hasAttribute('data-herbal-cite-all')||i===Number(b.dataset.herbalCite))staged.set(scope+':'+active+':'+i,{...h});});draw();}if(b.hasAttribute('data-herbal-cited')){const preview=WmBottomPopup({title:'已引用药材',className:'herbal-standard-popup',parent:popup});preview.innerHTML=WmPopupHeader({title:'已引用药材',actions:WmButton({label:'关闭',action:'data-preview-close',variant:'text'})})+'<div class="herbal-popup-content">'+[...staged.values()].map(h=>'<p>'+escapeField(h.name)+' · '+escapeField(h.dose+(h.unit||'g'))+'</p>').join('')+'</div>';preview.onclick=event=>{event.stopPropagation();if(event.target.closest('[data-preview-close]'))preview.close();};preview.onclose=()=>preview.remove();preview.showModal();}if(b.hasAttribute('data-herbal-cite-done')&&staged.size){herbs.push(...[...staged.values()].map(h=>({...h})));product=null;editing=-1;list();popup.close();notify('已引用 '+staged.size+' 味药材');}};
   popup.onclose=()=>popup.remove();draw();popup.showModal();return;
  }

  if(button.hasAttribute('data-herbal-cancel')){if(herbs.length&&!await WmConfirm({title:'退出中药开具',message:'处方尚未录入，确认退出？',confirmText:'退出'}))return;dialog.close();}
  if(button.hasAttribute('data-herbal-time'))openDatetimePicker(input('issuedAt'),{title:'选择开具时间'});
  if(button.dataset.herbalPicker){
   const field=button.dataset.herbalPicker;
   const options={department:['代配中药房','代煎中药房','中药房','延伸药房','中药房(代煎）'],route:['舌下用药','研粉','雾化吸入','外洗','口服','煎服'],frequency:['QD','BID','TID','PRN','QN'],unit:['g','克','袋']}[field];
   WmPicker({title:'请选择'+({department:'药房',route:'用法',frequency:'频次',unit:'单位'}[field]),options:options.map(value=>({label:value,value})),value:field==='unit'?unit:prescription[field],parent:dialog,onConfirm:value=>{if(field==='unit')unit=value;else prescription[field]=value;button.textContent=value;updateControls();}});
  }
  if(button.dataset.herbalStep){const field=button.parentElement.querySelector('input');field.value=Math.max(Number(field.min),Math.min(Number(field.max),Number(field.value)+Number(button.dataset.herbalStep)));updateControls();}
  if(button.hasAttribute('data-herbal-add')){
   const dose=Number(input('dose').value);if(!product||!unit||!Number.isFinite(dose)||dose<=0||dose>9999){notify('请选择药材、单位并填写有效剂量');return;}
   const item={...product,dose,unit,note:input('herbNote').value.trim()};
   if(editing<0)herbs.push(item);else herbs[editing]=item;
   product=null;editing=-1;input('dose').value=0;input('herbNote').value='';dialog.querySelector('[data-herbal-product]').textContent='请选择药材';dialog.querySelector('[data-herbal-add]').textContent='＋ 添加到处方';list();
  }
  if(button.dataset.herbalEdit!==undefined){load(herbs[Number(button.dataset.herbalEdit)],Number(button.dataset.herbalEdit));updateControls();}
  if(button.dataset.herbalRemove!==undefined){herbs.splice(Number(button.dataset.herbalRemove),1);product=null;editing=-1;list();}
  if(button.hasAttribute('data-herbal-save')){
   for(const field of ['herbalPacks','days'])prescription[field]=Number(input(field).value);
   if(!prescription.department||!prescription.route||!prescription.frequency||!herbs.length||!Number.isInteger(prescription.herbalPacks)||prescription.herbalPacks<1||prescription.herbalPacks>99||!Number.isInteger(prescription.days)||prescription.days<1||prescription.days>365){notify('请完整填写药房、用法、频次、付数、天数并添加药材');return;}
   const result={...prescription,note:input('note').value.trim(),decoct:input('decoct').checked,external:input('external').checked,issuedAt:input('issuedAt').value,herbs:herbs.map(item=>({...item}))};
   if(onSave(result)!==false)dialog.close();
  }
 });
 dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);list();dialog.showModal();
}
