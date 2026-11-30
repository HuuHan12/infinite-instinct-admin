import type { IncidentState, IncidentCategory, IncidentPriority } from "@/types/incidents";
export const INCIDENT_STATES:Record<IncidentState,string>={OPEN:"Chờ tiếp nhận",IN_PROGRESS:"Đang xử lý",RESOLVED:"Đã xử lý",DISMISSED:"Bỏ qua"};
export const INCIDENT_PRIORITIES:Record<IncidentPriority,string>={HIGH:"Cao",MEDIUM:"Trung bình",LOW:"Thấp"};
export const INCIDENT_CATEGORIES:Record<IncidentCategory,string>={HOTELS:"Nguồn khách sạn",WEATHER:"Thông tin thời tiết",TIMEOUT:"Xử lý quá thời gian",OTHER:"Xử lý lịch trình"};
export const TOOL_LABELS:Record<string,string>={search_hotels:"Tìm khách sạn",search_places:"Tìm địa điểm",create_itinerary:"Tạo lịch trình",get_weather:"Lấy thông tin thời tiết",get_billing_info:"Kiểm tra quyền sử dụng gói"};
export function activityLabel(tool:string){return TOOL_LABELS[tool]??"Tác vụ hỗ trợ lịch trình";}
