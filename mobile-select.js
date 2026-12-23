import { WmDropdownIcon } from './mobile-icons.js?v=20261214-booking-icons';
import { escapeField as esc } from './mobile-form.js?v=20261218-welcome-selected';
// Project component based on Win Mobile Picker/Popup patterns.
export function WmSelectTrigger({label,value,attributes='',expanded=false}){
 return `<div class="wm-select-field"><button type="button" class="wm-select-trigger sc-filter-select" data-component="WmSelect" aria-label="${esc(label)}：${esc(value)}" aria-haspopup="dialog" aria-expanded="${expanded}" ${attributes}><span class="wm-select-copy ${value?'':'is-placeholder'}">${esc(value||'请选择'+label)}</span>${WmDropdownIcon()}</button></div>`;
}

export function openWmPicker({title,value,options,onConfirm,onClose}){
 const dialog=document.createElement('dialog');dialog.className='wm-single-picker';dialog.dataset.component='WmPicker';dialog.setAttribute('aria-label',title);
 let selected=options.includes(value)?value:options[0],timer;
 dialog.innerHTML=`<header><button type="button" data-picker-cancel>取消</button><h2>${esc(title)}</h2><button type="button" data-picker-confirm>确定</button></header><div class="wm-picker-window"><div class="wm-picker-highlight" aria-hidden="true"></div><div class="wm-picker-wheel" role="listbox" aria-label="${esc(title)}" tabindex="0">${options.map((v,i)=>`<button type="button" id="wm-picker-option-${i}" role="option" tabindex="-1" aria-selected="${v===selected}">${esc(v)}</button>`).join('')}</div></div>`;
 const wheel=dialog.querySelector('.wm-picker-wheel'),buttons=[...wheel.children];
 function choose(index){index=Math.max(0,Math.min(options.length-1,index));selected=options[index];buttons.forEach((b,i)=>b.setAttribute('aria-selected',String(i===index)));wheel.setAttribute('aria-activedescendant',buttons[index].id);}
 function settle(){choose(Math.round(wheel.scrollTop/44));}
 wheel.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(settle,100);});
 wheel.addEventListener('click',e=>{const index=buttons.indexOf(e.target.closest('button'));if(index>=0){wheel.scrollTop=index*44;choose(index);}});
 wheel.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const i=options.indexOf(selected);choose(e.key==='Home'?0:e.key==='End'?options.length-1:i+(e.key==='ArrowDown'?1:-1));wheel.scrollTop=options.indexOf(selected)*44;});
 dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-picker-cancel]'))dialog.close('cancel');if(e.target.closest('[data-picker-confirm]')){clearTimeout(timer);settle();dialog.close('confirm');}});
 dialog.addEventListener('close',()=>{clearTimeout(timer);const confirmed=dialog.returnValue==='confirm';dialog.remove();onClose?.();if(confirmed)onConfirm(selected);},{once:true});
 document.body.append(dialog);dialog.showModal();wheel.scrollTop=options.indexOf(selected)*44;choose(options.indexOf(selected));wheel.focus();
}
