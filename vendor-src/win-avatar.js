import { WTable, WTableColumn } from 'win-design-next/es/components/table/index.mjs';
import 'win-design-next/theme-chalk/w-table.css';
import { WRadio } from 'win-design-next/es/components/radio/index.mjs';
import 'win-design-next/theme-chalk/w-radio.css';
import { createApp, defineComponent, h, ref } from 'vue';
import { WAvatar } from 'win-design-next/es/components/avatar/index.mjs';
import 'win-design-next/theme-chalk/w-avatar.css';

const mounted = new Map();
export function mountWinAvatars(root = document) {
  for (const [element, app] of mounted) {
    if (!element.isConnected) { app.unmount(); mounted.delete(element); }
  }
  for(const element of root.querySelectorAll('[data-win-lab-table]')){
    if(mounted.has(element))continue;
    const data=JSON.parse(element.dataset.winLabTable);
    const columns=[['code','代码',65],['name','名称',90],['result','结果',110],['flag','标识',55],['reference','参考值',90]];
    const app=createApp(defineComponent({name:'WinLabTableAdapter',setup(){return ()=>h(WTable,{data,rowKey:'code',style:{width:'100%'},emptyText:'暂无检验结果'},()=>columns.map(([prop,label,minWidth])=>h(WTableColumn,{prop,label,minWidth})));}}));
    app.mount(element);mounted.set(element,app);
  }
  for (const element of root.querySelectorAll('[data-win-card-group]')) {
    if (mounted.has(element)) continue;
    const cards=JSON.parse(element.dataset.winCardGroup);
    const app=createApp(defineComponent({name:'WinCardRadioGroup',setup(){
      const selected=ref(Number(element.dataset.selected));
      return ()=>cards.map((card,index)=>h('div',{class:['card-option',{'is-selected':selected.value===index}],onClick:()=>{selected.value=index;element.dispatchEvent(new CustomEvent('win-card-change',{bubbles:true,detail:index}));}},[
        h(WAvatar,{name:'w-avatar-young-man-lgt',size:40,shape:'circle'}),
        h('span',{class:'win-card-description'},[h('strong',[card.name,h('small',card.relation)]),h('span',{class:'muted'},card.number)]),
        h(WRadio,{modelValue:selected.value,value:index,name:'patient-card',label:card.name,'onUpdate:modelValue':value=>{selected.value=value;element.dispatchEvent(new CustomEvent('win-card-change',{bubbles:true,detail:value}));}})
      ]));
    }}));app.mount(element);mounted.set(element,app);
  }
  for (const element of root.querySelectorAll('[data-win-avatar]')) {
    if (mounted.has(element)) continue;
    const name = element.dataset.winAvatar;
    const size = element.classList.contains('small') ? 40 : 50;
    const app = createApp(defineComponent({
      name: 'MobileWinAvatarAdapter',
      setup: () => () => h(WAvatar, { name, size, shape: 'circle' })
    }));
    app.mount(element);
    mounted.set(element, app);
  }
}
