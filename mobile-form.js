// WinDesign Mobile Form / Cell / Input 本地实现，非官方npm API。
export const escapeField=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function WmReadOnlyField(label,value){return `<div class="info-row wm-form-cell" data-component="WmCell" data-readonly="true"><dt>${escapeField(label)}</dt><dd>${escapeField(value)}</dd></div>`;}
export function WmInputField({label,name,type='text',value='',autocomplete='',required=false,errorId='',placeholder='',maxlength,className=''}){return `<label class="wm-input-field ${escapeField(className)}" data-component="WmInput"><span class="wm-field-label">${label}${required?'<span class="wm-required" aria-hidden="true">*</span>':''}</span><input class="wm-mobile-input" name="${name}" type="${type}" value="${escapeField(value)}" autocomplete="${autocomplete}" placeholder="${escapeField(placeholder)}" ${maxlength===undefined?'':`maxlength="${Number(maxlength)}"`} aria-label="${label}" ${required?'required':''} ${errorId?`aria-describedby="${errorId}"`:''}></label>`;}
export function WmTextareaField({label,id,name,value='',readonly=false,maxlength=200}){return `<div class="wm-textarea-field" data-component="WmInput"><label for="${id}" class="field-label">${label}</label><textarea class="wm-mobile-input" id="${id}" name="${name}" maxlength="${maxlength}" rows="5" placeholder="请写下您的服务体验和建议（选填）" ${readonly?'readonly':''}>${escapeField(value)}</textarea><div class="word-count"><span id="comment-length">${value.length}</span>/${maxlength}</div></div>`;}

// Win 移动端规范步进器，项目本地封装。
export function WmStepperField({label,name,min,max,step,unit,initial,id=`vital-${name}`,value,required=true,inputLabel=label,attributes=''}){
 return `<div class="clinical-field wm-stepper-field" data-component="WmStepper"><label class="wm-field-label" for="${escapeField(id)}">${escapeField(label)}${required?'<span class="wm-required"> *</span>':''}</label><div class="wm-stepper-with-unit"><div class="wm-stepper"><button type="button" data-stepper-delta="-1" aria-label="减少${escapeField(label)}">−</button><input class="wm-mobile-input" id="${escapeField(id)}" name="${name}" type="number" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" data-initial="${initial}" ${value===undefined?'':`value="${escapeField(value)}"`} ${required?'required':''} ${attributes} aria-label="${escapeField(inputLabel)}" placeholder="请输入"><button type="button" data-stepper-delta="1" aria-label="增加${escapeField(label)}">＋</button></div><small>${escapeField(unit)}</small></div></div>`;
}
export function updateStepper(input){const root=input.closest('.wm-stepper');if(!root)return;const empty=input.value==='';root.querySelector('[data-stepper-delta="-1"]').disabled=!empty&&Number(input.value)<=Number(input.min);root.querySelector('[data-stepper-delta="1"]').disabled=!empty&&Number(input.value)>=Number(input.max);}
export function initSteppers(){
 document.addEventListener('click',e=>{const button=e.target.closest('[data-stepper-delta]');if(!button)return;const input=button.closest('.wm-stepper').querySelector('input'),step=Number(input.step),base=input.value===''?Number(input.dataset.initial):Number(input.value)+Number(button.dataset.stepperDelta)*step;input.value=String(Number(Math.max(Number(input.min),Math.min(Number(input.max),base)).toFixed(step<1?1:0)));updateStepper(input);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});
 document.addEventListener('input',e=>{if(e.target.matches('.wm-stepper input'))updateStepper(e.target);});
}

// Win Mobile Search 与选择触发器：项目规范组件，非官方 npm API。
export function WmSearch({id,value='',placeholder='搜索',label='搜索',icon,clearAttribute='data-patient-clear'}){return `<div class="wm-mobile-search" data-component="WmSearch"><label for="${id}" class="sr-only">${escapeField(label)}</label>${icon('search')}<input class="wm-mobile-input" type="search" id="${id}" aria-label="${escapeField(label)}" placeholder="${escapeField(placeholder)}" value="${escapeField(value)}" autocomplete="off"><button type="button" class="wm-search-clear" ${clearAttribute} aria-label="清空搜索" ${value?'':'hidden'}>×</button></div>`;}
export function WmSelectTrigger({label,value,icon}){return `<button type="button" class="wm-mobile-select" data-component="WmSelect" data-open-department aria-label="${escapeField(label)}：${escapeField(value)}" aria-haspopup="dialog"><span>${escapeField(value)}</span>${icon('arrow','wm-select-chevron')}</button>`;}

export function WmButton({label,action,variant='outline',className:extraClass='',icon=''}){
 const className={text:'wm-text-button',primary:'primary-button',outline:'outline-button',danger:'wm-danger-button'}[variant] || 'outline-button';
 const purpose=/^(作废|删除|移除|清空|取消下达)/.test(label)?'danger':variant==='primary'?'primary':variant==='text'?'text':'secondary';
 return `<button type="button" class="${className}${extraClass?' '+escapeField(extraClass):''}" data-component="WmButton" data-button-purpose="${purpose}" ${action}>${icon==='sparkles'?'<svg class="wm-button-icon" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z"/></svg>':''}${icon?`<span class="wm-button-label">${escapeField(label)}</span>`:escapeField(label)}</button>`;
}

// Shared Win Mobile search geometry for editable fields and dialog triggers.
function wmSearchIcon(){return '<svg class="wm-standard-search-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';}
export function WmSearchTrigger({attributes='',placeholder='搜索',label=placeholder}){
 return `<button type="button" class="wm-standard-search wm-sketch-search wm-search-trigger" data-component="WmSearch" data-sketch-symbol="93FF9402-5336-4A28-8E4C-7E94DB1CC374" aria-label="${escapeField(label)}" aria-haspopup="dialog" ${attributes}>${wmSearchIcon()}<span>${escapeField(placeholder)}</span></button>`;
}
// 移动端搜索输入，保留业务页面既有的 id 和事件属性。
export function WmSearchField({attributes='',value='',placeholder='',label=placeholder,clearable=true}){
 return `<div class="wm-standard-search wm-sketch-search" data-component="WmSearch" data-sketch-symbol="93FF9402-5336-4A28-8E4C-7E94DB1CC374">
 ${wmSearchIcon()}
 <input class="wm-mobile-input" type="search" ${attributes} value="${escapeField(value)}" placeholder="${escapeField(placeholder)}" aria-label="${escapeField(label)}" autocomplete="off">
 ${clearable?`<button type="button" data-wm-search-clear aria-label="清空搜索" ${value?'':'hidden'}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m7 7 10 10M17 7 7 17"/></svg></button>`:''}
 </div>`;
}
document.addEventListener('input',event=>{
 const search=event.target.closest('.wm-standard-search');
 if(search) search.querySelector('[data-wm-search-clear]')?.toggleAttribute('hidden',!event.target.value);
});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-wm-search-clear]');
 if(!button)return;
 const input=button.parentElement.querySelector('input');
 input.value='';
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.focus();
});

export function WmConfirm({title,message,confirmText='确定'}){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.className='wm-confirm-dialog';
  dialog.dataset.component='WmDialog';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<h2>${escapeField(title)}</h2><p>${escapeField(message)}</p><footer><button type="button" data-confirm-cancel>取消</button><button type="button" data-confirm-accept>${escapeField(confirmText)}</button></footer>`;
  dialog.addEventListener('click',event=>{
   if(event.target.closest('[data-confirm-cancel]'))dialog.close('cancel');
   if(event.target.closest('[data-confirm-accept]'))dialog.close('accept');
  });
  dialog.addEventListener('close',()=>{resolve(dialog.returnValue==='accept');dialog.remove();},{once:true});
  document.body.append(dialog);
  dialog.showModal();
 });
}

// WinDesign Mobile NavBar，项目共享封装。
export function WmNavBar({title,backAttribute,backLabel='返回',rightText=''}){
 return `<header class="wm-mobile-navbar" data-component="WmNavBar">
   <button type="button" class="wm-navbar-back" ${backAttribute} aria-label="${escapeField(backLabel)}">
     <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>
   </button>
   <h2>${escapeField(title)}</h2>
   <span class="wm-navbar-right">${escapeField(rightText)}</span>
 </header>`;
}

// WinDesign Mobile TreeSelect 一级分类：项目本地封装，遵循 PDF 第64页。
export function WmCategoryNav({items,value,attribute,label='项目分类'}){
 return `<nav class="wm-category-nav" data-component="WmTreeSelectNav" aria-label="${escapeField(label)}">${items.map(item=>`<button type="button" ${attribute}="${escapeField(item)}" aria-current="${value===item?'page':'false'}">${escapeField(item)}</button>`).join('')}</nav>`;
}

// WinDesign Mobile 项目组合组件，沿用共享 Token 与原生可访问语义。
export function WmCell({content, footer='', className=''}) {
 return `<article class="${className}" data-component="WmCell">${content}${footer}</article>`;
}
export function WmEmpty({text='暂无数据'}) {
 return `<div class="wm-empty" role="status" data-component="WmEmpty"><span class="wm-empty-symbol" aria-hidden="true">▤</span><p>${escapeField(text)}</p></div>`;
}
export function WmTabs({items, value, action, label, className='',labels={}}) {
 return `<div class="${className}" role="group" aria-label="${escapeField(label)}" data-component="WmTabs">${items.map(item=>WmButton({label:labels[item]||item,action:`${action}="${escapeField(item)}" aria-pressed="${item===value}"`,variant:'text'})).join('')}</div>`;
}
export function WmSticky({content}) {
 return `<footer data-component="WmSticky">${content}</footer>`;
}

// WinDesign Mobile Picker + Popup，本地共享封装。
export function WmPicker({title,options,value,onConfirm,parent=document.body}) {
 const dialog=document.createElement('dialog');
 dialog.className='wm-mobile-picker';
 dialog.dataset.component='WmPicker';
 dialog.setAttribute('aria-label',title);
 let pending=value;
 dialog.innerHTML=`<header><span></span><h2>${escapeField(title)}</h2><button type="button" class="wm-picker-close" data-picker-dismiss aria-label="关闭"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div class="wm-order-options" role="listbox" aria-label="${escapeField(title)}">${options.map((option,index)=>`<button type="button" role="option" class="wm-picker-option" data-picker-index="${index}" aria-selected="${option.value===value}">${escapeField(option.label)}</button>`).join('')}</div>${WmButton({label:'确定',action:'data-picker-confirm',variant:'primary'})}`;
 const confirm=dialog.querySelector('[data-picker-confirm]');confirm.disabled=!options.some(option=>option.value===pending);
 dialog.onclick=event=>{
  event.stopPropagation();
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.pickerIndex!==undefined){
   pending=options[Number(button.dataset.pickerIndex)].value;confirm.disabled=false;
   dialog.querySelectorAll('[data-picker-index]').forEach(item=>item.setAttribute('aria-selected',String(item===button)));
  }
  if(button.hasAttribute('data-picker-confirm')){if(!options.some(option=>option.value===pending))return;onConfirm(pending);dialog.close();}
  if(button.hasAttribute('data-picker-dismiss'))dialog.close();
 };
 dialog.onclose=()=>dialog.remove();
 parent.append(dialog);
 dialog.showModal();
 return dialog;
}

// WinDesign Mobile 项目图标封装，统一描边下拉箭头。
export function WmDropdownIcon() {
 return '<svg class="wm-dropdown-icon" data-component="WmIcon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
}

// WinDesign Mobile Sidebar，750 设计单位转换为 150 CSS px。
export function WmSidebar({items,value,label='模板分类',action='data-template-index'}) {
 return `<nav class="wm-mobile-sidebar" data-component="WmSidebar" aria-label="${escapeField(label)}">${items.map(item=>`<button type="button" ${action}="${escapeField(item.value)}" aria-current="${item.value===value?'page':'false'}">${item.description!==undefined?`<time class="wm-sidebar-time" title="${escapeField(item.label)}">${escapeField(item.label).replace(' ','<br>')}</time><span class="wm-sidebar-description">${escapeField(item.description)}</span>`:escapeField(item.label)}</button>`).join('')}</nav>`;
}

// WinDesign Mobile 底部弹出层，内容滚动、固定标题与操作区。
export function WmBottomPopup({title,className='',parent=document.body}) {
 const dialog=document.createElement('dialog');
 dialog.className=`wm-bottom-popup ${className}`;
 dialog.dataset.component='WmPopup';
 dialog.setAttribute('aria-label',title);
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
 });
 parent.append(dialog);
 return dialog;
}
export function WmPopupHeader({title,actions=''}) {
 return `<header class="wm-popup-header"><h2>${escapeField(title)}</h2><div class="wm-popup-actions">${actions}</div></header>`;
}

// 患者详情共用的基础选择控件，保留调用方事件属性。
export function WmCheckbox({attributes='',label='',checked=false,disabled=false}) {
 return `<input type="checkbox" data-component="WmCheckbox" ${attributes} aria-label="${escapeField(label)}" ${checked?'checked':''} ${disabled?'disabled':''}>`;
}
export function WmTabBar({items,value,action,label,className='patient-tabs',disabledItems=[]}) {
 return `<div class="${className}" role="tablist" aria-label="${escapeField(label)}" data-component="WmTabs">${items.map(item=>`<button type="button" role="tab" ${action}="${escapeField(item)}" ${disabledItems.includes(item)?'disabled':''} aria-selected="${value===item}">${escapeField(item)}</button>`).join('')}</div>`;
}

// Sketch 单元格选择入口，文字与展开图标组成完整点击区。
export function WmPickerTrigger({label,action,placeholder=false}) {
 return `<button type="button" class="wm-picker-cell ${placeholder?'is-placeholder':''}" data-component="WmCell" ${action} aria-haspopup="dialog"><span>${escapeField(label)}</span>${WmDropdownIcon()}</button>`;
}

// Win Mobile 轻标签与文书状态戳，状态文字同时保留可访问语义。
export function WmTag({text,tone='neutral'}) {
 return `<span class="wm-status-tag is-${tone}" data-component="WmTag">${escapeField(text)}</span>`;
}
export function WmStatusStamp({text,tone='neutral'}) {
 return `<span class="wm-document-stamp is-${tone}" data-component="WmStatusStamp" aria-label="文书状态：${escapeField(text)}">${escapeField(text)}</span>`;
}

// Win Mobile 单选：原生语义与项目统一外观。
export function WmRadio({name,value,label,checked=false,attributes=''}){return `<input class="wm-radio" type="radio" data-component="WmRadio" name="${escapeField(name)}" value="${escapeField(value)}" aria-label="${escapeField(label)}" ${checked?'checked':''} ${attributes}>`;}

// WinDesign Mobile Progress / Steps, project wrappers based on PDF pp49–50.
export function WmProgress({value=0,label='进度'}){const percent=Math.max(0,Math.min(100,Number(value)||0));return `<div class="wm-generation-progress" data-component="WmProgress" role="progressbar" aria-label="${escapeField(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>`;}
export function WmSteps({items=[],active=0,error=false}){return `<ol class="wm-generation-steps" data-component="WmSteps">${items.map((item,index)=>{const state=index<active?'done':index===active?(error?'error':'active'):'waiting';return `<li class="is-${state}" ${index===active?'aria-current="step"':''}><span class="wm-generation-step-icon" aria-hidden="true">${state==='done'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>':state==='active'?'<i></i>':state==='error'?'!':index+1}</span><div><h3>${escapeField(item.title)}</h3><p>${escapeField(item.description)}</p></div></li>`;}).join('')}</ol>`;}

// WinDesign Mobile Selector 多选封装；保留原生 checkbox 语义与 change 事件。
export function WmSelector({items=[],values=[],action,label='选择组'}) {
 const selected=new Set(values);
 return `<div class="wm-selector" data-component="WmSelector" role="group" aria-label="${escapeField(label)}">${items.map(item=>`<label>${WmCheckbox({attributes:`${action}="${escapeField(item)}"`,label:item,checked:selected.has(item)})}<span>${escapeField(item)}</span></label>`).join('')}</div>`;
}

// Win Mobile 项目表单选择字段：标签、必填标记及共享选择入口。
export function WmPickerField({label,value='',action='',required=false,className=''}){
 const trigger=WmPickerTrigger({label:value||'请选择',action:action+(required?' aria-required="true"':''),placeholder:!value}).replace('<span>','<span data-picker-label>');
 return WmCell({className:'wm-form-select-field '+className,content:`<span class="wm-field-label">${escapeField(label)}${required?'<span class="wm-required" aria-hidden="true"> *</span>':''}</span>${trigger}`});
}

// Win Mobile numeric Badge (local wrapper; 750-design px scaled once to CSS px).
export function WmBadge({count=0,max=99,showZero=false,className='',label='条未读消息'}={}){
 const value=Math.max(0,Math.floor(Number(count)||0));if(!value&&!showZero)return '';
 return `<span class="wm-number-badge ${escapeField(className)}${value<10?' is-single':''}" data-component="WmBadge" aria-label="${value}${escapeField(label)}">${value>max?max+'+':value}</span>`;
}
