// Win Mobile Picker / Popup 规范的项目本地封装。
export function openTimeRangePicker({date,value='',onConfirm}){
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
 const all=Array.from({length:19},(_,i)=>{const m=480+i*30;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');});
 const starts=all.slice(0,-1).filter(v=>date>today||(date===today&&v>clock));
 const dialog=document.createElement('dialog');dialog.className='wm-range-picker';dialog.dataset.component='WmPicker';dialog.setAttribute('aria-label','自定义上门时段');
 if(!starts.length){onConfirm(null);return;}
 const initial=(String(value).match(/\d{1,2}:\d{2}/g)||[]);let start=starts.includes(initial[0])?initial[0]:starts[0],end=all.includes(initial[1])&&initial[1]>start?initial[1]:all[all.indexOf(start)+1];
 dialog.innerHTML='<header><button data-range-cancel>取消</button><h2>自定义上门时段</h2><button data-range-confirm>确定</button></header><p class="range-help">'+date+' · 08:00–17:00，每30分钟一档</p><div class="range-headings"><span>开始时间</span><span>结束时间</span></div><div class="range-wheels"><div class="range-highlight"></div><div class="range-wheel" role="listbox" aria-label="开始时间" tabindex="0"></div><div class="range-wheel" role="listbox" aria-label="结束时间" tabindex="0"></div></div><p class="range-preview" aria-live="polite"></p>';
 const cols=[...dialog.querySelectorAll('.range-wheel')],timers=[];
 function values(i){return i===0?all.slice(0,-1):all.slice(1);}
 function allowed(i,v){return i===0?starts.includes(v):v>start;}
 function firstAllowed(i){return values(i).find(v=>allowed(i,v));}
 function paint(){cols.forEach((col,i)=>col.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.textContent===(i===0?start:end)))));dialog.querySelector('.range-preview').textContent=start+'–'+end;}
 function render(i){const list=values(i);cols[i].innerHTML=list.map(v=>'<button type="button" role="option" tabindex="-1" '+(allowed(i,v)?'':'disabled aria-disabled="true"')+'>'+v+'</button>').join('');cols[i].scrollTop=list.indexOf(i===0?start:end)*44;paint();}
 function commit(i){const list=values(i),index=Math.max(0,Math.min(list.length-1,Math.round(cols[i].scrollTop/44))),requested=list[index],v=allowed(i,requested)?requested:firstAllowed(i);if(v!==requested)cols[i].scrollTop=list.indexOf(v)*44;if(i===0&&start!==v){start=v;if(end<=start)end=firstAllowed(1);render(1);}else if(i===1)end=v;paint();}
 cols.forEach((col,i)=>{col.addEventListener('scroll',()=>{clearTimeout(timers[i]);timers[i]=setTimeout(()=>commit(i),100);});col.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled){col.scrollTop=values(i).indexOf(b.textContent)*44;commit(i);}});col.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const list=values(i),n=list.indexOf(i===0?start:end),next=e.key==='Home'?0:e.key==='End'?list.length-1:Math.max(0,Math.min(list.length-1,n+(e.key==='ArrowDown'?1:-1)));col.scrollTop=next*44;commit(i);});});
 dialog.addEventListener('click',e=>{if(e.target.closest('[data-range-cancel]'))dialog.close();if(e.target.closest('[data-range-confirm]')){timers.forEach(clearTimeout);commit(0);commit(1);dialog.close();onConfirm(start+'–'+end);}});
 dialog.addEventListener('close',()=>{timers.forEach(clearTimeout);dialog.remove();});document.body.append(dialog);dialog.showModal();render(0);render(1);
}
