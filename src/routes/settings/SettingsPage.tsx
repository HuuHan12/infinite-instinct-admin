import * as React from "react";
import { toast } from "sonner";
import { PageHeader } from "@/component/shared/PageHeader";
import { Button } from "@/component/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/component/ui/card";
import { Input } from "@/component/ui/input";
import { Label } from "@/component/ui/label";
import { Switch } from "@/component/ui/switch";
import { useTheme } from "@/contexts/ThemeContext";

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const [autoFallback, setAutoFallback] = React.useState(true);
  const [alertEmail, setAlertEmail] = React.useState("ops@infiniteinstinct.ai");
  const [latencyThreshold, setLatencyThreshold] = React.useState("1800");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Đã lưu cấu hình vận hành hệ thống.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cài đặt hệ thống"
        description="Tùy chỉnh giao diện, ngưỡng cảnh báo AI và chính sách fallback."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Giao diện &amp; Hiển thị</CardTitle>
            <CardDescription>
              Đồng bộ chế độ sáng/tối trên toàn bộ bảng điều khiển quản trị.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Chế độ tối (Dark Ops Console)</p>
              <p className="text-xs text-muted-foreground">
                Giảm mỏi mắt khi theo dõi biểu đồ và nhật ký AI liên tục.
              </p>
            </div>
            <Switch
              checked={theme === "dark"}
              onCheckedChange={toggleTheme}
              aria-label="Bật chế độ tối"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cảnh báo &amp; Guardrail AI</CardTitle>
            <CardDescription>
              Thiết lập ngưỡng độ trễ P95 và cơ chế chuyển mô hình dự phòng.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Tự động Fallback Model</p>
                  <p className="text-xs text-muted-foreground">
                    Chuyển sang mô hình dự phòng khi Gemini 2.5 Pro vượt giới hạn.
                  </p>
                </div>
                <Switch
                  checked={autoFallback}
                  onCheckedChange={setAutoFallback}
                  aria-label="Tự động Fallback Model"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="latency-threshold">Ngưỡng cảnh báo độ trễ P95 (ms)</Label>
                <Input
                  id="latency-threshold"
                  type="number"
                  value={latencyThreshold}
                  onChange={(e) => setLatencyThreshold(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alert-email">Email nhận cảnh báo sự cố</Label>
                <Input
                  id="alert-email"
                  type="email"
                  value={alertEmail}
                  onChange={(e) => setAlertEmail(e.target.value)}
                />
              </div>

              <Button type="submit">Lưu cài đặt</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
