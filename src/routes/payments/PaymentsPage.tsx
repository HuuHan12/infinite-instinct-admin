import * as React from "react";
import { toast } from "sonner";
import {
  CheckCircle,
  CreditCard,
  DownloadSimple,
  MagnifyingGlass,
  WarningCircle,
} from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { PageHeader } from "@/component/shared/PageHeader";
import { StatCard } from "@/component/shared/StatCard";
import { StatusBadge } from "@/component/shared/StatusBadge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
import { Input } from "@/component/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Skeleton } from "@/component/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/component/ui/table";
import { useDebounce } from "@/hooks/useDebounce";
import { adminService } from "@/services/adminService";
import type { PaymentTransaction } from "@/types";
import { formatDateTime, formatVND } from "@/utils/format";

export default function PaymentsPage() {
  const [payments, setPayments] = React.useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const debouncedSearch = useDebounce(search, 200);

  React.useEffect(() => {
    adminService.getPayments().then((res) => {
      setPayments(res);
      setLoading(false);
    });
  }, []);

  const filtered = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return payments.filter((p) => {
      const matchQuery =
        !q ||
        p.invoiceCode.toLowerCase().includes(q) ||
        p.userName.toLowerCase().includes(q) ||
        p.userEmail.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || p.status === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [payments, debouncedSearch, statusFilter]);

  const totals = React.useMemo(() => {
    const succeeded = payments
      .filter((p) => p.status === "succeeded")
      .reduce((acc, p) => acc + p.amountVND, 0);
    const pendingCount = payments.filter((p) => p.status === "pending").length;
    const failedCount = payments.filter((p) => p.status === "failed").length;
    return { succeeded, pendingCount, failedCount };
  }, [payments]);

  const handleExportCSV = () => {
    const header = "MaHoaDon,KhachHang,Email,Goi,SoTienVND,PhuongThuc,TrangThai,ThoiGian\n";
    const rows = filtered
      .map(
        (p) =>
          `${p.invoiceCode},"${p.userName}",${p.userEmail},"${p.planName}",${p.amountVND},${p.method},${p.status},${p.createdAt}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "infinite-instinct-payments.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Đã xuất danh sách giao dịch ra tệp CSV.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thanh toán &amp; Hóa đơn"
        description="Quản lý dòng tiền, đối soát cổng VNPay/MoMo/Thẻ và xuất báo cáo giao dịch."
        actions={
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <DownloadSimple size={16} aria-hidden="true" />
            <span>Xuất CSV</span>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Tổng thu thành công"
          value={formatVND(totals.succeeded)}
          trend="up"
          delta="Mẫu hiện tại"
          icon={<CheckCircle size={20} weight="duotone" />}
        />
        <StatCard
          title="Đang chờ đối soát"
          value={`${totals.pendingCount} giao dịch`}
          icon={<CreditCard size={20} weight="duotone" />}
        />
        <StatCard
          title="Giao dịch lỗi / cần kiểm tra"
          value={`${totals.failedCount} giao dịch`}
          icon={<WarningCircle size={20} weight="duotone" />}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hóa đơn, tên khách hàng hoặc email..."
              aria-label="Tìm giao dịch thanh toán"
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Lọc theo trạng thái">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="succeeded">Thành công</SelectItem>
              <SelectItem value="pending">Chờ xử lý</SelectItem>
              <SelectItem value="failed">Thất bại</SelectItem>
              <SelectItem value="refunded">Đã hoàn tiền</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 sm:p-2">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Không có giao dịch phù hợp"
                description="Không tìm thấy hóa đơn nào khớp với từ khóa hoặc trạng thái đã chọn."
                actionLabel="Xóa bộ lọc"
                onAction={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã hóa đơn</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Gói</TableHead>
                  <TableHead>Phương thức</TableHead>
                  <TableHead className="text-right">Số tiền</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {tx.invoiceCode}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">{tx.userName}</p>
                        <p className="text-xs text-muted-foreground">{tx.userEmail}</p>
                      </div>
                    </TableCell>
                    <TableCell>{tx.planName}</TableCell>
                    <TableCell className="text-muted-foreground">{tx.method}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatVND(tx.amountVND)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDateTime(tx.createdAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={tx.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
