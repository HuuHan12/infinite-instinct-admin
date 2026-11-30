import { INITIAL_INTEGRATIONS } from "@/mocks/system";
import { hotelsService } from "@/services/hotelsService";
import { usersService } from "@/services/usersService";
import { canManageRoute } from "@/config/permissions";
import type { Integration, IntegrationId, IntegrationSnapshot } from "@/types/system";
const clone = <T,>(value:T):T => structuredClone(value);
let services = clone(INITIAL_INTEGRATIONS);
let nextCheckId = 1;
const busy = new Set<IntegrationId>();
const delay = () => new Promise((resolve) => setTimeout(resolve,180));
function authorize(actorId:string) {
 const actor = usersService.getSnapshot().users.find((u)=>u.id===actorId);
 if(!actor || actor.status!=="ACTIVE" || !canManageRoute(actor.role,"/admin/system")) throw new Error("Không đủ quyền quản lý tích hợp.");
}
export function integrationState(service: Integration, paused = false) {
 if(!service.check.ok) return {label:"Mất kết nối",variant:"destructive" as const};
 if(service.id === "booking" && paused) return {label:"Đồng bộ tạm dừng",variant:"warning" as const};
 if(service.used >= service.limit && service.id !== "payos") return {label:"Hết hạn mức",variant:"warning" as const};
 if(service.used / service.limit >= .9 && service.id !== "payos") return {label:"Gần hết hạn mức",variant:"warning" as const};
 if(service.health === "degraded") return {label:"Cần chú ý",variant:"warning" as const};
 return {label:"Hoạt động",variant:"success" as const};
}
export const systemService = {
 async list(scenario:"normal"|"empty"|"error"="normal"):Promise<IntegrationSnapshot> {
  await delay();
  if(scenario==="error") throw new Error("Không tải được trạng thái tích hợp (lỗi mô phỏng).");
  if(scenario==="empty") return {services:[],bookingPaused:false,affectedHotels:[]};
  return this.snapshot();
 },
 async snapshot():Promise<IntegrationSnapshot> {
  const hotels = await hotelsService.getHotels();
  const affectedHotels = hotels.filter((h)=>h.source==="booking_rapidapi" && h.syncStatus==="failed").map((h)=>({id:h.id,name:h.name,error:h.lastSyncError??"Đồng bộ thất bại"}));
  const quota = hotelsService.getQuotaSnapshot();
  const copy = clone(services);
  const booking = copy.find((s)=>s.id==="booking")!;
  booking.used=quota.usedRequests; booking.limit=quota.totalRequests; booking.resetLabel=quota.resetDateLabel;
  const daily=Array.from({length:30},(_,i)=>({label:`${i+1}/11`,value:Math.floor(booking.used/30)+(i>=30-booking.used%30?1:0)}));
  booking.usage={today:daily.slice(-1),"7d":daily.slice(-7),"30d":daily};
  booking.health=booking.check.ok ? affectedHotels.length ? "degraded":"healthy" : "offline";
  return {services:copy,bookingPaused:hotelsService.isBookingSyncPaused(),affectedHotels};
 },
 async check(id:IntegrationId,actorId:string,outcome:"success"|"failure"="success") {
  authorize(actorId);
  if(busy.has(id)) throw new Error("Dịch vụ đang được kiểm tra.");
  busy.add(id);
  try {
   await delay(); authorize(actorId);
   const service=services.find((s)=>s.id===id);
   if(!service) throw new Error("Không tìm thấy dịch vụ.");
   const ok=outcome==="success";
   const check={id:`${id}-check-${nextCheckId++}`,at:new Date().toISOString(),ok,latencyMs:service.latencyMs,httpStatus:ok?200:503,message:ok?"Kết nối fixture thành công; không gọi dịch vụ thật.":"Kết nối fixture thất bại; giữ cache và số liệu lần gần nhất."};
   service.check=check; service.health=ok?"healthy":"offline";
   service.history=[check,...service.history].slice(0,20);
   return this.snapshot();
  } finally {busy.delete(id);}
 },
 async pauseBooking(paused:boolean,actorId:string) {authorize(actorId); hotelsService.setBookingSyncPaused(paused); return this.snapshot();},
 resetMockStore() {services=clone(INITIAL_INTEGRATIONS); nextCheckId=1; busy.clear(); hotelsService.setBookingSyncPaused(false);},
};
