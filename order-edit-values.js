// Legacy demo rows retain their original values when opened for editing.
export function hydrateEditableOrder(row){
 const text=String(row.text||'');
 const dose=text.match(/每次\s*(\d+(?:\.\d+)?)\s*([^\s\d]+)/);
 const tail=text.match(/(?:总量)?(\d+(?:\.\d+)?)\s*(瓶|粒|片|袋|盒|支|次|ml|g)\s*$/);
 const before=text.split(/每次/)[0].trim();
 const spec=before.match(/(\d+(?:\.\d+)?(?:mg|ml|ug|g|粒|片|袋|支|瓶)[*×][^\s]+)$/i);
 const instructions=dose?text.slice(dose.index+dose[0].length).trim():'';
 const frequency=instructions.match(/(?:^|\s)(QD|BID|TID|QID|QN|PRN|ST|QOD|Q\d+H)(?=\s|$)/i);
 return {...row,name:row.name??(spec?before.slice(0,-spec[0].length).trim():before),spec:row.spec??spec?.[0]??'',dose:row.dose??dose?.[1]??'',unit:row.unit??dose?.[2]??'',route:row.route??(frequency?instructions.slice(0,frequency.index).trim():''),frequency:row.frequency??frequency?.[1]??'',days:row.days??text.match(/(\d+)天/)?.[1]??'',quantity:row.quantity??tail?.[1]??'',quantityUnit:row.quantityUnit??tail?.[2]??row.unit??'',department:row.department??''};
}
export function calculateOrderQuantity(row){
 if(row.category!=='药品')return null;
 const rates={QD:1,BID:2,TID:3,QID:4,QN:1,QOD:0.5,Q8H:3,Q12H:2,Q6H:4};
 const rate=rates[String(row.frequency).toUpperCase()];
 const dose=Number(row.dose),days=Number(row.days);
 if(!rate||!(dose>0)||!Number.isInteger(days)||days<1)return null;
 const unit=row.unit,totalUnit=row.quantityUnit||unit;
 let ratio=1;
 if(unit!==totalUnit){
  const entries=row.drugsUnitRatioList;
  const from=entries?.find(item=>item.unit===unit),to=entries?.find(item=>item.unit===totalUnit);
  if(!from||!to||!(Number(from.unitRatio)>0)||!(Number(to.unitRatio)>0))return null;
  ratio=Number(to.unitRatio)/Number(from.unitRatio);
 }
 const quantity=Number((dose*rate*days*ratio).toFixed(8));
 return ['片','粒','瓶','袋','盒','支'].includes(totalUnit)?Math.ceil(quantity):Number(quantity.toFixed(2));
}
