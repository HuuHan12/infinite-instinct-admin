export type UserRole = "admin" | "moderator" | "user";
export type AdminRole = "ADMIN" | "EDITOR" | "MODERATOR";
export type UserStatus = "active" | "suspended" | "pending";
export type SubscriptionTier = "free" | "explorer" | "pro";

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Moderator" | "Operations Lead" | "AI Analyst" | "Editor";
  roleKey: AdminRole;
  avatarInitials: string;
}

export interface PlatformUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  tier: SubscriptionTier;
  tripsPlanned: number;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  joinedAt: string;
  lastActiveAt: string;
}

export type ContentStatus = "published" | "review" | "draft" | "archived";
export type TravelRegion = "Miền Bắc" | "Miền Trung" | "Miền Nam" | "Quốc tế";

export interface TravelDestination {
  id: string;
  title: string;
  location: string;
  region: TravelRegion;
  category: "Khám phá" | "Nghỉ dưỡng" | "Ẩm thực" | "Phiêu lưu";
  status: ContentStatus;
  aiCurated: boolean;
  rating: number;
  views: number;
  savedCount: number;
  estimatedDays: number;
  updatedAt: string;
  thumbnailGradient: string;
}

export interface SubscriptionPlan {
  id: string;
  tier: SubscriptionTier;
  name: string;
  monthlyPriceVND: number;
  yearlyPriceVND: number;
  aiPlannersPerMonth: number;
  activeSubscribers: number;
  churnRate: number;
  isPopular?: boolean;
  features: string[];
}

export type PaymentStatus = "succeeded" | "pending" | "failed" | "refunded";
export type PaymentMethod = "VNPay" | "MoMo" | "Visa/Mastercard" | "Chuyển khoản";

export interface PaymentTransaction {
  id: string;
  invoiceCode: string;
  userName: string;
  userEmail: string;
  planName: string;
  amountVND: number;
  method: PaymentMethod;
  status: PaymentStatus;
  createdAt: string;
}

export type AILogStatus = "success" | "fallback" | "rate_limited" | "error";

export interface AIRequestLog {
  id: string;
  requestId: string;
  model: "gemini-2.5-pro" | "gemini-2.5-flash" | "gpt-4o-mini-fallback";
  feature: "Lập lịch trình" | "Gợi ý điểm đến" | "Tối ưu chi phí" | "Dịch thuật";
  userEmail: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUSD: number;
  status: AILogStatus;
  createdAt: string;
}

export interface TimeSeriesPoint {
  label: string;
  users: number;
  aiTrips: number;
  revenueMillions: number;
}

export interface AITelemetryPoint {
  time: string;
  latencyP50: number;
  latencyP95: number;
  requestsPerMin: number;
  errorRate: number;
}
