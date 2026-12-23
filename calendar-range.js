// Win Mobile Calendar / Popup project components. PDF p14; Sketch range symbol
// 060158B9-AFD8-4532-9FEB-AEEB333493C1. Source units converted once to CSS px.
export function chinaToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());}
const pad=n=>String(n).padStart(2,'0');
export function monthsBefore(date,months){const [y,m,d]=date.split('-').map(Number),first=new Date(Date.UTC(y,m-1-months,1)),year=first.getUTCFullYear(),month=first.getUTCMonth()+1,last=new Date(Date.UTC(year,month,0)).getUTCDate();return `${year}-${pad(month)}-${pad(Math.min(d,last))}`;}
export function openDateRangePicker({start,end,title='收费日期范围',allowFuture=false,showPresets=true,clearable=false,onClear,onClose,onConfirm}={}){
 const today=chinaToday();let rangeStart=start||monthsBefore(today,3),rangeEnd=end||today,awaitEnd=false,preset='',view=(end||today).slice(0,7);
 const dialog=document.createElement('dialog');dialog.className='wm-calendar-range';dialog.dataset.component='WmCalendar';dialog.dataset.sketchSymbol='060158B9-AFD8-4532-9FEB-AEEB333493C1';dialog.setAttribute('aria-label',title);
 function paint(){
  const [year,month]=view.split('-').map(Number),offset=new Date(Date.UTC(year,month-1,1)).getUTCDay(),days=new Date(Date.UTC(year,month,0)).getUTCDate();
  dialog.innerHTML=`<header><button type="button" data-range-cancel>取消</button><h2>${title}</h2><button type="button" data-range-confirm ${!rangeStart||!rangeEnd?'disabled':''}>确定</button></header>${clearable?'<div class="wm-range-presets"><button type="button" data-range-clear>清空日期</button></div>':''}${showPresets?`<div class="wm-range-presets">${[1,3,6].map(n=>`<button type="button" data-range-months="${n}" aria-pressed="${preset===n}">近${n}月</button>`).join('')}</div>`:''}<p class="wm-range-selection" role="status">${rangeStart||'开始日期'} <span>至</span> ${rangeEnd||'请选择结束日期'}</p><div class="wm-calendar-heading"><button type="button" data-range-prev aria-label="上个月">‹</button><strong>${year}年${month}月</strong><button type="button" data-range-next aria-label="下个月" ${!allowFuture&&view>=today.slice(0,7)?'disabled':''}>›</button></div><div class="wm-calendar-week" aria-hidden="true">${['日','一','二','三','四','五','六'].map(day=>`<span>${day}</span>`).join('')}</div><div class="wm-calendar-days" role="group" aria-label="选择日期范围">${'<span></span>'.repeat(offset)}${Array.from({length:days},(_,i)=>{const date=`${view}-${pad(i+1)}`,first=date===rangeStart,last=date===rangeEnd,inside=rangeStart&&rangeEnd&&date>rangeStart&&date<rangeEnd;return `<button type="button" data-range-date="${date}" aria-label="${date}" aria-pressed="${first||last}" class="${first||last?'is-endpoint':inside?'is-between':''}" ${!allowFuture&&date>today?'disabled':''}><span>${i+1}</span>${first||last?`<small>${first&&last?'起止':first?'开始':'结束'}</small>`:''}</button>`;}).join('')}</div><p class="wm-calendar-help">${awaitEnd?'请选择结束日期':(showPresets?'可选择起止日期，或使用上方快捷范围':'请选择开始和结束日期')}</p>`;
 }
 dialog.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button||button.disabled)return;
  if(button.hasAttribute('data-range-clear')){dialog.close();onClear?.();return;}
  if(button.hasAttribute('data-range-cancel')){dialog.close();return;}
  if(button.hasAttribute('data-range-confirm')){if(rangeStart&&rangeEnd&&rangeStart<=rangeEnd&&(allowFuture||rangeEnd<=today)){dialog.close();onConfirm?.({start:rangeStart,end:rangeEnd,label:preset?`近${preset}月`:''});}return;}
  if(button.dataset.rangeMonths){preset=Number(button.dataset.rangeMonths);rangeStart=monthsBefore(today,preset);rangeEnd=today;awaitEnd=false;view=today.slice(0,7);paint();return;}
  if(button.hasAttribute('data-range-prev')||button.hasAttribute('data-range-next')){const [y,m]=view.split('-').map(Number),date=new Date(Date.UTC(y,m-1+(button.hasAttribute('data-range-prev')?-1:1),1));view=`${date.getUTCFullYear()}-${pad(date.getUTCMonth()+1)}`;paint();dialog.querySelector(button.hasAttribute('data-range-prev')?'[data-range-prev]':'[data-range-next]')?.focus();return;}
  if(button.dataset.rangeDate){const value=button.dataset.rangeDate;preset='';if(!awaitEnd||value<rangeStart){rangeStart=value;rangeEnd='';awaitEnd=true;}else{rangeEnd=value;awaitEnd=false;}paint();dialog.querySelector(`[data-range-date="${value}"]`)?.focus();}
 });
 dialog.addEventListener('close',()=>{dialog.remove();onClose?.();});paint();document.body.append(dialog);dialog.showModal();return dialog;
}
