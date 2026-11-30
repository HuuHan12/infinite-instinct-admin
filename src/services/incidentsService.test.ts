import { beforeEach, expect, it } from "vitest";
import { incidentsService, groupIncidents, incidentMetrics } from "./incidentsService";
import { usersService } from "./usersService";
import { INITIAL_AI_LOGS } from "@/mocks/aiLogs";
beforeEach(()=>{usersService.resetMockStore();incidentsService.resetMockStore();});
it("groups linked attempts and counts unique trips without treating plan refusals as incidents",async()=>{
 const data=await incidentsService.list();const metrics=incidentMetrics(data.logs,data.cases,24);
 expect(metrics.trips).toBe(3);expect(metrics.success).toBe(39);expect(metrics.tripCount).toBe(42);
 expect(data.cases.every((c)=>c.records.every((r)=>r.status==="ERROR"))).toBe(true);
 const linked=data.cases.find((c)=>c.tripIds.includes("TRIP-89835"))!;
 expect(linked.records.length).toBe(3);expect(linked.tripIds).toHaveLength(1);
 const copied=structuredClone(INITIAL_AI_LOGS.find((l)=>l.status==="ERROR"&&!l.tripId)!);
 const other={...copied,id:"separate",userId:"another-user",userLabel:copied.userLabel};
 expect(groupIncidents([copied,other])).toHaveLength(2);
});
it("validates ownership and state transitions, preserves original outcomes, and records audit history",async()=>{
 const original=structuredClone(INITIAL_AI_LOGS);let data=await incidentsService.list();let item=data.cases[0];
 const base={id:item.id,version:item.version,actorId:"adm-01",priority:item.priority,assigneeId:"adm-01",reason:"Đã phân công người phụ trách"};
 await expect(incidentsService.update({...base,state:"RESOLVED"})).rejects.toThrow("Cần tiếp nhận");
 await expect(incidentsService.update({...base,state:"IN_PROGRESS",assigneeId:"editor-01"})).rejects.toThrow("không có quyền");
 data=await incidentsService.update({...base,state:"IN_PROGRESS"});item=data.cases.find((c)=>c.id===item.id)!;
 expect(item.notes).toHaveLength(1);expect(item.state).toBe("IN_PROGRESS");
 await expect(incidentsService.update({...base,state:"IN_PROGRESS"})).rejects.toThrow("đã thay đổi");
 data=await incidentsService.update({...base,version:item.version,state:"RESOLVED",reason:"Đã xác minh phương án xử lý"});
 expect(data.cases.find((c)=>c.id===item.id)?.state).toBe("RESOLVED");expect(INITIAL_AI_LOGS).toEqual(original);
});
it("prevents overlapping and duplicate support requests and rejects unauthorized actors",async()=>{
 const {cases}=await incidentsService.list();const item=cases[0];const params={id:item.id,version:item.version,actorId:"adm-01",state:item.state,priority:item.priority,assigneeId:"",reason:"Cần kỹ thuật kiểm tra thêm",request:"support" as const};
 await expect(incidentsService.update({...params,actorId:"editor-01"})).rejects.toThrow("Không đủ quyền");
 const first=incidentsService.update(params);await expect(incidentsService.update(params)).rejects.toThrow("đang được cập nhật");
 const result=await first;const next=result.cases.find((c)=>c.id===item.id)!;
 await expect(incidentsService.update({...params,version:next.version})).rejects.toThrow("đã được ghi nhận");
 expect(next.supportRequested).toBe(true);expect(next.records.every((r)=>r.status==="ERROR")).toBe(true);
});
it("audits configuration changes and preserves explicitly saved case settings",async()=>{
 let data=await incidentsService.list();const item=data.cases[0];
 await incidentsService.update({id:item.id,version:item.version,actorId:"adm-01",state:"IN_PROGRESS",priority:"LOW",assigneeId:"adm-01",reason:"Phân công xử lý hồ sơ mẫu"});
 data=await incidentsService.configure({actorId:"adm-01",version:1,overdueHours:12,defaultPriority:"HIGH",defaultAssigneeId:"adm-02",reason:"Điều chỉnh quy trình vận hành"});
 expect(data.config.history).toHaveLength(1);expect(data.cases.find((c)=>c.id===item.id)?.priority).toBe("LOW");
 expect(data.cases.find((c)=>c.id!==item.id)?.priority).toBe("HIGH");
 await expect(incidentsService.configure({actorId:"adm-01",version:2,overdueHours:0,defaultPriority:"HIGH",defaultAssigneeId:"",reason:"Kiểm tra ngưỡng không hợp lệ"})).rejects.toThrow("1–168");
});
