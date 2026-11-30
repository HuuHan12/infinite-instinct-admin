import * as React from "react";
import { toast } from "sonner";
import {
  BookmarkSimple,
  Check,
  Eye,
  MagnifyingGlass,
  MapPin,
  Sparkle,
  Star,
} from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { PageHeader } from "@/component/shared/PageHeader";
import { StatusBadge } from "@/component/shared/StatusBadge";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/component/ui/card";
import { Input } from "@/component/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Skeleton } from "@/component/ui/skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { adminService } from "@/services/adminService";
import type { ContentStatus, TravelDestination } from "@/types";
import { formatCompactNumber, formatDate } from "@/utils/format";

export default function ExplorePage() {
  const [items, setItems] = React.useState<TravelDestination[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [regionFilter, setRegionFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const debouncedSearch = useDebounce(search, 200);

  React.useEffect(() => {
    adminService.getDestinations().then((res) => {
      setItems(res);
      setLoading(false);
    });
  }, []);

  const filtered = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return items.filter((item) => {
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      const matchRegion = regionFilter === "all" || item.region === regionFilter;
      const matchStatus = statusFilter === "all" || item.status === statusFilter;
      return matchQuery && matchRegion && matchStatus;
    });
  }, [items, debouncedSearch, regionFilter, statusFilter]);

  const handleStatusChange = async (id: string, nextStatus: ContentStatus) => {
    const updated = await adminService.updateDestinationStatus(id, nextStatus);
    setItems((prev) => prev.map((d) => (d.id === id ? updated : d)));
    toast.success(`Đã cập nhật trạng thái "${updated.title}".`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nội dung du lịch &amp; Explore"
        description="Kiểm duyệt điểm đến, lịch trình gợi ý bởi AI và theo dõi mức độ tương tác."
      />

      {/* Filters */}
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
              placeholder="Tìm theo tên lịch trình hoặc tỉnh/quốc gia..."
              aria-label="Tìm nội dung du lịch"
              className="pl-9"
            />
          </div>
          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Lọc theo khu vực">
              <SelectValue placeholder="Khu vực" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả khu vực</SelectItem>
              <SelectItem value="Miền Bắc">Miền Bắc</SelectItem>
              <SelectItem value="Miền Trung">Miền Trung</SelectItem>
              <SelectItem value="Miền Nam">Miền Nam</SelectItem>
              <SelectItem value="Quốc tế">Quốc tế</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Lọc theo trạng thái">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="published">Đã xuất bản</SelectItem>
              <SelectItem value="review">Chờ duyệt</SelectItem>
              <SelectItem value="draft">Bản nháp</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Không tìm thấy nội dung phù hợp"
          description="Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc khu vực, trạng thái."
          actionLabel="Đặt lại bộ lọc"
          onAction={() => {
            setSearch("");
            setRegionFilter("all");
            setStatusFilter("all");
          }}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <Card key={item.id} className="flex flex-col overflow-hidden">
              <div
                className={`relative h-32 bg-gradient-to-br ${item.thumbnailGradient} p-4 text-white`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="bg-white/20 text-white border-white/25 backdrop-blur-xs">
                    {item.region}
                  </Badge>
                  {item.aiCurated ? (
                    <Badge className="bg-slate-950/55 text-white border-white/20 backdrop-blur-xs">
                      <Sparkle size={12} weight="fill" aria-hidden="true" />
                      <span>AI Curated</span>
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-8 flex items-center gap-1.5 text-xs font-medium text-white/95">
                  <MapPin size={14} weight="fill" aria-hidden="true" />
                  <span>
                    {item.location} • {item.estimatedDays} ngày
                  </span>
                </div>
              </div>

              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="line-clamp-2 text-base">{item.title}</CardTitle>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <StatusBadge status={item.status} />
                  <Badge variant="outline">{item.category}</Badge>
                </div>
              </CardHeader>

              <CardContent className="flex-1 pb-4">
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/60 p-2.5 text-center text-xs">
                  <div>
                    <p className="text-muted-foreground">Đánh giá</p>
                    <p className="mt-0.5 flex items-center justify-center gap-1 font-semibold tabular-nums">
                      <Star size={13} weight="fill" className="text-amber-500" aria-hidden="true" />
                      {item.rating}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Lượt xem</p>
                    <p className="mt-0.5 flex items-center justify-center gap-1 font-semibold tabular-nums">
                      <Eye size={13} aria-hidden="true" />
                      {formatCompactNumber(item.views)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Đã lưu</p>
                    <p className="mt-0.5 flex items-center justify-center gap-1 font-semibold tabular-nums">
                      <BookmarkSimple size={13} aria-hidden="true" />
                      {formatCompactNumber(item.savedCount)}
                    </p>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                <span>Cập nhật: {formatDate(item.updatedAt)}</span>
                {item.status !== "published" ? (
                  <Button
                    size="sm"
                    onClick={() => handleStatusChange(item.id, "published")}
                  >
                    <Check size={14} weight="bold" aria-hidden="true" />
                    <span>Xuất bản</span>
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange(item.id, "review")}
                  >
                    Đưa vào duyệt
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
