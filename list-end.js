// 仅注册完整加载的业务列表；表单、聊天和选择器不显示列表结束提示。
const lists = [
 ['#patient-results', ':scope > .pl-card'],
 ['#sc-list', ':scope > .sc-group, :scope > .sc-task-card'],
 ['.wb-approval-list', ':scope > .wb-record'],
 ['.wb-conversations', ':scope > .wb-conversation'],
 ['.rv-list', ':scope > .rv-card'],
 ['.orders-list', ':scope > .order-card'],
 ['.diagnosis-workspace', ':scope > .dx-card'],
 ['.pd-workspace', ':scope > .pd-application'],
 ['#emr-groups', ':scope > .pd-group'],
 ['.ap-work:not(.ap-reference-page)', ':scope > .ap-order'],
 ['#ap-reference-list', ':scope > .ap-reference-card'],
 ['.order-reference-list', ':scope > .order-cite-card'],
 ['.order-template-detail', ':scope > .order-cite-card'],
 ['.vitals-main', ':scope > .vital-record'],
 ['.clinical-content', ':scope > button.record-card[data-go]'],
 ['.feature-content:not(.clinical-content)', ':scope > .report-record, :scope > .visit-record, :scope > article.record-card:has(.review-footer)'],
];

export function syncListEnds(root = document) {
 for (const [selector, items] of lists) {
  root.querySelectorAll(selector).forEach(list => {
   const markers = [...list.querySelectorAll(':scope > .list-end, :scope > .sc-list-end, :scope > .wm-list-end')];
   // 后续接入分页时，加载期间或尚有下一页不显示结束提示。
   const complete = list.getAttribute('aria-busy') !== 'true' && list.dataset.hasMore !== 'true';
   if (!complete || !list.querySelector(items)) {
    markers.forEach(marker => marker.remove());
    return;
   }
   let marker = markers.shift();
   markers.forEach(extra => extra.remove());
   if (!marker) {
    marker = list.ownerDocument.createElement('p');
    marker.textContent = '没有更多了';
   }
   marker.className = 'wm-list-end';
   marker.dataset.component = 'WmListEnd';
   // 提示紧跟最后一条数据，保持在列表操作栏前面。
   const last = [...list.querySelectorAll(items)].at(-1);
   if (last.nextElementSibling !== marker) last.after(marker);
  });
 }
}

export function initListEnds() {
 const observer = new MutationObserver(() => {
  observer.disconnect();
  syncListEnds();
  observer.observe(document.body, options);
 });
 const options = {childList: true, subtree: true, attributes: true, attributeFilter: ['aria-busy', 'data-has-more']};
 syncListEnds();
 observer.observe(document.body, options);
}
