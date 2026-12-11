// WinDesign Mobile 视觉规范的项目本地实现，不依赖或冒称官方移动组件 API。
const stages=['采血','领血','输血','交接','回收','观察','销毁'];
let selected=1;
let chosenDate='2026-12-08';
const records=stages.map(()=>[]);
const $=s=>document.querySelector(s);
const art=`<svg class="empty-art" viewBox="0 0 112 92" aria-hidden="true"><ellipse cx="56" cy="83" rx="42" ry="5" fill="#f3f5f8"/><circle cx="56" cy="43" r="37" fill="#f4f8fe"/><circle cx="94" cy="23" r="3" fill="#e1ecfc"/><circle cx="19" cy="63" r="2" fill="#d3e3fc"/><path d="M40 15h32v9l5 8v40a5 5 0 0 1-5 5H40a5 5 0 0 1-5-5V32l5-8Z" fill="#e3edfc"/><rect x="43" y="12" width="26" height="9" rx="3" fill="#c3d7f8"/><rect x="40" y="35" width="32" height="30" rx="3" fill="#fff"/><path d="M56 41s-7 8-7 12a7 7 0 0 0 14 0c0-4-7-12-7-12" fill="#b2cdfc"/><path d="M49 70h14" stroke="#bfd3f5" stroke-width="2" stroke-linecap="round"/></svg>`;
function render(){
 $('.tabs').innerHTML=stages.map((s,i)=>`<button id="tab-${i}" role="tab" aria-controls="bag-content" aria-selected="${i===selected}" tabindex="${i===selected?0:-1}" data-stage="${i}">${s}</button>`).join('');
 $('#count').textContent=records[selected].length;
 $('.stage-label').textContent=stages[selected]+'记录';
 $('#bag-content').setAttribute('aria-labelledby','tab-'+selected);
 const content=$('#bag-content');content.replaceChildren();
 if(!records[selected].length){content.innerHTML=`<div class="empty">${art}<h3>暂无${stages[selected]}血袋信息</h3><p>${typeof chosenDate === "undefined" ? "当前" : chosenDate} 暂无血袋记录</p></div>`;}
 else for(const code of records[selected]){const row=document.createElement('article');row.className='bag-row';const strong=document.createElement('strong');strong.textContent=code;row.append(strong);const p=document.createElement('p');p.textContent='患者：输血测试1 · A005床';row.append(p);const tag=document.createElement('span');tag.className='pending';tag.textContent='演示录入 · 待系统核验';row.append(tag);content.append(row);}
}
$('.tabs').addEventListener('click',e=>{const button=e.target.closest('[data-stage]');if(!button)return;selected=Number(button.dataset.stage);render();$('#tab-'+selected).scrollIntoView({block:'nearest',inline:'nearest'});});
$('.tabs').addEventListener('keydown',e=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;e.preventDefault();selected=e.key==='Home'?0:e.key==='End'?6:(selected+(e.key==='ArrowRight'?1:6))%7;render();$('#tab-'+selected).focus();$('#tab-'+selected).scrollIntoView({block:'nearest',inline:'nearest'});});
$('#back').onclick=()=>{if(document.referrer && new URL(document.referrer).origin===location.origin)history.back();else toast('当前为输血管理独立演示页');};
for(const btn of document.querySelectorAll('.close'))btn.onclick=()=>btn.closest('dialog').close();
let toastTimer;function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,2600);}
render();

// 按 WinDesign Mobile 年月日设计变体实现的本地滚轮组件。
const dateDialog=$('#date-dialog');
const wheelElements=[$('#wheel-year'),$('#wheel-month'),$('#wheel-day')];
let draft=[2026,12,8], opening=false;
const rowHeight=44;
function dayCount(){return new Date(draft[0],draft[1],0).getDate();}
function paintWheel(index){
 const el=wheelElements[index], first=index===0?2000:1,last=index===0?2100:index===1?12:dayCount();
 el.replaceChildren();
 for(let n=first;n<=last;n++){const item=document.createElement('div');item.className='wheel-option';item.setAttribute('role','option');item.setAttribute('aria-selected',String(n===draft[index]));item.dataset.value=String(n);item.textContent=n+['年','月','日'][index];el.append(item);}
 el.scrollTop=(draft[index]-first)*rowHeight;
 el.setAttribute('aria-label',['年','月','日'][index]+'，当前 '+draft[index]);
}
function highlight(index){const el=wheelElements[index];for(const item of el.children){const distance=Math.abs(Number(item.dataset.value)-draft[index]);item.setAttribute('aria-selected',String(distance===0));item.style.color=distance===0?'#000':distance===1?'#666':'#bbb';}el.setAttribute('aria-label',['年','月','日'][index]+'，当前 '+draft[index]);}
function commitWheel(index){
 if(opening)return;
 const el=wheelElements[index],first=index===0?2000:1;
 draft[index]=Math.max(first,Math.min(first+el.children.length-1,first+Math.round(el.scrollTop/rowHeight)));
 highlight(index);
 if(index<2){draft[2]=Math.min(draft[2],dayCount());paintWheel(2);highlight(2);}
}
wheelElements.forEach((el,index)=>{
 let timer;
 el.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(()=>commitWheel(index),100);});
 el.addEventListener('click',event=>{const item=event.target.closest('.wheel-option');if(item){el.scrollTo({top:(Number(item.dataset.value)-(index===0?2000:1))*rowHeight,behavior:'smooth'});}});
 el.addEventListener('keydown',event=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;event.preventDefault();const first=index===0?2000:1,last=first+el.children.length-1;const value=event.key==='Home'?first:event.key==='End'?last:Math.max(first,Math.min(last,draft[index]+(event.key==='ArrowDown'?1:-1)));el.scrollTop=(value-first)*rowHeight;commitWheel(index);});
});
$('#date-trigger').onclick=()=>{
 draft=chosenDate.split('-').map(Number);opening=true;dateDialog.showModal();
 wheelElements.forEach((_,index)=>{paintWheel(index);highlight(index);});opening=false;
};
$('#date-cancel').onclick=()=>dateDialog.close();
$('#date-confirm').onclick=()=>{
 wheelElements.forEach((_,index)=>commitWheel(index));
 chosenDate=draft.map((v,index)=>index===0?String(v):String(v).padStart(2,'0')).join('-');
 $('#date-label').textContent=chosenDate;$('#date-trigger').setAttribute('aria-label','选择日期，当前 '+chosenDate);dateDialog.close();render();
};
$('#date-trigger').setAttribute('aria-label','选择日期，当前 '+chosenDate);
