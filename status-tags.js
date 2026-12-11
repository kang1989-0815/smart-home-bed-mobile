// 全站状态语义：进行中蓝色、已完成绿色、未完成灰色。
export const STATUS_TONES=Object.freeze({
 '执行中':'progress','部分执行':'progress','处理中':'progress','进行中':'progress',
 '已完成':'success','执行完成':'success','已执行':'success','已收费':'success','已出访':'success',
 '待执行':'pending','未执行':'pending','未完成':'pending','未收费':'pending','待收费':'pending','待确认':'pending','待出访':'pending','待处理':'pending','未选择':'pending','待发送':'pending','待划价':'pending'
});
export function initStatusTags(){
 const root=document.querySelector('#app');if(!root)return;
 function sync(){root.querySelectorAll('span,em,small,[data-status]').forEach(el=>{if(el.children.length)return;if(el.dataset.component==='WmTag'&&(el.classList.contains('is-success')||el.classList.contains('is-warning')||el.classList.contains('is-neutral'))){el.classList.add('wm-status-tag');return;}const tone=STATUS_TONES[el.textContent.trim()];if(tone){el.classList.add('wm-status-tag');el.dataset.statusTone=tone;el.dataset.component='WmTag';}else if(el.classList.contains('wm-status-tag')){el.classList.remove('wm-status-tag');delete el.dataset.statusTone;}});}
 sync();new MutationObserver(sync).observe(root,{childList:true,subtree:true,characterData:true});
}
