import * as React from "react";
import { Check, Crown, Sparkle, Users } from "@phosphor-icons/react";
import { PageHeader } from "@/component/shared/PageHeader";
import { Badge } from "@/component/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/component/ui/card";
import { Skeleton } from "@/component/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/component/ui/tabs";
import { adminService } from "@/services/adminService";
import type { SubscriptionPlan } from "@/types";
import { formatNumber, formatVND } from "@/utils/format";

export default function SubscriptionsPage() {
  const [plans, setPlans] = React.useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [cycle, setCycle] = React.useState<"monthly" | "yearly">("monthly");

  React.useEffect(() => {
    adminService.getSubscriptions().then((res) => {
      setPlans(res);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý gói đăng ký"
        description="Cấu hình hạn mức AI planner, theo dõi số lượng thuê bao và tỷ lệ rời bỏ theo từng gói."
        actions={
          <Tabs
            value={cycle}
            onValueChange={(v) => setCycle(v as "monthly" | "yearly")}
          >
            <TabsList>
              <TabsTrigger value="monthly">Theo tháng</TabsTrigger>
              <TabsTrigger value="yearly">Theo năm (-17%)</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      {loading ? (
        <div className="grid gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {plans.map((plan) => {
            const price =
              cycle === "monthly" ? plan.monthlyPriceVND : plan.yearlyPriceVND;
            return (
              <Card
                key={plan.id}
                className={
                  plan.isPopular ? "border-primary ring-1 ring-primary/30" : undefined
                }
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Crown
                        size={18}
                        weight="duotone"
                        className="text-primary"
                        aria-hidden="true"
                      />
                      <span>{plan.name}</span>
                    </CardTitle>
                    {plan.isPopular ? <Badge variant="default">Phổ biến</Badge> : null}
                  </div>
                  <CardDescription>
                    Hạn mức{" "}
                    <span className="font-semibold text-foreground tabular-nums">
                      {plan.aiPlannersPerMonth}
                    </span>{" "}
                    lịch trình AI / tháng
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                  <div>
                    <p className="text-2xl font-semibold text-foreground tabular-nums">
                      {price === 0 ? "Miễn phí" : formatVND(price)}
                    </p>
                    {price > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        / {cycle === "monthly" ? "tháng" : "năm"}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/60 p-3 text-xs">
                    <div>
                      <p className="flex items-center gap-1 text-muted-foreground">
                        <Users size={13} aria-hidden="true" />
                        Thuê bao
                      </p>
                      <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                        {formatNumber(plan.activeSubscribers)}
                      </p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1 text-muted-foreground">
                        <Sparkle size={13} aria-hidden="true" />
                        Churn rate
                      </p>
                      <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                        {plan.churnRate}%
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          size={15}
                          weight="bold"
                          className="mt-0.5 shrink-0 text-success"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
