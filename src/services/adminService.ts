import {
  MOCK_AI_LOGS,
  MOCK_AI_TELEMETRY,
  MOCK_DESTINATIONS,
  MOCK_PAYMENTS,
  MOCK_SUBSCRIPTIONS,
  MOCK_TIME_SERIES,
  MOCK_USERS,
} from "@/mocks/data";
import type {
  AIRequestLog,
  AITelemetryPoint,
  ContentStatus,
  PaymentTransaction,
  PlatformUser,
  SubscriptionPlan,
  TimeSeriesPoint,
  TravelDestination,
  UserStatus,
} from "@/types";

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

let usersStore = [...MOCK_USERS];
let destinationsStore = [...MOCK_DESTINATIONS];

export const adminService = {
  async getDashboardOverview(): Promise<{
    timeSeries: TimeSeriesPoint[];
    recentPayments: PaymentTransaction[];
    recentAILogs: AIRequestLog[];
    kpis: {
      activeUsers: number;
      aiTripsThisMonth: number;
      mrrVND: number;
      aiSuccessRate: number;
    };
  }> {
    await delay(180);
    return {
      timeSeries: MOCK_TIME_SERIES,
      recentPayments: MOCK_PAYMENTS.slice(0, 4),
      recentAILogs: MOCK_AI_LOGS.slice(0, 4),
      kpis: {
        activeUsers: 4240,
        aiTripsThisMonth: 9870,
        mrrVND: 346000000,
        aiSuccessRate: 98.4,
      },
    };
  },

  async getUsers(): Promise<PlatformUser[]> {
    await delay(180);
    return [...usersStore];
  },

  async updateUserStatus(userId: string, status: UserStatus): Promise<PlatformUser> {
    await delay(200);
    usersStore = usersStore.map((u) => (u.id === userId ? { ...u, status } : u));
    const updated = usersStore.find((u) => u.id === userId);
    if (!updated) throw new Error("Không tìm thấy người dùng");
    return updated;
  },

  async getDestinations(): Promise<TravelDestination[]> {
    await delay(180);
    return [...destinationsStore];
  },

  async updateDestinationStatus(
    id: string,
    status: ContentStatus
  ): Promise<TravelDestination> {
    await delay(200);
    destinationsStore = destinationsStore.map((d) =>
      d.id === id ? { ...d, status, updatedAt: new Date().toISOString() } : d
    );
    const updated = destinationsStore.find((d) => d.id === id);
    if (!updated) throw new Error("Không tìm thấy điểm đến");
    return updated;
  },

  async getSubscriptions(): Promise<SubscriptionPlan[]> {
    await delay(160);
    return [...MOCK_SUBSCRIPTIONS];
  },

  async getPayments(): Promise<PaymentTransaction[]> {
    await delay(180);
    return [...MOCK_PAYMENTS];
  },

  async getAIMonitoring(): Promise<{
    telemetry: AITelemetryPoint[];
    logs: AIRequestLog[];
  }> {
    await delay(180);
    return {
      telemetry: [...MOCK_AI_TELEMETRY],
      logs: [...MOCK_AI_LOGS],
    };
  },
};
