import { INCIDENT_STATES, INCIDENT_PRIORITIES } from "@/config/incidentLabels";
import { INITIAL_AI_LOGS, AI_LOG_SNAPSHOT } from "@/mocks/aiLogs";
import { INITIAL_OPERATIONS_CONFIG } from "@/mocks/incidents";
import { aiLogsService } from "./aiLogsService";
import { usersService } from "./usersService";
import { canManageRoute } from "@/config/permissions";
import type { AIActivityLog, AILogScenario } from "@/types/aiLogs";
import type { IncidentCase, IncidentCategory, IncidentPriority, IncidentState, OperationsSnapshot } from "@/types/incidents";
const clone=<T,>(value:T):T=>structuredClone(value);
let config=clone(INITIAL_OPERATIONS_CONFIG);
const overlays=new Map<string,Pick<IncidentCase,"state"|"priority"|"assigneeId"|"notes"|"supportRequested"|"retryRequested"|"version">>();
const busy=new Set<string>();
function category(log:AIActivityLog):IncidentCategory {return log.httpStatus===504?"TIMEOUT":log.tool==="search_hotels"?"HOTELS":log.tool==="get_weather"?"WEATHER":"OTHER";}
const descriptions:Record<IncidentCategory,[string,string,string]>={
 HOTELS:["Nguồn khách sạn đang gặp gián đoạn","Tìm khách sạn chưa hoàn tất; lịch trình liên quan có thể thiếu nơi lưu trú.","Kiểm tra hạn mức và kết nối nguồn khách sạn. Giữ dữ liệu cache cũ khi nguồn chưa khôi phục."],
 WEATHER:["Chưa lấy được thông tin thời tiết","Lịch trình có thể thiếu dự báo thời tiết.","Kiểm tra dịch vụ thời tiết và thời điểm cập nhật dữ liệu trước khi hướng dẫn khách hàng."],
 TIMEOUT:["Xử lý quá thời gian chờ","Yêu cầu chưa hoàn tất trong thời gian cho phép.","Kiểm tra chuyến đi và dịch vụ liên quan. Có thể ghi nhận đề nghị thử lại để người phụ trách xem xét."],
 OTHER:["Tác vụ hỗ trợ lịch trình chưa hoàn tất","Một bước xử lý chưa hoàn tất; cần xác định phạm vi ảnh hưởng.","Xem diễn biến, phân công người phụ trách và lập phiếu hỗ trợ khi cần điều tra thêm."],
};
export function groupIncidents(logs:AIActivityLog[]):IncidentCase[]{
 const groups=new Map<string,AIActivityLog[]>();
 for(const log of logs.filter((l)=>l.status==="ERROR")){
  // Known trip IDs correlate records. Otherwise scope to the same user, session,
  // operation, error and Vietnam calendar day; never merge by display name alone.
  const day=new Date(Date.parse(log.createdAt)+7*3600000).toISOString().slice(0,10);
  const key=log.tripId?`${log.tripId}|${log.provider}|${log.errorCode}`:`${log.userId}|${log.sessionId}|${log.tool}|${log.errorCode}|${day}`;
  groups.set(key,[...(groups.get(key)??[]),log]);
 }
 return [...groups.values()].map((records)=>{
  records.sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
  const first=records[0];const id=`SC-${[...records].map((r)=>r.id).sort()[0].replace("log-","")}`;
  const kind=category(first);const [title,impact,recommendation]=descriptions[kind];
  return {id,category:kind,title,impact,recommendation,records,firstAt:first.createdAt,lastAt:records.at(-1)!.createdAt,tripIds:[...new Set(records.flatMap((r)=>r.tripId?[r.tripId]:[]))],userIds:[...new Set(records.map((r)=>r.userId))],state:"OPEN" as const,priority:config.defaultPriority,assigneeId:config.defaultAssigneeId,notes:[],supportRequested:false,retryRequested:false,version:1,...clone(overlays.get(id)??{})};
 }).sort((a,b)=>Date.parse(b.lastAt)-Date.parse(a.lastAt));
}
function staff(){return usersService.getSnapshot().users.filter((u)=>u.status==="ACTIVE"&&canManageRoute(u.role,"/admin/ai/logs")).map((u)=>({id:u.id,name:u.username}));}
function authorize(actorId:string){const actor=staff().find((u)=>u.id===actorId);if(!actor)throw new Error("Không đủ quyền xử lý sự cố.");return actor;}
const delay=()=>new Promise((resolve)=>setTimeout(resolve,160));
export function incidentOverdue(item:IncidentCase,hours:number){return ["OPEN","IN_PROGRESS"].includes(item.state)&&Date.parse(AI_LOG_SNAPSHOT)-Date.parse(item.firstAt)>hours*3600000;}
export function incidentMetrics(logs:AIActivityLog[],cases:IncidentCase[],hours:number){const unresolved=cases.filter((c)=>["OPEN","IN_PROGRESS"].includes(c.state));const trips=logs.filter((l)=>l.kind==="trips");return {pending:unresolved.length,trips:new Set(unresolved.flatMap((c)=>c.tripIds)).size,users:new Set(unresolved.flatMap((c)=>c.userIds)).size,overdue:unresolved.filter((c)=>incidentOverdue(c,hours)).length,success:trips.filter((t)=>t.status==="OK").length,tripCount:trips.length};}
export const incidentsService={
 async list(scenario:AILogScenario="normal"):Promise<OperationsSnapshot>{const logs=await aiLogsService.list(scenario);return {logs,cases:groupIncidents(logs),config:clone(config),staff:staff()};},
 async update(params:{id:string;version:number;actorId:string;state:IncidentState;priority:IncidentPriority;assigneeId:string;reason:string;request?:"support"|"retry"}){
  if(busy.has(params.id))throw new Error("Sự cố đang được cập nhật.");busy.add(params.id);
  try{await delay();const actor=authorize(params.actorId);const item=groupIncidents(INITIAL_AI_LOGS).find((c)=>c.id===params.id);
   if(!item||item.version!==params.version)throw new Error("Sự cố đã thay đổi. Làm mới rồi thử lại.");
   if(!["OPEN","IN_PROGRESS","RESOLVED","DISMISSED"].includes(params.state)||!["HIGH","MEDIUM","LOW"].includes(params.priority))throw new Error("Trạng thái hoặc ưu tiên không hợp lệ.");
   const transitions:Record<IncidentState,IncidentState[]>={OPEN:["OPEN","IN_PROGRESS","DISMISSED"],IN_PROGRESS:["IN_PROGRESS","RESOLVED","DISMISSED"],RESOLVED:["RESOLVED","OPEN"],DISMISSED:["DISMISSED","OPEN"]};
   if(!transitions[item.state].includes(params.state))throw new Error("Cần tiếp nhận trước khi hoàn tất; mở lại hồ sơ đã đóng trước khi xử lý.");
   if(params.assigneeId&&!staff().some((u)=>u.id===params.assigneeId))throw new Error("Người phụ trách không có quyền xử lý.");
   if(params.state==="IN_PROGRESS"&&!params.assigneeId)throw new Error("Chọn người phụ trách khi tiếp nhận.");
   const text=params.reason.trim();if(text.length<5||text.length>1000)throw new Error("Ghi chú cần 5–1.000 ký tự.");
   if(params.request&&!["support","retry"].includes(params.request))throw new Error("Yêu cầu không hợp lệ.");
   if(params.request&&["RESOLVED","DISMISSED"].includes(item.state))throw new Error("Mở lại hồ sơ trước khi tạo yêu cầu.");
   if(params.request==="support"&&item.supportRequested||params.request==="retry"&&item.retryRequested)throw new Error("Yêu cầu này đã được ghi nhận.");
   overlays.set(item.id,{state:params.state,priority:params.priority,assigneeId:params.assigneeId,version:item.version+1,supportRequested:item.supportRequested||params.request==="support",retryRequested:item.retryRequested||params.request==="retry",notes:[...item.notes,{id:`${item.id}-${item.version}`,actor:actor.name,at:new Date().toISOString(),text:`${params.request==="support"?"Lập phiếu hỗ trợ nội bộ (mẫu). ":params.request==="retry"?"Đề nghị xem xét thử lại (mẫu). ":""}${INCIDENT_STATES[item.state]} → ${INCIDENT_STATES[params.state]}. ${text}`} ]});
   return this.list();
  }finally{busy.delete(params.id);}
 },
 async configure(params:{actorId:string;version:number;overdueHours:number;defaultPriority:IncidentPriority;defaultAssigneeId:string;reason:string}){
  if(busy.has("config"))throw new Error("Cấu hình đang được lưu.");busy.add("config");
  try{await delay();const actor=authorize(params.actorId);if(config.version!==params.version)throw new Error("Cấu hình đã thay đổi.");
   if(!Number.isInteger(params.overdueHours)||params.overdueHours<1||params.overdueHours>168)throw new Error("Ngưỡng cảnh báo cần từ 1–168 giờ.");
   if(!["HIGH","MEDIUM","LOW"].includes(params.defaultPriority))throw new Error("Ưu tiên không hợp lệ.");
   if(params.defaultAssigneeId&&!staff().some((u)=>u.id===params.defaultAssigneeId))throw new Error("Người phụ trách không hợp lệ.");
   const reason=params.reason.trim();if(reason.length<5||reason.length>500)throw new Error("Lý do cần 5–500 ký tự.");
   config={overdueHours:params.overdueHours,defaultPriority:params.defaultPriority,defaultAssigneeId:params.defaultAssigneeId,version:config.version+1,history:[{id:`config-${config.version}`,actor:actor.name,at:new Date().toISOString(),text:`Ngưỡng ${config.overdueHours} → ${params.overdueHours} giờ; ưu tiên ${INCIDENT_PRIORITIES[config.defaultPriority]} → ${INCIDENT_PRIORITIES[params.defaultPriority]}; phụ trách ${staff().find((s)=>s.id===config.defaultAssigneeId)?.name||"chưa phân công"} → ${staff().find((s)=>s.id===params.defaultAssigneeId)?.name||"chưa phân công"}. ${reason}`},...config.history]};return this.list();
  }finally{busy.delete("config");}
 },
 resetMockStore(){overlays.clear();config=clone(INITIAL_OPERATIONS_CONFIG);busy.clear();},
};
