import type { Integration, IntegrationId } from "@/types/system";
export const SYSTEM_SNAPSHOT_AT = "2026-11-30T20:00:00+07:00";
const rows: Array<[IntegrationId,string,string,string,string,string,number,number,string,number,string]> = [
 ["openai","OpenAI","AI","Tạo lịch trình, embeddings","api.openai.com","Chi phí tháng 11",3180000,5000000,"đ",1240,"Lỗi kết nối có thể làm gián đoạn tạo lịch trình và cập nhật embedding."],
 ["weather","Open-Meteo","OM","Dự báo thời tiết","api.open-meteo.com","Lượt gọi hôm nay",1932,10000,"lượt",210,"Lỗi kết nối làm thiếu thông tin thời tiết; dữ liệu cũ được giữ và gắn thời điểm cập nhật."],
 ["booking","Booking/RapidAPI","BK","Tìm khách sạn","booking-com.p.rapidapi.com","Hạn mức đồng bộ cache tháng 11",12,20,"request",612,"Khi hết hạn mức hoặc tạm dừng, giữ cache cũ; không đồng bộ mới. Dữ liệu nhập thủ công được bảo toàn."],
 ["payos","payOS","pO","Thanh toán · nhận tiền ACB ••••6821","api-merchant.payos.vn","Webhook hợp lệ trong 7 ngày",100,100,"%",182,"Sự cố thanh toán không được xử lý bằng xác nhận tiền thủ công; chờ đối soát và webhook đã xác thực."],
];
export const INITIAL_INTEGRATIONS: Integration[] = rows.map(([id,name,initials,description,endpoint,usageLabel,used,limit,unit,latencyMs,impact]) => {
 const check = { id: `${id}-check-0`, at: "2026-11-30T19:40:00+07:00", ok: true, latencyMs, httpStatus: 200, message: "Kết nối fixture thành công; không gọi dịch vụ thật." };
 let daily = Array.from({length:30},(_,i)=>({label: `${i+1}/11`,value: id === "booking" ? (i%3 === 0 ? 1:0) : id === "payos" ? 1+i%4 : id === "openai" ? 60000+i*2200 : 1200+i*20}));
 if(id==="openai") { const total=daily.reduce((n,d)=>n+d.value,0); daily=daily.map((d)=>({...d,value:Math.floor(d.value/total*used)})); daily[29].value+=used-daily.reduce((n,d)=>n+d.value,0); }
 if(id==="weather") daily[29].value=used;
 return { id,name,initials,description,endpoint,keyLabel:id === "weather" ? "Không cần khóa (fixture)" : "Đã cấu hình (mô phỏng) · chỉ hiển thị trạng thái", health:"healthy",check,history:[check],usageLabel,used,limit,unit,resetLabel: id === "weather" ? "01/12/2026 00:00 (mốc mẫu)" : "01/12/2026 00:00",latencyMs,impact,usage:{today:daily.slice(-1),"7d":daily.slice(-7),"30d":daily} };
});
