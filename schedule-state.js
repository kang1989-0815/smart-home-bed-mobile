// Shared state for schedule cards and detail tags.
export function appointmentType(record){return record.mode==='无处置单-自主预约'||record.mode==='自主预约'?'自主预约':'处置单预约';}
export function scheduleStatus(record){
 if(record.status==='已取消')return '已取消';
 if(record.executedAt||record.completedAt||record.status==='已完成')return '已完成';
 if(record.startedAt||record.startExecuteTime||record.status==='执行中')return '执行中';
 if(record.status==='部分执行')return '部分执行';
 if(record.status)return record.status;
 return appointmentType(record)==='自主预约'?'待登记':'待执行';
}
