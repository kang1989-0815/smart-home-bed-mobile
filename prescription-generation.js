import {WmNavBar,WmButton,WmPicker,WmSearchField,WmStepperField,WmPickerField,updateStepper,escapeField as esc} from './mobile-form.js?v=20261223-emr-reference-disabled';
import {openDatetimePicker} from './datetime-picker.js?v=20261211-navigation-refresh';
import {getPatientDiagnoses} from './patient-records.js?v=20261211-navigation-refresh';

// 本地演示：预览和确认阶段不改写原医嘱，确认成功后由调用方提交。
export function openPrescriptionGeneration({context,groups,onConfirm}){
 const patient={...context.patient};
 const drafts=groups.map(group=>({...group,date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T'),diagnosis:group.diagnosis||'',items:group.items.map(item=>({...item}))}));
 const dialog=document.createElement('dialog');dialog.className='order-create prescription-generation';dialog.dataset.component='WmPopup';dialog.setAttribute('aria-label','生成处方');
 const stepper=(label,key,value,index,itemIndex,max,unit='')=>WmStepperField({label,name:key,id:`rx-${index}-${itemIndex}-${key}`,min:1,max,step:1,unit,initial:value,value,required:false,inputLabel:`处方${index+1}项目${itemIndex+1}${label}`,attributes:`data-group="${index}" data-item="${itemIndex}"`});
 dialog.innerHTML=WmNavBar({title:'生成处方',backAttribute:'data-rx-generation-cancel'})+`<form class="rx-generation-body">${drafts.map((group,g)=>`<section class="rx-generation-card"><h3>处方${g+1}<small>${esc(group.title)}</small></h3>${WmPickerField({label:'处方时间',value:group.date.replace('T',' '),action:`data-rx-date-open="${g}" aria-label="选择处方${g+1}时间"`,className:'rx-generation-field'})}<input type="hidden" data-rx-date="${g}" value="${esc(group.date)}">${WmPickerField({label:'诊断',value:group.diagnosis,action:`data-rx-diagnosis="${g}" aria-label="选择处方${g+1}诊断"`,required:true,className:'rx-generation-field'})}${group.items.map((item,i)=>`<article class="rx-generation-item"><strong>${esc(item.name)}</strong><p>${esc(item.summary||'')}</p><p>${esc(item.doctor||'')} ${esc(item.time||'')}</p><div class="rx-generation-quantities">${item.days!==undefined?stepper('天数','days',item.days,g,i,365,'天'):''}${item.editQuantity===false?'':stepper(item.quantityLabel||'总量','quantity',item.quantity,g,i,9999,item.unit||'次')}</div></article>`).join('')}</section>`).join('')}<p class="rx-generation-error" role="alert" hidden></p></form><footer>${WmButton({label:'取消',action:'data-rx-generation-cancel',variant:'outline'})}${WmButton({label:'确定',action:'data-rx-generation-confirm',variant:'primary'})}</footer>`;
 dialog.querySelector('form').onsubmit=event=>{event.preventDefault();dialog.querySelector('[data-rx-generation-confirm]').click();};
 dialog.querySelectorAll('.wm-stepper input').forEach(updateStepper);
 const error=message=>{const el=dialog.querySelector('[role="alert"]');el.hidden=false;el.textContent=message;el.scrollIntoView({block:'nearest'});};
 let saving=false;
 const sync=input=>{const value=Number(input.value);drafts[Number(input.dataset.group)].items[Number(input.dataset.item)][input.name]=value;};
 dialog.oninput=event=>{if(event.target.matches('input[type="number"]')){updateStepper(event.target);sync(event.target);}};
 dialog.onclick=async event=>{
  const button=event.target.closest('button');if(!button)return;event.stopPropagation();
  if(button.hasAttribute('data-rx-generation-cancel')){if(!saving)dialog.close();return;}
  if(button.dataset.stepperDelta){const input=button.closest('.wm-stepper').querySelector('input');input.value=String(Math.max(Number(input.min),Math.min(Number(input.max),(Number(input.value)||1)+Number(button.dataset.stepperDelta))));updateStepper(input);sync(input);return;}
  if(button.dataset.rxDateOpen!==undefined){const index=Number(button.dataset.rxDateOpen),input=dialog.querySelector(`[data-rx-date="${index}"]`);input.onchange=()=>{drafts[index].date=input.value;button.querySelector('[data-picker-label]').textContent=input.value.replace('T',' ');};openDatetimePicker(input,{title:'选择处方时间'});return;}
  if(button.dataset.rxDiagnosis!==undefined){const index=Number(button.dataset.rxDiagnosis);const names=[...new Set(getPatientDiagnoses({ ...context,patient }).map(row=>row.name))];if(!names.length){context.notify('当前患者暂无诊断，请先在诊断页录入');return;}
   const picker=WmPicker({title:'请选择诊断',options:names.map(name=>({label:name,value:name})),value:drafts[index].diagnosis,parent:dialog,onConfirm:value=>{drafts[index].diagnosis=value;button.querySelector('[data-picker-label]').textContent=value;button.classList.remove('is-placeholder');}});
   const list=picker.querySelector('.wm-order-options');list.insertAdjacentHTML('beforebegin',WmSearchField({attributes:'data-rx-diagnosis-search',placeholder:'搜索名称 / 编码',label:'搜索诊断'}));picker.addEventListener('input',e=>{if(!e.target.matches('[data-rx-diagnosis-search]'))return;picker.querySelectorAll('[data-picker-index]').forEach(option=>option.hidden=!names[Number(option.dataset.pickerIndex)].includes(e.target.value.trim()));});return;
  }
  if(!button.hasAttribute('data-rx-generation-confirm')||saving)return;
  if(String(context.patient.id||context.patient.number)!==String(patient.id||patient.number)){error('当前患者已切换，请退出后重新生成');return;}
  if(!dialog.querySelector('form').reportValidity())return;
  dialog.querySelectorAll('input[type="number"]').forEach(sync);
  if(drafts.some(group=>!group.diagnosis||!Number.isFinite(Date.parse(group.date)))){error('请选择每张处方的诊断，并核对处方时间');return;}
  if(drafts.some(group=>group.items.some(item=>(item.days!==undefined&&(!Number.isInteger(item.days)||item.days<1||item.days>365))||(item.editQuantity!==false&&(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>9999))))){error('天数和总量须为范围内的正整数');return;}
  saving=true;button.disabled=true;
  try{if(await onConfirm(drafts)!==false)dialog.close();}catch{error('生成失败，请重试');}finally{saving=false;button.disabled=false;}
 };
 dialog.addEventListener('cancel',event=>{event.preventDefault();if(!saving)dialog.close();});dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();return dialog;
}

// 两份本地数据一起提交；发生错误时尽量恢复原值。
export function savePrescriptionBatch({rxKey,stateKey,entries,state}){
 const oldRx=localStorage.getItem(rxKey),oldState=localStorage.getItem(stateKey);
 const existing=JSON.parse(oldRx||'[]');
 const duplicate=entries.some(entry=>existing.some(rx=>entry.applicationId?rx.applicationId===entry.applicationId:(rx.orderIds||[rx.orderId]).some(id=>(entry.orderIds||[entry.orderId]).includes(id))));
 if(duplicate)throw new Error('处方已生成，请刷新后查看');
 try{localStorage.setItem(rxKey,JSON.stringify([...existing,...entries]));localStorage.setItem(stateKey,JSON.stringify(state));}
 catch(error){try{oldRx===null?localStorage.removeItem(rxKey):localStorage.setItem(rxKey,oldRx);oldState===null?localStorage.removeItem(stateKey):localStorage.setItem(stateKey,oldState);}catch{}throw error;}
}
