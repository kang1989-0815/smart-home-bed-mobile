import { escapeField as esc } from './mobile-form.js?v=20261218-welcome-selected';
import { WmDropdownIcon } from './mobile-icons.js?v=20261214-personnel-select';
// Shared project component for the Win Mobile personnel selector, not an npm API.
export const defaultPersonnel=['李医生','王医生','陈医生','张护士','陈护士'];
export function WmPersonnelTrigger({value=[],attributes=''}){
 return `<button type="button" class="booking-person-trigger wm-personnel-trigger" data-component="WmSelect" aria-haspopup="dialog" aria-expanded="false" ${attributes}><span class="${value.length?'':'is-placeholder'}" data-personnel-display>${value.length?value.map((name,index)=>esc(name)+(index===0?'（主）':'')).join('、'):'请选择医生／护士'}</span>${WmDropdownIcon()}</button>`;
}
export function openPersonnelPicker({value=[],names=defaultPersonnel,onConfirm,onClose}={}){
 const trigger=document.activeElement,available=[...new Set([...names,...value])];let selected=[...value];
 const dialog=document.createElement('dialog');dialog.className='wm-personnel-picker';dialog.dataset.component='WmPopup';dialog.setAttribute('aria-label','选择上门人员');
 dialog.innerHTML=`<header><button type="button" data-personnel-cancel>取消</button><h2>选择上门人员</h2><button type="button" data-personnel-confirm>确定</button></header><p>首位选中人员为主上门人员</p><div class="wm-personnel-options" data-component="WmCheckboxGroup">${['医生','护士'].map(role=>`<section><h3>${role}</h3>${available.filter(name=>role==='护士'?name.includes('护士'):!name.includes('护士')).map(name=>`<label data-component="WmCheckbox"><input type="checkbox" value="${esc(name)}" ${selected.includes(name)?'checked':''}><span>${esc(name)}</span><small data-personnel-main="${esc(name)}" ${selected[0]===name?'':'hidden'}>主上门人员</small></label>`).join('')}</section>`).join('')}</div>`;
 dialog.addEventListener('change',event=>{if(!event.target.matches('input[type=checkbox]'))return;const name=event.target.value;selected=event.target.checked?[...selected.filter(item=>item!==name),name]:selected.filter(item=>item!==name);dialog.querySelectorAll('[data-personnel-main]').forEach(el=>el.hidden=el.dataset.personnelMain!==selected[0]);});
 dialog.addEventListener('click',event=>{if(event.target.closest('[data-personnel-cancel]'))dialog.close();if(event.target.closest('[data-personnel-confirm]')){dialog.close();onConfirm?.([...selected]);}});
 dialog.addEventListener('close',()=>{trigger?.setAttribute('aria-expanded','false');onClose?.();dialog.remove();trigger?.focus();});
 document.body.append(dialog);trigger?.setAttribute('aria-expanded','true');dialog.showModal();
 return dialog;
}
