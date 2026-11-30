import type { AIActivityLog } from "./aiLogs";
export type IncidentState = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "DISMISSED";
export type IncidentPriority = "HIGH" | "MEDIUM" | "LOW";
export type IncidentCategory = "HOTELS" | "WEATHER" | "TIMEOUT" | "OTHER";
export interface IncidentEvent { id:string; actor:string; at:string; text:string; }
export interface IncidentCase {
 id:string; category:IncidentCategory; title:string; impact:string; recommendation:string;
 records:AIActivityLog[]; firstAt:string; lastAt:string; tripIds:string[]; userIds:string[];
 state:IncidentState; priority:IncidentPriority; assigneeId:string; notes:IncidentEvent[];
 supportRequested:boolean; retryRequested:boolean; version:number;
}
export interface OperationsConfig { overdueHours:number; defaultPriority:IncidentPriority; defaultAssigneeId:string; version:number; history:IncidentEvent[]; }
export interface OperationsSnapshot { logs:AIActivityLog[]; cases:IncidentCase[]; config:OperationsConfig; staff:Array<{id:string;name:string}>; }
