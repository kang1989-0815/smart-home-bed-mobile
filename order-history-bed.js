import {bedRecords,activeBed} from './bed-history.js?v=20261211-navigation-refresh';
import {WmPicker,WmSearchField,WmInputField,WmCell,WmDropdownIcon} from './mobile-form.js?v=20261218-welcome-selected';
export {bedRecords,activeBed};
export const historyBedLabel=bed=>`${bed.date} 00:00:00 ~`;
export function historyBedFilter(bed){
 const field=WmInputField({label:'历史建床',name:'historyBedDisplay',value:historyBedLabel(bed)}).replace('class="wm-mobile-input"','readonly tabindex="-1" class="wm-mobile-input"');
 return WmCell({className:'wm-picker-cell order-history-bed-filter order-history-form-field',content:field+`<button type="button" class="order-history-field-select" data-history-bed aria-label="选择历史建床" aria-haspopup="dialog">${WmDropdownIcon()}</button>`}).replace('<article ', '<article data-history-bed-field ');

}
export function belongsToBed(row,bed,beds){if(row.bedNumber)return row.bedNumber===bed.number;const date=String(row.date||row.time||row.issuedAt||'').slice(0,10);const matched=beds.find(item=>date>=item.date);return (matched||beds[0]).number===bed.number;}
export function chooseHistoryBed({patient,bed,parent,onConfirm}){
 const beds=bedRecords(patient);
 const popup=WmPicker({title:'请选择历史建床',options:beds.map(item=>({label:historyBedLabel(item),value:item.number})),value:bed.number,parent,onConfirm:number=>onConfirm(beds.find(item=>item.number===number))});
 popup.classList.add('order-history-native-picker');
 const options=popup.querySelector('.wm-order-options');
 options.insertAdjacentHTML('beforebegin',WmSearchField({attributes:'data-bed-search',placeholder:'搜索名称 / 编码',label:'搜索历史建床'}));
 options.insertAdjacentHTML('afterend','<p class="wm-empty" data-bed-empty hidden>暂无匹配的建床记录</p>');
 popup.addEventListener('input',()=>{const query=popup.querySelector('[data-bed-search]').value.trim();let count=0;popup.querySelectorAll('[data-picker-index]').forEach(button=>{const item=beds[Number(button.dataset.pickerIndex)];button.hidden=!(historyBedLabel(item)+' '+item.number).includes(query);if(!button.hidden)count++;});popup.querySelector('[data-bed-empty]').hidden=count>0;});
 return popup;
}
