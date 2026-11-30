import * as React from "react";
import { toast } from "sonner";
import { MagnifyingGlass, Prohibit, ShieldCheck } from "@phosphor-icons/react";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
import { EmptyState } from "@/component/shared/EmptyState";
import { PageHeader } from "@/component/shared/PageHeader";
import { StatusBadge } from "@/component/shared/StatusBadge";
import { Badge } from "@/component/ui/badge";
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
import type { PlatformUser } from "@/types";
import { formatDate } from "@/utils/format";

export default function UsersPage() {
  const [users, setUsers] = React.useState<PlatformUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [tierFilter, setTierFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [targetUser, setTargetUser] = React.useState<PlatformUser | null>(null);
  const [mutating, setMutating] = React.useState(false);

  const debouncedSearch = useDebounce(search, 200);

  React.useEffect(() => {
    adminService.getUsers().then((res) => {
      setUsers(res);
      setLoading(false);
    });
  }, []);

  const filtered = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchQuery =
        !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchTier = tierFilter === "all" || u.tier === tierFilter;
      const matchStatus = statusFilter === "all" || u.status === statusFilter;
      return matchQuery && matchTier && matchStatus;
    });
  }, [users, debouncedSearch, tierFilter, statusFilter]);

  const confirmStatusToggle = async () => {
    if (!targetUser) return;
    setMutating(true);
    try {
      const nextStatus = targetUser.status === "suspended" ? "active" : "suspended";
      const updated = await adminService.updateUserStatus(targetUser.id, nextStatus);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      toast.success(
        nextStatus === "suspended"
          ? `Đã tạm khóa tài khoản ${updated.fullName}.`
          : `Đã kích hoạt lại tài khoản ${updated.fullName}.`
      );
      setTargetUser(null);
    } finally {
      setMutating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý người dùng"
        description="Kiểm soát tài khoản, gói đăng ký, hạn mức AI credits và trạng thái hoạt động."
      />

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
              placeholder="Tìm theo họ tên hoặc email..."
              aria-label="Tìm người dùng"
              className="pl-9"
            />
          </div>
          <Select value={tierFilter} onValueChange={setTierFilter}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Lọc theo gói">
              <SelectValue placeholder="Gói" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả gói</SelectItem>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="explorer">Explorer</SelectItem>
              <SelectItem value="pro">Instinct Pro</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Lọc theo trạng thái">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="active">Hoạt động</SelectItem>
              <SelectItem value="pending">Chờ xử lý</SelectItem>
              <SelectItem value="suspended">Tạm khóa</SelectItem>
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
                title="Không có người dùng khớp bộ lọc"
                description="Thử tìm kiếm với tên khác hoặc xóa bộ lọc đang chọn."
                actionLabel="Xóa bộ lọc"
                onAction={() => {
                  setSearch("");
                  setTierFilter("all");
                  setStatusFilter("all");
                }}
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Người dùng</TableHead>
                  <TableHead>Vai trò</TableHead>
                  <TableHead>Gói</TableHead>
                  <TableHead className="text-right">Chuyến đi</TableHead>
                  <TableHead className="text-right">AI Credits</TableHead>
                  <TableHead>Ngày tham gia</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">{user.fullName}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          user.tier === "pro"
                            ? "warm"
                            : user.tier === "explorer"
                            ? "default"
                            : "secondary"
                        }
                        className="capitalize"
                      >
                        {user.tier}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {user.tripsPlanned}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {user.aiCreditsUsed} / {user.aiCreditsLimit}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(user.joinedAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={user.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {user.role !== "admin" ? (
                        <Button
                          size="sm"
                          variant={user.status === "suspended" ? "outline" : "ghost"}
                          onClick={() => setTargetUser(user)}
                          className={
                            user.status === "suspended"
                              ? "text-success"
                              : "text-destructive hover:text-destructive"
                          }
                        >
                          {user.status === "suspended" ? (
                            <>
                              <ShieldCheck size={15} aria-hidden="true" />
                              <span>Mở khóa</span>
                            </>
                          ) : (
                            <>
                              <Prohibit size={15} aria-hidden="true" />
                              <span>Tạm khóa</span>
                            </>
                          )}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(targetUser)}
        onOpenChange={(open) => {
          if (!open) setTargetUser(null);
        }}
        title={
          targetUser?.status === "suspended"
            ? "Xác nhận mở khóa tài khoản"
            : "Xác nhận tạm khóa tài khoản"
        }
        description={
          targetUser?.status === "suspended"
            ? `Tài khoản ${targetUser?.fullName} (${targetUser?.email}) sẽ được khôi phục quyền truy cập lập lịch trình AI.`
            : `Tài khoản ${targetUser?.fullName} (${targetUser?.email}) sẽ bị tạm ngưng đăng nhập và sử dụng AI credits cho đến khi được mở lại.`
        }
        confirmLabel={targetUser?.status === "suspended" ? "Mở khóa" : "Tạm khóa"}
        destructive={targetUser?.status !== "suspended"}
        isLoading={mutating}
        onConfirm={confirmStatusToggle}
      />
    </div>
  );
}
