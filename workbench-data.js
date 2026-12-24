// Local workflow adapter. Replace this adapter when connecting the production API.
export const WORKBENCH_KEY='wdm-workbench-v1';
export const staffName='李医生';
export function workbenchToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());}
export function workbenchNow(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'short'}).format(new Date());}
function fresh(){return {applications:[{id:'apply-demo-1',patientId:'p3',status:'待审批',owner:'',type:'快捷申请·再次建床',card:'DEMO CARD 003',time:workbenchToday()+' 08:30',department:'中医专家门诊',reason:'申请家庭病床服务，需进行建床评估。',address:'示例社区服务地址',history:[]}],cancellations:[{id:'cancel-demo-1',patientId:'p4',status:'待审核',owner:staffName,time:workbenchToday()+' 09:00',department:'中医专家门诊',reason:'患者申请结束本次家庭病床服务，请审核。',history:[]}],threads:[{id:'thread-p1',patientId:'p1',kind:'在床患者',unread:1,messages:[{id:'welcome-p1',sender:'patient',text:'您好，想咨询下一次上门服务的安排。',time:workbenchToday()+' 09:10'}]},{id:'thread-p3',patientId:'p3',kind:'建床咨询',unread:1,messages:[{id:'welcome-p3',sender:'patient',text:'您好，申请建床需要准备哪些材料？',time:workbenchToday()+' 09:20'}]}]};}
function addStatusExamples(value){
 const day=workbenchToday();
 const examples=[
 {id:'apply-status-pending',patientId:'p1',status:'待审批',owner:'',type:'首次建床',reason:'申请居家康复服务，待完成建床评估。',history:[]},
 {id:'apply-status-review',patientId:'p2',status:'审核中',owner:staffName,type:'快捷申请·再次建床',reason:'复核本次家庭病床申请资料。',history:[{action:'认领',by:staffName,time:day+' 09:00'}]},
 {id:'apply-status-approved',patientId:'p6',status:'已通过',owner:staffName,type:'首次建床',reason:'申请家庭病床随访和健康管理服务。',history:[{action:'审批通过',by:staffName,time:day+' 09:30',reason:'申请资料已核对。'}]},
 {id:'apply-status-returned',patientId:'p4',status:'已退回',owner:staffName,type:'再次建床',reason:'申请继续家庭病床服务。',reviewReason:'申请资料不完整，请补充相关材料。',history:[{action:'驳回申请',by:staffName,time:day+' 10:00',reason:'申请资料不完整，请补充相关材料。'}]},
 {id:'apply-status-other',patientId:'p5',status:'审核中',owner:'王医生',type:'再次建床',reason:'再次申请家庭病床服务，由王医生审核。',history:[{action:'认领',by:'王医生',time:day+' 10:30'}]}
 ];
 const ids=new Set(value.applications.map(r=>r.id));
 examples.forEach((r,i)=>{if(!ids.has(r.id))value.applications.push({card:'DEMO CARD '+String(i+10).padStart(3,'0'),time:day+' 08:'+String(10+i*5),department:'中医专家门诊',...r});});
 const cancellationExamples=[
 {id:'cancel-extra-1',patientId:'p1',status:'待审核',owner:staffName,reason:'本阶段家庭病床服务已结束，申请审核撤床。'},
 {id:'cancel-extra-2',patientId:'p2',status:'待审核',owner:'王医生',reason:'患者申请转为门诊随访。'},
 {id:'cancel-extra-3',patientId:'p3',status:'待审核',owner:'陈医生',reason:'申请转院继续治疗，待核对出院资料。'},
 {id:'cancel-extra-4',patientId:'p5',status:'已撤床',owner:staffName,dischargeMethod:'好转',dischargeAdvice:'按原诊疗计划复诊。',reason:'本次服务周期结束。'},
 {id:'cancel-extra-5',patientId:'p6',status:'已撤床',owner:'王医生',dischargeMethod:'治愈',dischargeAdvice:'继续健康管理与定期随访。',reason:'完成本阶段诊疗计划。'},
 {id:'cancel-pending-7',patientId:'p6',status:'待审核',owner:staffName,reason:'本阶段康复目标已完成，申请结束家庭病床服务，请核对撤床资料。'},
 {id:'cancel-pending-8',patientId:'p4',status:'待审核',owner:staffName,reason:'患者病情稳定，家属申请转为门诊复诊及定期随访。'},
 {id:'cancel-pending-9',patientId:'p2',status:'待审核',owner:staffName,reason:'患者拟迁居，申请终止本次家庭病床服务并办理撤床。'},
 {id:'cancel-pending-10',patientId:'p1',status:'待审核',owner:'王医生',reason:'本次诊疗计划完成，申请撤床后继续社区健康管理。'},
 {id:'cancel-pending-11',patientId:'p6',status:'待审核',owner:'陈医生',reason:'患者需转上级医院进一步诊治，申请核对转诊及撤床资料。'},
 {id:'cancel-extra-6',patientId:'p2',status:'已撤床',owner:'陈医生',dischargeMethod:'转院',dischargeAdvice:'按转诊安排就诊。',reason:'患者申请转院。'}
 ];
 const cancellationIds=new Set(value.cancellations.map(r=>r.id));
 cancellationExamples.forEach((r,i)=>{if(cancellationIds.has(r.id))return;const date=new Date(day+'T12:00:00+08:00');date.setUTCDate(date.getUTCDate()-i-1);const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(date)+' 10:00';value.cancellations.push({department:'中医专家门诊',time:stamp,bedDate:'2026-10-20',history:[],...r,...(r.status==='已撤床'?{dischargedAt:stamp,reviewedAt:stamp,reviewedBy:r.owner,hisSynced:false,history:[{action:'同意撤床',by:r.owner,time:stamp,reason:'资料已核对。'}]}:{})});});
 return value;
}
// Seed one batch of incoming demo messages; reading a conversation clears its count.
function seedUnreadMessages(value,storage){
 if(value.messageBadgeDemoVersion===1)return value;
 const day=workbenchToday();
 for(const [patientId,kind,texts] of [['p1','在床患者',['您好，想确认下一次上门服务的时间。','明天上午家里有人，方便安排吗？','看到后麻烦回复一下，谢谢。']],['p2','在床患者',['李医生您好，想咨询复诊的安排。','请问需要提前准备哪些资料？']],['p3','建床咨询',['您好，申请建床需要准备哪些材料？']]]){
  let thread=value.threads.find(t=>t.patientId===patientId&&t.kind===kind);
  if(!thread){thread={id:'thread-'+patientId,patientId,kind,unread:0,messages:[]};value.threads.push(thread);}
  texts.forEach((text,index)=>thread.messages.push({id:'badge-demo-'+patientId+'-'+index,sender:'patient',text,time:day+' 10:'+String(10+index*2).padStart(2,'0')}));
  thread.unread=Math.max(0,Number(thread.unread)||0)+texts.length;
 }
 value.messageBadgeDemoVersion=1;storage.setItem(WORKBENCH_KEY,JSON.stringify(value));return value;
}
export function readWorkbench(storage=localStorage){const raw=storage.getItem(WORKBENCH_KEY);if(!raw)return seedUnreadMessages(addStatusExamples(fresh()),storage);const value=JSON.parse(raw);if(!value||!['applications','cancellations','threads'].every(k=>Array.isArray(value[k])))throw new Error('工作台数据格式异常');return seedUnreadMessages(addStatusExamples(value),storage);}
export function saveWorkbench(value,storage=localStorage){storage.setItem(WORKBENCH_KEY,JSON.stringify(value));}
export function decideApplication(record,action,reason=''){
 if(!['待审批','审核中'].includes(record.status))throw new Error('申请状态已变化，请重新查看');
 if(record.owner&&record.owner!==staffName)throw new Error('该申请已由其他人员认领');
 if(action==='claim'){if(record.owner)throw new Error('该申请已认领');return {...record,owner:staffName,status:'审核中',history:[...record.history,{action:'认领',by:staffName,time:workbenchNow()}]};}
 if(!record.owner)throw new Error('请先认领申请');
 if(!['approve','reject'].includes(action))throw new Error('未知审批操作');
 if(action==='reject'&&!reason.trim())throw new Error('请填写退回原因');
 return {...record,status:action==='approve'?'已通过':'已退回',reviewReason:reason.trim(),history:[...record.history,{action:action==='approve'?'审批通过':'退回申请',by:staffName,time:workbenchNow(),reason:reason.trim()}]};
}
export function decideCancellation(record,action,reason=''){
 if(record.status!=='待审核'||record.owner!==staffName)throw new Error('该申请当前不可审核');
 if(!['approve','reject'].includes(action))throw new Error('未知审核操作');
 if(action==='reject'&&!reason.trim())throw new Error('请填写退回原因');
 return {...record,...(action==='approve'?{dischargedAt:workbenchNow(),reviewedBy:staffName}:{}),status:action==='approve'?'已撤床':'已退回',reviewReason:reason.trim(),history:[...record.history,{action:action==='approve'?'同意撤床':'退回申请',by:staffName,time:workbenchNow(),reason:reason.trim()}]};
}
export function appendMessage(thread,text){const message=text.trim();if(!message||message.length>1000)throw new Error('请输入1–1000字消息');return {...thread,unread:0,messages:[...thread.messages,{id:'message-'+Date.now()+'-'+thread.messages.length,sender:'staff',text:message,time:workbenchNow()}]};}
