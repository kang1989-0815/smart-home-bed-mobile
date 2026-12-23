import {renderLabReportDetails} from './lab-report.js?v=20261223-emr-reference-disabled';
import {bedRecords,activeBed} from './bed-history.js?v=20261211-navigation-refresh';
import {WmDropdownIcon,WmEmpty,WmTag,WmNavBar,WmPicker,WmPickerTrigger,WmBottomPopup,WmPopupHeader,WmButton,WmTabBar,WmSearchField,WmCheckbox,WmSidebar,escapeField as esc} from './mobile-form.js?v=20261222-sidebar-full-text';
const templates=[{name:'一般情况',scope:'个人',body:'神志清楚，精神可，饮食及睡眠情况待评估。',keys:'ybqk yibanqingkuang'},{name:'随访记录',scope:'个人',body:'本次随访症状：\n用药情况：\n健康指导：\n下次随访计划：',keys:'sfjl suifangjilu'},{name:'居家护理指导',scope:'科室',body:'指导患者及家属观察病情变化，遵医嘱用药，做好居家安全防护，按计划复诊。',keys:'jjhlzd jujiahulizhidao'}];
// 模拟段落模板，仅用于本地界面与交互演示。
templates.push(...[
 ['主诉记录','个人','主要不适：____。持续时间：____。本次就诊诉求：____。','zsjl zhusu'],
 ['症状随访','个人','本次症状变化：____。伴随症状：____。日常活动受影响情况：____。','zzsf zhengzhuang'],
 ['用药核对','个人','现用药品及剂量：____。实际用法：____。漏服及不适情况：____。已核对处方与实际用药。','yyhd yongyao'],
 ['体格检查记录','个人','一般情况：____。心肺查体：____。腹部查体：____。四肢活动及水肿情况：____。','tgjc tige'],
 ['沟通记录','个人','沟通对象及关系：____。已说明的诊疗安排：____。患者及家属意见：____。','gtjl goutong'],
 ['复诊计划','个人','后续观察项目：____。复查安排：____。下次随访时间：____。','fzjh fuzhen'],
 ['建床评估','科室','主要诊断及病情：____。居家照护条件：____。家庭支持情况：____。拟定服务计划：____。','jcpg jianchuang'],
 ['护理交接','科室','当前护理重点：____。皮肤及管路情况：____。需持续观察事项：____。交接双方：____。','hljj huli'],
 ['康复评估','科室','活动能力：____。生活自理能力：____。康复目标：____。个体化训练安排：____。','kfpg kangfu'],
 ['营养评估','科室','饮食摄入：____。体重变化：____。吞咽情况：____。营养管理与随访安排：____。','yypg yingyang'],
 ['跌倒风险宣教','科室','已指导保持通道畅通、改善照明、穿防滑鞋；起身及转移时按需协助。个体风险及措施：____。','ddfx diedao'],
 ['皮肤护理指导','科室','皮肤评估结果：____。已指导保持皮肤清洁干燥、按计划变换体位并观察受压部位。后续安排：____。','pfhl pifu'],
 ['撤床交接','科室','本阶段服务情况：____。当前健康问题：____。后续就诊及照护安排：____。已向患者及家属完成交接。','ccjj chechuang']
].map(([name,scope,body,keys])=>({name,scope,body,keys})));
export function openEmrReference({mode,patient,sources}){
 const targets=[...document.querySelectorAll('.pd-word-editable')];if(!targets.length)return false;
 const target=targets.find(el=>el.dataset.lastFocused==='true')||targets[0],history=mode==='history',title=history?'引用历史':'引用段落';
 const periods=bedRecords(patient);let period=activeBed(patient).number,tab=history?'医嘱':'个人',query='',searchDraft='',expanded='',showFields=false,activeExam='',activeLab='';const selected=new Map(),fieldNames=['分类显示','医嘱内容','规格','总量','用量','用法','频次','嘱托'],pickedFields=new Set(['分类显示','医嘱内容','规格','用量']);
 const popup=WmBottomPopup({title,className:'emr-reference-sheet emr-reference-page'});
 const options=history?['医嘱','检验','检查','处方','体征','诊断']:['个人','科室'];
 const apply=text=>{target.textContent=[target.innerText.trim(),text].filter(Boolean).join('\n');target.dispatchEvent(new Event('input',{bubbles:true}));popup.close();target.focus();};
 const rows=()=>history?(sources[tab]||[]).filter(r=>r.bedNumber?r.bedNumber===period:period===activeBed(patient).number):templates.filter(t=>t.scope===tab).map(t=>({...t,id:t.scope+t.name,text:t.body,date:'',keys:t.keys}));
 const filtered=()=>rows().filter(r=>(r.name+' '+r.text+' '+(r.keys||'')).toLowerCase().includes(query.toLowerCase()));
 const key=r=>tab+':'+r.id;
 const update=()=>{if(!history)return;popup.querySelector('[data-ref-apply]').disabled=!selected.size;popup.querySelector('[data-ref-count]').textContent='已选 '+selected.size+' 条';const all=popup.querySelector('[data-ref-all]'),list=filtered();const categoryCount=popup.querySelector('[data-ref-category-count]');if(categoryCount)categoryCount.textContent='本类已选 '+list.filter(r=>selected.has(key(r))).length+'/'+list.length;if(all){all.checked=list.length>0&&list.every(r=>selected.has(key(r)));all.indeterminate=!all.checked&&list.some(r=>selected.has(key(r)));}};
 const format=entry=>{const {row:r,category}=entry;if(!['医嘱','处方'].includes(category))return r.text;const parts=[];if(pickedFields.has('分类显示'))parts.push(r.term?r.term+'医嘱':'医嘱');if(r.parts){for(const [field,value] of Object.entries(r.parts))if(pickedFields.has(field)&&value)parts.push(value);}else if(pickedFields.has('医嘱内容'))parts.push(r.text||r.name);return parts.join(' ');};
 const prescriptionItems=r=>(r.items||[]).map((item,index)=>({...item,id:String(r.id)+'/'+index,term:r.term||'',date:r.date}));
 const rxColumns=()=>fieldNames.filter(f=>f!=='分类显示'&&pickedFields.has(f));
 const renderSpecial=list=>{
  const host=popup.querySelector('.emr-reference-results');
  host.classList.toggle('is-examination',tab==='检查'||tab==='检验');
  if(tab==='检验'){
   if(!list.length){host.innerHTML=WmEmpty({text:'没有数据'});update();return true;}
   const current=list.find(r=>String(r.id)===activeLab)||list[0];activeLab=String(current.id);
   for(const [id,entry] of selected)if(entry.category==='检验')selected.delete(id);
   selected.set(key(current),{row:current,category:tab});
   host.innerHTML=`<section class="emr-exam-layout emr-lab-layout">${WmSidebar({items:list.map(r=>({value:String(r.id),label:r.date||'未记录时间',description:r.name})),value:activeLab,label:'检验历史记录',action:'data-ref-lab'})}<article class="emr-exam-detail emr-lab-detail" aria-label="检验报告详情"><h3>${esc(current.name)}</h3>${renderLabReportDetails(current)}</article></section>`;
   update();return true;
  }
  if(tab==='检查'){
   if(!list.length){host.innerHTML=WmEmpty({text:'没有数据'});update();return true;}
   const current=list.find(r=>String(r.id)===activeExam)||list[0];activeExam=String(current.id);
   for(const [id,entry] of selected)if(entry.category==='检查')selected.delete(id);
   selected.set(key(current),{row:current,category:tab});
   host.innerHTML=`<section class="emr-exam-layout">${WmSidebar({items:list.map(r=>({value:String(r.id),label:r.date||'未记录时间',description:r.name})),value:activeExam,label:'检查记录',action:'data-ref-exam'})}<article class="emr-exam-detail" aria-label="检查报告详情"><h3>检查所见</h3><p>${esc(current.findings||'暂无检查所见')}</p><h3>检查结论</h3><p>${esc(current.conclusion||'暂无检查结论')}</p><div class="emr-exam-doctor">报告医生：${esc(current.doctor||'未记录')}</div></article></section>`;
   update();return true;
  }
  if(tab!=='处方')return false;
  const columns=rxColumns();
  host.innerHTML=list.length?list.map(r=>{const items=prescriptionItems(r),open=expanded===String(r.id);return `<article class="emr-rx-card" data-component="WmCard"><button type="button" class="emr-rx-heading" data-ref-rx="${esc(r.id)}" aria-expanded="${open}"><span><time>${esc(r.date||'未记录时间')}</time><small>${esc([r.term?r.term+'医嘱':'',r.name,r.doctor].filter(Boolean).join(' · '))}</small><small>${esc(r.status||'未记录状态')} · ${Number.isFinite(Number(r.amount))?Number(r.amount).toFixed(2)+' 元':'金额未记录'}</small></span><span>${open?'收起':'展开'}</span></button>${open?(items.length?`<div class="emr-rx-table"><table><thead><tr><th><label>${WmCheckbox({attributes:`data-ref-rx-all="${esc(r.id)}"`,label:'全选'+r.name,checked:items.every(i=>selected.has('处方:'+i.id))})}</label></th>${columns.map(f=>'<th scope="col">'+esc(f)+'</th>').join('')}</tr></thead><tbody>${items.map(i=>`<tr><td><label>${WmCheckbox({attributes:`data-ref-rx-item="${esc(i.id)}"`,label:'选择'+i.name,checked:selected.has('处方:'+i.id)})}</label></td>${columns.map(f=>'<td>'+esc(i.parts?.[f]||'—')+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`:WmEmpty({text:'没有数据'})):''}</article>`;}).join('')+'<p class="emr-reference-end">没有更多了</p>':WmEmpty({text:'没有数据'});
  for(const box of host.querySelectorAll('[data-ref-rx-all]')){const items=prescriptionItems(list.find(r=>String(r.id)===box.dataset.refRxAll));box.indeterminate=!box.checked&&items.some(i=>selected.has('处方:'+i.id));}
  update();return true;
 };
 const renderRows=()=>{popup.querySelector('.emr-reference-results').classList.toggle('is-order-history',history&&tab==='医嘱');const list=filtered();if(history&&renderSpecial(list))return;popup.querySelector('.emr-reference-results').innerHTML=(history&&list.length?`<div class="emr-reference-selection" role="group" aria-label="当前类别批量选择"><label class="emr-reference-select-all">${WmCheckbox({attributes:'data-ref-all',label:'全选当前列表'})}<span>全选</span></label><span data-ref-category-count aria-live="polite"></span></div>`:'')+(list.length?list.map(r=>`<article class="emr-reference-card" data-component="WmCard">${history?`<label>${WmCheckbox({attributes:`data-ref-pick="${esc(r.id)}"`,label:'选择'+r.name,checked:selected.has(key(r))})}<span><strong>${esc(r.name)}</strong><small>${esc([r.date,r.term?r.term+'医嘱':''].filter(Boolean).join(' · '))}</small></span></label>`:`<button class="emr-template-name" data-ref-preview="${esc(r.id)}" aria-expanded="${expanded===r.id}">${esc(r.name)}</button>${WmTag({text:tab,tone:tab==='个人'?'personal':'department'})}${WmButton({label:'引用',action:`data-ref-single="${esc(r.id)}"`,variant:'primary'})}`}${history?'':expanded===r.id?'<p>'+esc(r.text)+'</p>':''}</article>`).join('')+`<p class="emr-reference-end">没有更多了${history?'':' · 共 '+list.length+' 个模板'}</p>`:WmEmpty({text:'数据为空'}));update();};
 const draw=()=>{popup.innerHTML=WmNavBar({title,backAttribute:'data-ref-close',backLabel:'返回文书'})+`<div class="emr-reference-controls">${history?`<div class="emr-reference-period">${WmPickerTrigger({label:(periods.find(r=>r.number===period)?.date||'')+' ～',action:'data-ref-period'})}</div>`:WmSearchField({attributes:'data-ref-search',value:searchDraft,placeholder:'请输入模板名称/拼音',label:'搜索段落模板'})}${WmTabBar({items:options,value:tab,action:'data-ref-tab',label:history?'历史类别':'段落范围',className:'patient-tabs emr-reference-tabs',disabledItems:history?['体征','诊断']:[]})}</div>${history?`<section class="emr-reference-fields" data-component="WmCard"><button data-ref-fields aria-expanded="${showFields}"><span>引用字段</span><span class="emr-fields-toggle">${showFields?'收起':'展开'}${WmDropdownIcon()}</span></button>${showFields?'<div class="emr-field-checkboxes" role="group" aria-label="引用字段">'+fieldNames.map(f=>'<label>'+WmCheckbox({attributes:'data-ref-field="'+f+'"',label:f,checked:pickedFields.has(f)})+'<span>'+esc(f)+'</span></label>').join('')+'</div>':''}</section>`:''}<div class="emr-reference-results ${history?'is-history':''}"></div>${history?`<footer><span data-ref-count>已选 ${selected.size} 条</span>${WmButton({label:'文本引用',action:'data-ref-apply '+(!selected.size?'disabled':''),variant:'primary'})}</footer>`:''}`;renderRows();};
 popup.oninput=e=>{if(e.target.matches('[data-ref-search]')){searchDraft=e.target.value;query=searchDraft.trim();renderRows();}};
 popup.onkeydown=e=>{if(e.target.matches('[data-ref-search]')&&e.key==='Enter'){e.preventDefault();query=searchDraft.trim();renderRows();e.target.blur();}};
 popup.onchange=e=>{
 if(e.target.matches('[data-ref-rx-item],[data-ref-rx-all]')){const allItems=rows().flatMap(prescriptionItems),items=e.target.hasAttribute('data-ref-rx-item')?allItems.filter(i=>i.id===e.target.dataset.refRxItem):prescriptionItems(rows().find(r=>String(r.id)===e.target.dataset.refRxAll));for(const i of items)e.target.checked?selected.set('处方:'+i.id,{row:i,category:'处方'}):selected.delete('处方:'+i.id);renderRows();}
 if(e.target.matches('[data-ref-pick]')){const r=rows().find(r=>String(r.id)===e.target.dataset.refPick);if(!r)return;e.target.checked?selected.set(key(r),{row:r,category:tab}):selected.delete(key(r));update();}if(e.target.matches('[data-ref-all]')){filtered().forEach(r=>e.target.checked?selected.set(key(r),{row:r,category:tab}):selected.delete(key(r)));renderRows();}if(e.target.matches('[data-ref-field]')){e.target.checked?pickedFields.add(e.target.dataset.refField):pickedFields.delete(e.target.dataset.refField);renderRows();}};
 popup.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.refLab){activeLab=b.dataset.refLab;renderRows();}if(b.dataset.refExam){activeExam=b.dataset.refExam;renderRows();}if(b.dataset.refRx){expanded=expanded===b.dataset.refRx?'':b.dataset.refRx;renderRows();}if(b.hasAttribute('data-ref-close'))popup.close();if(b.hasAttribute('data-ref-period'))WmPicker({title:'选择历史建床',options:periods.map(r=>({label:r.date+' · 第'+r.count+'次建床',value:r.number})),value:period,parent:popup,onConfirm:value=>{period=value;activeExam='';activeLab='';expanded='';selected.clear();draw();}});if(b.dataset.refTab){selected.clear();activeExam='';activeLab='';tab=b.dataset.refTab;query='';searchDraft='';expanded='';draw();}if(b.hasAttribute('data-ref-fields')){showFields=!showFields;draw();}if(b.dataset.refPreview){expanded=expanded===b.dataset.refPreview?'':b.dataset.refPreview;renderRows();}if(b.dataset.refSingle){const r=rows().find(r=>String(r.id)===b.dataset.refSingle);if(r)apply(r.text);}if(b.hasAttribute('data-ref-apply')&&selected.size){const text=[...selected.values()].map(format).filter(Boolean).join('\n');if(text)apply(text);else{let error=popup.querySelector('[data-ref-error]');if(!error){error=document.createElement('p');error.dataset.refError='';error.setAttribute('role','alert');popup.querySelector('.emr-reference-fields').append(error);}error.textContent='请选择需要引用的内容字段';}}};
 popup.onclose=()=>popup.remove();draw();popup.showModal();return true;
}
document.addEventListener('focusin',event=>{if(!event.target.matches('.pd-word-editable'))return;document.querySelectorAll('.pd-word-editable').forEach(el=>{el.dataset.lastFocused=String(el===event.target);});});
