import { useSearchParams } from "react-router-dom";
import { Info } from "@phosphor-icons/react";
import { PageHeader } from "@/component/shared/PageHeader";
import { Badge } from "@/component/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/component/ui/card";

interface UnderConstructionPageProps {
  title: string;
  group: string;
  routePath: string;
  description: string;
}

export function UnderConstructionPage({
  title,
  group,
  routePath,
  description,
}: UnderConstructionPageProps) {
  const [searchParams] = useSearchParams();
  const activeParams = Array.from(searchParams.entries());

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={<Badge variant="warning">Chưa triển khai • Demo</Badge>}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Info size={18} className="text-primary" aria-hidden="true" />
            <span>Trang mẫu đang chờ thiết kế chi tiết</span>
          </CardTitle>
          <CardDescription>
            Nhóm: <span className="font-medium text-foreground">{group}</span> • Route:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              {routePath}
            </code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            Trang này chưa được triển khai giao diện chi tiết và chưa kết nối backend. Dữ liệu
            chỉ hiển thị sau khi hoàn tất thiết kế ở Giai đoạn C.
          </p>
          {activeParams.length > 0 ? (
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-xs font-semibold text-foreground">
                Bộ lọc chuyển tiếp từ Tổng quan:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeParams.map(([key, value]) => (
                  <Badge key={`${key}-${value}`} variant="outline" className="font-mono text-xs">
                    {key}={value}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
