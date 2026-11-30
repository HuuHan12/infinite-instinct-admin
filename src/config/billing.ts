export const PLAN_PRICES = { FREE: 0, PREMIUM: 99000, PRO: 199000 } as const;
export const ORDER_STATUS_LABELS = { CONFIRMED: "Đã xác nhận", PENDING: "Chờ thanh toán", EXPIRED: "Hết hạn", CANCELLED: "Đã hủy", REVIEW: "Cần đối soát" } as const;
export const ORDER_KIND_LABELS = { NEW: "Đăng ký mới", RENEWAL: "Gia hạn", UPGRADE: "Nâng cấp Premium → Pro" } as const;
