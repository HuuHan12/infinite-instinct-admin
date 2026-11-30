import { usePageWriteAccess } from "@/hooks/usePageWriteAccess";
import * as React from "react";
import { toast } from "sonner";
import { Article, MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
import { EmptyState } from "@/component/shared/EmptyState";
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
import { cn } from "@/lib/utils";
import {
  BLOG_STATUS_LABELS,
  getBlogStatusBadgeVariant,
  MOCK_BLOGS_REFERENCE_NOW_ISO,
} from "@/mocks/blogs";
import { BlogPreviewPane } from "@/routes/blogs/components/BlogPreviewPane";
import { blogsService } from "@/services/blogsService";
import type { BlogPostItem, BlogStatus, BlogTimeRange } from "@/types/blogs";
import { formatNumber } from "@/utils/format";

const PAGE_SIZE = 5;

const TIME_RANGE_LABELS: Record<BlogTimeRange, string> = {
  all: "Ngày gửi: Tất cả",
  "24h": "Ngày gửi: 24 giờ qua",
  "7d": "Ngày gửi: 7 ngày qua",
  "30d": "Ngày gửi: 30 ngày qua",
};

function matchesSubmittedTimeRange(
  submittedAtIso: string,
  range: BlogTimeRange
): boolean {
  if (range === "all") return true;
  const submittedMs = Date.parse(submittedAtIso);
  const refMs = Date.parse(MOCK_BLOGS_REFERENCE_NOW_ISO);
  if (Number.isNaN(submittedMs) || Number.isNaN(refMs)) return true;
  const elapsedHours = (refMs - submittedMs) / 3_600_000;
  if (range === "24h") return elapsedHours <= 24;
  if (range === "7d") return elapsedHours <= 24 * 7;
  return elapsedHours <= 24 * 30;
}

function matchesBlogFilters(
  post: BlogPostItem,
  filters: {
    tab: BlogStatus;
    search: string;
    timeRange: BlogTimeRange;
    topic: string;
  }
): boolean {
  if (post.status !== filters.tab) return false;
  if (filters.topic !== "all" && post.topic !== filters.topic) return false;
  if (!matchesSubmittedTimeRange(post.submittedAtIso, filters.timeRange)) {
    return false;
  }
  const q = filters.search.trim().toLowerCase();
  if (q) {
    const hay = `${post.title} ${post.authorUsername}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export default function BlogsPage() {
  const canWrite = usePageWriteAccess("/admin/blogs");
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [posts, setPosts] = React.useState<BlogPostItem[]>([]);

  // Tabs & Filters
  const [activeTab, setActiveTab] = React.useState<BlogStatus>("pending");
  const [searchInput, setSearchInput] = React.useState("");
  const [timeRangeFilter, setTimeRangeFilter] =
    React.useState<BlogTimeRange>("30d");
  const [topicFilter, setTopicFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  // Selection & Mobile Navigation
  const [selectedPostId, setSelectedPostId] = React.useState<string | null>(
    null
  );
  const [mobileView, setMobileView] = React.useState<"list" | "detail">("list");
  const [statusNotice, setStatusNotice] = React.useState<string | null>(null);

  // Internal Note Drafts & Unsaved Guard
  const [noteDraftById, setNoteDraftById] = React.useState<
    Record<string, string>
  >({});
  const [pendingNavAction, setPendingNavAction] = React.useState<
    (() => void) | null
  >(null);
  const [actionInFlight, setActionInFlight] = React.useState(false);

  const loadPosts = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await blogsService.getPosts("normal");
      setPosts(list);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách bài viết."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    blogsService
      .getPosts("normal")
      .then((list) => {
        if (active) setPosts(list);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Không thể tải danh sách bài viết."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const counts = React.useMemo(() => {
    let pending = 0;
    let published = 0;
    let hidden = 0;
    for (const p of posts) {
      if (p.status === "pending") pending += 1;
      else if (p.status === "published") published += 1;
      else hidden += 1;
    }
    return { pending, published, hidden, total: posts.length };
  }, [posts]);

  const topics = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) set.add(p.topic);
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [posts]);

  const filteredPosts = React.useMemo(
    () =>
      posts.filter((p) =>
        matchesBlogFilters(p, {
          tab: activeTab,
          search: searchInput,
          timeRange: timeRangeFilter,
          topic: topicFilter,
        })
      ),
    [posts, activeTab, searchInput, timeRangeFilter, topicFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPosts = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredPosts.slice(start, start + PAGE_SIZE);
  }, [filteredPosts, safePage]);

  const activeSelectedPost = React.useMemo(() => {
    if (filteredPosts.length === 0) return null;
    if (selectedPostId) {
      const found = filteredPosts.find((p) => p.id === selectedPostId);
      if (found) return found;
    }
    return filteredPosts[0];
  }, [filteredPosts, selectedPostId]);

  const activePostId = activeSelectedPost?.id ?? null;
  const internalNoteDraft = activeSelectedPost
    ? (noteDraftById[activeSelectedPost.id] ?? activeSelectedPost.internalNote)
    : "";

  const setInternalNoteDraftForActive = (val: string) => {
    if (!activeSelectedPost) return;
    setNoteDraftById((prev) => ({ ...prev, [activeSelectedPost.id]: val }));
  };

  const clearDraftForPost = (postId: string) => {
    setNoteDraftById((prev) => {
      if (!(postId in prev)) return prev;
      const next = { ...prev };
      delete next[postId];
      return next;
    });
  };

  const hasUnsavedNote = Boolean(
    activeSelectedPost &&
      noteDraftById[activeSelectedPost.id] !== undefined &&
      noteDraftById[activeSelectedPost.id] !== activeSelectedPost.internalNote
  );

  React.useEffect(() => {
    if (!hasUnsavedNote) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedNote]);

  const guardUnsavedAndRun = (action: () => void) => {
    if (hasUnsavedNote) {
      setPendingNavAction(() => action);
      return;
    }
    action();
  };

  const handleSelectPost = (postId: string) => {
    if (postId === activePostId) {
      setMobileView("detail");
      return;
    }
    guardUnsavedAndRun(() => {
      setStatusNotice(null);
      setSelectedPostId(postId);
      setMobileView("detail");
    });
  };

  const handleFilterChange = (updater: () => void) => {
    guardUnsavedAndRun(() => {
      setStatusNotice(null);
      updater();
      setPage(1);
    });
  };

  const hasActiveFilter =
    searchInput.trim() !== "" ||
    timeRangeFilter !== "all" ||
    topicFilter !== "all";

  const handleClearFilters = () => {
    handleFilterChange(() => {
      setSearchInput("");
      setTimeRangeFilter("all");
      setTopicFilter("all");
    });
  };

  const applyUpdatedPost = (updated: BlogPostItem) => {
    const nextPosts = posts.map((p) => (p.id === updated.id ? updated : p));
    setPosts(nextPosts);

    const stillMatches = matchesBlogFilters(updated, {
      tab: activeTab,
      search: searchInput,
      timeRange: timeRangeFilter,
      topic: topicFilter,
    });

    if (!stillMatches) {
      const nextFiltered = nextPosts.filter((p) =>
        matchesBlogFilters(p, {
          tab: activeTab,
          search: searchInput,
          timeRange: timeRangeFilter,
          topic: topicFilter,
        })
      );
      setStatusNotice(
        `Bài viết "${updated.title}" đã chuyển sang "${
          BLOG_STATUS_LABELS[updated.status]
        }" và không còn nằm trong tab "${BLOG_STATUS_LABELS[activeTab]}".`
      );
      setSelectedPostId(nextFiltered[0]?.id ?? null);
      if (nextFiltered.length === 0) {
        setMobileView("list");
      }
    } else {
      setStatusNotice(null);
      setSelectedPostId(updated.id);
    }
  };

  const handleApprove = async (postId: string) => {
    if (!canWrite || actionInFlight) return;
    setActionInFlight(true);
    try {
      const updated = await blogsService.approvePost(postId, {
        internalNote: internalNoteDraft,
      });
      clearDraftForPost(postId);
      applyUpdatedPost(updated);
      toast.success(`Đã duyệt đăng bài viết "${updated.title}" (demo).`);
    } finally {
      setActionInFlight(false);
    }
  };

  const handleHide = async (postId: string, reason: string, note: string) => {
    if (!canWrite || actionInFlight) return;
    setActionInFlight(true);
    try {
      const updated = await blogsService.hidePost(postId, {
        reason,
        internalNote: note,
      });
      clearDraftForPost(postId);
      applyUpdatedPost(updated);
      toast.success(`Đã ẩn bài viết "${updated.title}" (demo).`);
    } finally {
      setActionInFlight(false);
    }
  };

  const handleReconsider = async (postId: string) => {
    if (!canWrite || actionInFlight) return;
    setActionInFlight(true);
    try {
      const updated = await blogsService.reconsiderPost(postId, {
        internalNote: internalNoteDraft,
      });
      clearDraftForPost(postId);
      applyUpdatedPost(updated);
      toast.success(`Đã đưa bài viết "${updated.title}" về Chờ duyệt.`);
    } finally {
      setActionInFlight(false);
    }
  };

  const startIdx =
    filteredPosts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filteredPosts.length);

  return (
    <div className="@container/blogs min-w-0 space-y-4">
      {!canWrite && <p role="status" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">Chế độ chỉ xem: anh có thể tra cứu và lọc dữ liệu; thao tác cập nhật không khả dụng với vai trò này.</p>}
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-[28px] font-semibold leading-[1.3] text-foreground">
          Blog cộng đồng
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          <span>{formatNumber(counts.total)} bài viết</span>
          <span className="mx-1.5">·</span>
          <span className="font-medium text-primary">Dữ liệu mẫu</span>
        </p>
      </div>

      {/* Status Tabs */}
      <div
        role="tablist"
        aria-label="Trạng thái bài viết"
        className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border"
      >
        {(
          [
            { key: "pending", label: "Chờ duyệt", count: counts.pending },
            { key: "published", label: "Đã đăng", count: counts.published },
            { key: "hidden", label: "Đã ẩn", count: counts.hidden },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                handleFilterChange(() => setActiveTab(tab.key))
              }
              className={cn(
                "-mb-px flex cursor-pointer items-center gap-2 border-b-2 pb-2.5 text-sm font-medium transition-colors",
                active
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-xs tabular-nums",
                  active
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {formatNumber(tab.count)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-xs">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Tìm bài viết"
            value={searchInput}
            onChange={(e) =>
              handleFilterChange(() => setSearchInput(e.target.value))
            }
            placeholder="Tìm tiêu đề, tác giả..."
            className="pl-9"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:items-center">
          <Select
            value={timeRangeFilter}
            onValueChange={(v) =>
              handleFilterChange(() => setTimeRangeFilter(v as BlogTimeRange))
            }
          >
            <SelectTrigger
              aria-label="Lọc theo ngày gửi"
              className="w-full lg:w-[200px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{TIME_RANGE_LABELS.all}</SelectItem>
              <SelectItem value="24h">{TIME_RANGE_LABELS["24h"]}</SelectItem>
              <SelectItem value="7d">{TIME_RANGE_LABELS["7d"]}</SelectItem>
              <SelectItem value="30d">{TIME_RANGE_LABELS["30d"]}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={topicFilter}
            onValueChange={(v) =>
              handleFilterChange(() => setTopicFilter(v))
            }
          >
            <SelectTrigger
              aria-label="Lọc chủ đề"
              className="w-full lg:w-[190px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Chủ đề: Tất cả</SelectItem>
              {topics.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasActiveFilter ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="justify-start text-primary hover:text-primary"
            >
              Xóa lọc
            </Button>
          ) : null}
        </div>
      </div>

      {statusNotice ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-2.5 text-xs text-foreground"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            className="cursor-pointer font-medium text-primary hover:underline"
            onClick={() => setStatusNotice(null)}
          >
            Đã hiểu
          </button>
        </div>
      ) : null}

      {/* Main Master-Detail Content */}
      {loading ? (
        <div className="grid gap-4 @[960px]/blogs:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Skeleton className="h-[460px] rounded-xl" />
          <Skeleton className="h-[460px] rounded-xl" />
        </div>
      ) : loadError ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Không thể tải danh sách bài viết"
              description={loadError}
              icon={<WarningCircle size={24} className="text-destructive" />}
              actionLabel="Thử lại"
              onAction={() => void loadPosts()}
            />
          </CardContent>
        </Card>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Chưa có bài viết cộng đồng nào"
              description="Khi người dùng gửi bài viết mới, danh sách chờ duyệt sẽ xuất hiện tại đây."
              icon={<Article size={24} />}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-4 @[960px]/blogs:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          {/* Left Table */}
          <Card
            className={cn(
              "min-w-0 max-w-full overflow-hidden",
              mobileView === "detail" && "hidden @[960px]/blogs:block"
            )}
          >
            {filteredPosts.length === 0 ? (
              <CardContent className="p-6">
                <EmptyState
                  title="Không tìm thấy bài viết phù hợp"
                  description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc ngày gửi/chủ đề."
                  icon={<MagnifyingGlass size={22} />}
                  actionLabel={hasActiveFilter ? "Xóa lọc" : undefined}
                  onAction={hasActiveFilter ? handleClearFilters : undefined}
                />
              </CardContent>
            ) : (
              <>
                <div className="min-w-0 max-w-full">
                  <Table className="min-w-[560px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Bài viết</TableHead>
                        <TableHead>Tác giả</TableHead>
                        <TableHead>Gửi lúc</TableHead>
                        <TableHead>Trạng thái</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedPosts.map((post) => {
                        const isSelected = post.id === activeSelectedPost?.id;
                        return (
                          <TableRow
                            key={post.id}
                            className={cn(
                              "cursor-pointer transition-colors",
                              isSelected
                                ? "bg-primary/[0.04]"
                                : "hover:bg-muted/40"
                            )}
                            onClick={() => handleSelectPost(post.id)}
                          >
                            <TableCell className="max-w-[200px]">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectPost(post.id);
                                }}
                                aria-current={isSelected ? "true" : undefined}
                                className={cn(
                                  "cursor-pointer break-words text-left text-sm font-semibold leading-snug hover:underline",
                                  isSelected
                                    ? "text-primary"
                                    : "text-foreground"
                                )}
                              >
                                {post.title}
                              </button>
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                              {post.authorUsername}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                              {post.submittedDisplayLabel}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <Badge
                                variant={getBlogStatusBadgeVariant(post.status)}
                              >
                                • {BLOG_STATUS_LABELS[post.status]}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    {startIdx}–{endIdx} / {filteredPosts.length}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      disabled={safePage <= 1}
                      aria-label="Trang trước"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      ‹
                    </Button>
                    {Array.from({ length: totalPages }).map((_, i) => {
                      const pageNum = i + 1;
                      return (
                        <Button
                          key={pageNum}
                          type="button"
                          variant={pageNum === safePage ? "default" : "ghost"}
                          size="sm"
                          className="h-7 w-7 p-0 tabular-nums"
                          aria-label={`Trang ${pageNum}`}
                          aria-current={pageNum === safePage ? "page" : undefined}
                          onClick={() => setPage(pageNum)}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      disabled={safePage >= totalPages}
                      aria-label="Trang sau"
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      ›
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card>

          {/* Right Preview Pane */}
          <div
            className={cn(
              "min-w-0",
              mobileView === "list" && "hidden @[960px]/blogs:block"
            )}
          >
            {activeSelectedPost ? (
              <BlogPreviewPane
                key={activeSelectedPost.id}
                post={activeSelectedPost}
                internalNoteDraft={internalNoteDraft}
                onInternalNoteChange={setInternalNoteDraftForActive}
                actionInFlight={actionInFlight || !canWrite}
                onBackMobile={() =>
                  guardUnsavedAndRun(() => setMobileView("list"))
                }
                onApprove={handleApprove}
                onHide={handleHide}
                onReconsider={handleReconsider}
              />
            ) : (
              <Card>
                <CardContent className="p-8">
                  <EmptyState
                    title="Chưa có bài viết nào được chọn"
                    description="Không có bài viết nào khớp với bộ lọc hiện tại."
                    icon={<Article size={22} />}
                  />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Unsaved internal note guard */}
      <ConfirmDialog
        open={Boolean(pendingNavAction)}
        onOpenChange={(open) => !open && setPendingNavAction(null)}
        title="Bạn có ghi chú nội bộ chưa lưu"
        description="Nếu chuyển sang bài viết khác hoặc quay lại danh sách, ghi chú nội bộ vừa nhập sẽ bị mất."
        confirmLabel="Bỏ ghi chú & tiếp tục"
        cancelLabel="Ở lại"
        destructive
        onConfirm={() => {
          if (activeSelectedPost) {
            clearDraftForPost(activeSelectedPost.id);
          }
          const act = pendingNavAction;
          setPendingNavAction(null);
          act?.();
        }}
      />
    </div>
  );
}
