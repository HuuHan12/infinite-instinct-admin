import { beforeEach, expect, it } from "vitest";
import { systemService, integrationState } from "./systemService";
import { hotelsService } from "./hotelsService";
import { usersService } from "./usersService";
beforeEach(()=>{hotelsService.resetMockStore();systemService.resetMockStore();usersService.resetMockStore();});
it("shares Booking quota and preserves failed hotels after a successful probe",async()=>{
 hotelsService.setUsedQuotaForTest(19);
 const before=await systemService.snapshot();const booking=before.services.find((s)=>s.id==="booking")!;
 expect(booking.used).toBe(19);expect(integrationState(booking).label).toBe("Gần hết hạn mức");
 expect(booking.usage["30d"].reduce((n,d)=>n+d.value,0)).toBe(19);
 const next=await systemService.check("booking","adm-01");
 expect(next.affectedHotels).toEqual(before.affectedHotels);
 expect(next.services.find((s)=>s.id==="booking")?.used).toBe(19);
 const openai=next.services.find((s)=>s.id==="openai")!;
 expect(openai.usage["30d"].reduce((n,d)=>n+d.value,0)).toBe(openai.used);
});
it("records failed connection separately from cache and permits recovery",async()=>{
 const before=await systemService.snapshot();
 const failed=await systemService.check("booking","adm-01","failure");
 const booking=failed.services.find((s)=>s.id==="booking")!;
 expect(integrationState(booking).label).toBe("Mất kết nối");
 expect(booking.history).toHaveLength(2);expect(failed.affectedHotels).toEqual(before.affectedHotels);
 const recovered=await systemService.check("booking","adm-01");
 expect(recovered.services.find((s)=>s.id==="booking")?.check.ok).toBe(true);
});
it("blocks overlapping probes, unauthorized actions, and pauses actual mock cache sync",async()=>{
 await expect(systemService.check("openai","mod-01")).rejects.toThrow("Không đủ quyền");
 const checking=systemService.check("openai","adm-01");
 await expect(systemService.check("openai","adm-01")).rejects.toThrow("đang được kiểm tra");await checking;
 const before=await hotelsService.getHotels();
 await systemService.pauseBooking(true,"adm-01");
 await expect(hotelsService.syncBookingCache({scope:"booking_all"})).rejects.toThrow("đang tạm dừng");
 expect(await hotelsService.getHotels()).toEqual(before);
 await systemService.pauseBooking(false,"adm-01");
 expect(hotelsService.isBookingSyncPaused()).toBe(false);
});
