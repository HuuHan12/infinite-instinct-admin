import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowsClockwise } from "@phosphor-icons/react";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/component/shared/PageHeader";
import { ForbiddenPage } from "@/component/shared/ForbiddenPage";
import { EmptyState } from "@/component/shared/EmptyState";
import { Button } from "@/component/ui/button";
import { Card } from "@/component/ui/card";
import { Badge } from "@/component/ui/badge";
import { Skeleton } from "@/component/ui/skeleton";
import { integrationState, systemService } from "@/services/systemService";
import { SYSTEM_SNAPSHOT_AT } from "@/mocks/system";
import { formatNumber } from "@/utils/format";
import { userDate } from "@/utils/userDate";
import type { IntegrationId, IntegrationSnapshot } from "@/types/system";
import type { BillingPeriod } from "@/types/billing";
import { IntegrationDrawer } from "./IntegrationDrawer";
export default function SystemPage() {
 const {role,user}=useAuth();
 const [params]=useSearchParams();
 const [data,setData]=React.useState<IntegrationSnapshot>({services:[],bookingPaused:false,affectedHotels:[]});
 const [period,setPeriod]=React.useState<BillingPeriod>("7d");
 const [scenario,setScenario]=React.useState<"normal"|"empty"|"error">("normal");
 const [outcome,setOutcome]=React.useState<"success"|"failure">("success");
 const [selectedId,setSelectedId]=React.useState<string|null>(()=>params.get("service") ?? ({ rapidapi: "booking", "ai-planner": "openai", weather: "weather" }[params.get("integration") ?? ""] ?? null));
 const [loading,setLoading]=React.useState(true);
 const [busy,setBusy]=React.useState(false);
 const [error,setError]=React.useState<string|null>(null);
 const [message,setMessage]=React.useState<string|null>(null);
 const [reload,setReload]=React.useState(0);
 const lock=React.useRef(false);
 const mounted=React.useRef(true);
 const opener=React.useRef<HTMLElement|null>(null);
 const refresh=React.useRef<HTMLButtonElement>(null);
 React.useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 React.useEffect(()=>{
  if(role!=="ADMIN")return;
  let active=true;
  systemService.list(scenario).then((snapshot)=>{if(active)setData(snapshot);}).catch((err:unknown)=>{if(active)setError(err instanceof Error?err.message:"Không tải được trạng thái.");}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[role,scenario,reload]);
 const check=React.useCallback(async (ids:IntegrationId[],automatic=false)=>{
  if(!user || role!=="ADMIN" || lock.current)return;
  lock.current=true;setBusy(true);setError(null);
  try {
   await Promise.all(ids.map((id)=>systemService.check(id,user.id,automatic?"success":outcome)));
   const latest=await systemService.snapshot();
   if(mounted.current){setData(latest);setMessage(automatic?"Đã kiểm tra tự động các fixture.":"Đã kiểm tra fixture; không gọi dịch vụ thật.");}
  } catch(err) {if(mounted.current)setError(err instanceof Error?err.message:"Kiểm tra thất bại.");}
  finally {lock.current=false;if(mounted.current)setBusy(false);}
 },[user,role,outcome]);
 React.useEffect(()=>{
  if(role!=="ADMIN" || scenario!=="normal" || loading || !data.services.length)return;
  const timer=window.setInterval(()=>{if(document.visibilityState!=="hidden")void check(data.services.map((s)=>s.id),true);},300000);
  return()=>window.clearInterval(timer);
 },[role,scenario,loading,data.services,check]);
 function load(next=scenario){if(lock.current)return;setLoading(true);setError(null);setMessage(null);setScenario(next);setReload((n)=>n+1);}
 async function pause() {
  if(!user || role!=="ADMIN" || lock.current)return;lock.current=true;setBusy(true);setError(null);
  try {const snapshot=await systemService.pauseBooking(!data.bookingPaused,user.id);if(mounted.current){setData(snapshot);setMessage(snapshot.bookingPaused?"Đã tạm dừng đồng bộ cache mock; dữ liệu cũ được giữ.":"Đã cho phép đồng bộ cache mock trở lại.");}}
  catch(err){if(mounted.current)setError(err instanceof Error?err.message:"Không thay đổi được trạng thái.");}
  finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 const selected=data.services.find((s)=>s.id===selectedId);
 if(role!=="ADMIN")return <ForbiddenPage currentRole={role??"MODERATOR"} pathname="/admin/system"/>;
 return <div className="min-w-0 space-y-5"><PageHeader title="Tích hợp & Trạng thái" description="Dữ liệu mẫu · Không kiểm tra kết nối thật hoặc lưu khóa API." actions={<><div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Kỳ trạng thái">{([["today","Hôm nay"],["7d","7 ngày"],["30d","30 ngày"]] as const).map(([value,label])=><Button key={value} size="sm" variant={value===period?"outline":"ghost"} aria-pressed={value===period} onClick={()=>setPeriod(value)}>{label}</Button>)}</div><Button ref={refresh} size="sm" disabled={busy||loading} onClick={()=>load()}><ArrowsClockwise size={15}/>Làm mới</Button></>}/>
 <div className="flex flex-wrap items-center justify-between gap-3"><div className="space-y-1 text-xs text-muted-foreground"><p>{data.services.length} dịch vụ · {data.services.filter((s)=>integrationState(s,data.bookingPaused).variant!=="success").length} cần chú ý · kiểm tra mock mỗi 5 phút khi trang đang mở</p><p>Mốc dữ liệu sử dụng: {userDate(SYSTEM_SNAPSHOT_AT)}. Kỳ chọn áp dụng biểu đồ trong chi tiết; các hạn mức giữ đúng chu kỳ riêng.</p></div><Button variant="outline" size="sm" disabled={busy||loading||scenario!=="normal"||!data.services.length} onClick={()=>void check(data.services.map((s)=>s.id))}>{busy?"Đang kiểm tra…":"Kiểm tra tất cả"}</Button></div>
 <div className="flex flex-wrap gap-3 text-xs"><label className="flex items-center gap-2">Trạng thái demo<select aria-label="Trạng thái demo" disabled={busy} className="min-h-10 rounded-lg border border-input bg-card px-2" value={scenario} onChange={(e)=>load(e.target.value as typeof scenario)}><option value="normal">Bình thường</option><option value="empty">Kho rỗng</option><option value="error">Lỗi tải dữ liệu</option></select></label><label className="flex items-center gap-2">Kết quả kiểm tra mẫu<select aria-label="Kết quả kiểm tra mẫu" disabled={busy} className="min-h-10 rounded-lg border border-input bg-card px-2" value={outcome} onChange={(e)=>setOutcome(e.target.value as typeof outcome)}><option value="success">Thành công</option><option value="failure">Mất kết nối</option></select></label></div>
 {error&&<div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"><span>{error} {data.services.length>0&&"Giữ số liệu cũ; chưa cập nhật."}</span><Button size="sm" variant="outline" disabled={busy} onClick={()=>load("normal")}>Thử lại</Button></div>}
 {message&&<p role="status" className="rounded-lg bg-accent p-3 text-sm">{message}</p>}
 {loading&&!data.services.length?<div className="grid gap-4 lg:grid-cols-2" aria-busy="true">{[0,1,2,3].map((i)=><Skeleton key={i} className="h-64"/>)}</div>:!data.services.length?<Card className="p-5"><EmptyState title={error?"Chưa tải được trạng thái":"Chưa có tích hợp"} description="Chọn demo Bình thường hoặc thử lại để tải fixture."/></Card>:<div className="grid min-w-0 gap-4 lg:grid-cols-2">{data.services.map((service)=>{
 const state=integrationState(service,data.bookingPaused);const ratio=service.limit?service.used/service.limit*100:0;
 return <Card key={service.id} className={`min-w-0 space-y-4 p-5 ${state.variant==="warning"?"border-warning/50":""}`}><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-bold text-primary">{service.initials}</span><div className="min-w-0"><h2 className="text-sm font-semibold">{service.name}</h2><p className="text-xs text-muted-foreground">{service.description}</p></div></div><Badge variant={state.variant}>{state.label}</Badge></div><div className="space-y-2"><div className="flex flex-wrap justify-between gap-2 text-xs"><p className="text-muted-foreground">{service.usageLabel}</p><p className="font-medium tabular-nums">{service.id === "payos" ? `${service.used}%` : `${formatNumber(service.used)} / ${formatNumber(service.limit)} ${service.unit} · ${ratio.toFixed(0)}%`}</p></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={state.variant==="warning"?"h-full bg-warning":"h-full bg-primary"} style={{width:`${Math.min(100,ratio)}%`}}/></div></div><dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-xs"><dt className="text-muted-foreground">Độ trễ p50 (fixture)</dt><dd className="text-right tabular-nums">{formatNumber(service.latencyMs)} ms</dd><dt className="text-muted-foreground">Kiểm tra gần nhất</dt><dd className="text-right tabular-nums">{userDate(service.check.at)}</dd><dt className="text-muted-foreground">Khóa API</dt><dd className="text-right">{service.id==="weather"?"Không cần khóa":"Đã cấu hình (mẫu)"}</dd>{service.id==="booking"&&<><dt className="text-muted-foreground">Khách sạn lỗi đồng bộ</dt><dd className="text-right tabular-nums">{data.affectedHotels.length}</dd></>}</dl><div className="border-t border-border pt-2"><Button size="sm" variant="ghost" disabled={busy||loading||Boolean(error)||scenario!=="normal"} aria-label={`Chi tiết ${service.name}`} onClick={(e)=>{opener.current=e.currentTarget;setSelectedId(service.id);}}>Chi tiết →</Button></div></Card>;
 })}</div>}
 <p className="text-xs text-muted-foreground">Trạng thái và lịch sử kiểm tra giữ trong phiên; reload trang đặt lại fixture. Kiểm tra thành công không xóa lỗi đồng bộ Khách sạn hoặc xác nhận đơn thanh toán.</p>
 {selected&&<IntegrationDrawer service={selected} snapshot={data} period={period} error={error} busy={busy||loading} onCheck={()=>void check([selected.id])} onPause={()=>void pause()} onClose={()=>setSelectedId(null)} onReturnFocus={()=> (opener.current?.isConnected?opener.current:refresh.current)?.focus()}/>}
 </div>;
}
