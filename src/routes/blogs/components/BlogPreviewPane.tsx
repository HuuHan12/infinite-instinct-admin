import * as React from "react";
import {
  ArrowCounterClockwise,
  ArrowLeft,
  CheckCircle,
  ImageBroken,
  Prohibit,
  WarningCircle,
} from "@phosphor-icons/react";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";
import { Label } from "@/component/ui/label";
import { Textarea } from "@/component/ui/textarea";
import {
  BLOG_STATUS_LABELS,
  computeReadingMinutes,
  getBlogStatusBadgeVariant,
} from "@/mocks/blogs";
import type { BlogPostItem } from "@/types/blogs";

interface BlogPreviewPaneProps {
  post: BlogPostItem;
  internalNoteDraft: string;
  onInternalNoteChange: (val: string) => void;
  actionInFlight: boolean;
  onBackMobile?: () => void;
  onApprove: (postId: string) => Promise<void>;
  onHide: (postId: string, reason: string, note: string) => Promise<void>;
  onReconsider: (postId: string) => Promise<void>;
}

export function BlogPreviewPane({
  post,
  internalNoteDraft,
  onInternalNoteChange,
  actionInFlight,
  onBackMobile,
  onApprove,
  onHide,
  onReconsider,
}: BlogPreviewPaneProps) {
  const [coverFailed, setCoverFailed] = React.useState(false);

  // Approve modal state
  const [approveOpen, setApproveOpen] = React.useState(false);
  const [approveError, setApproveError] = React.useState<string | null>(null);

  // Hide / Reject modal state
  const [hideOpen, setHideOpen] = React.useState(false);
  const [hideReason, setHideReason] = React.useState("");
  const [hideNote, setHideNote] = React.useState("");
  const [hideError, setHideError] = React.useState<string | null>(null);

  // Reconsider modal state
  const [reconsiderOpen, setReconsiderOpen] = React.useState(false);
  const [reconsiderError, setReconsiderError] = React.useState<string | null>(
    null
  );

  const readingMinutes = computeReadingMinutes(post.content);
  const paragraphs = React.useMemo(() => {
    const trimmed = post.content.trim();
    if (!trimmed) return [];
    return trimmed
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [post.content]);

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionInFlight) return;
    setApproveError(null);
    try {
      await onApprove(post.id);
      setApproveOpen(false);
    } catch (err) {
      setApproveError(
        err instanceof Error ? err.message : "Không thể duyệt đăng bài viết."
      );
    }
  };

  const handleConfirmHide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionInFlight) return;
    setHideError(null);
    if (!hideReason.trim()) {
      setHideError("Vui lòng nhập lý do ẩn/từ chối bài viết.");
      return;
    }
    try {
      await onHide(post.id, hideReason.trim(), hideNote.trim());
      setHideOpen(false);
      setHideReason("");
      setHideNote("");
    } catch (err) {
      // Preserve hideReason and hideNote on error
      setHideError(
        err instanceof Error ? err.message : "Không thể ẩn bài viết."
      );
    }
  };

  const handleConfirmReconsider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionInFlight) return;
    setReconsiderError(null);
    try {
      await onReconsider(post.id);
      setReconsiderOpen(false);
    } catch (err) {
      setReconsiderError(
        err instanceof Error
          ? err.message
          : "Không thể chuyển bài viết về Chờ duyệt."
      );
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      {onBackMobile ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2 @[960px]/blogs:hidden"
          onClick={onBackMobile}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </Button>
      ) : null}

      {/* Public Article Preview Card */}
      <Card className="min-w-0">
        <CardContent className="space-y-4 p-4 sm:p-6">
          {/* Cover Image */}
          {post.coverImageUrl && !coverFailed ? (
            <img
              src={post.coverImageUrl}
              alt={post.coverCaption ?? post.title}
              onError={() => setCoverFailed(true)}
              className="h-48 w-full rounded-xl border border-border object-cover sm:h-56"
            />
          ) : (
            <div className="flex h-40 w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
              <ImageBroken size={22} aria-hidden="true" />
              <span>
                {coverFailed ? "Không thể tải ảnh bìa" : "Bài viết chưa có ảnh bìa"}
              </span>
            </div>
          )}

          {/* Title & Meta */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={getBlogStatusBadgeVariant(post.status)}>
                • {BLOG_STATUS_LABELS[post.status]}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Chủ đề: <strong className="text-foreground">{post.topic}</strong>
              </span>
            </div>

            <h2 className="break-words text-xl font-semibold leading-snug text-foreground">
              {post.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                {post.authorInitials}
              </span>
              <span className="font-semibold text-foreground">
                {post.authorUsername}
              </span>
              <span>·</span>
              <span className="tabular-nums">Gửi {post.submittedFullLabel}</span>
              {post.publishedAtLabel ? (
                <>
                  <span>·</span>
                  <span className="tabular-nums text-success">
                    Xuất bản {post.publishedAtLabel}
                  </span>
                </>
              ) : null}
              <span>·</span>
              <span className="tabular-nums">{readingMinutes} phút đọc</span>
            </div>

            {post.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {post.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="border-primary/20 bg-primary/5 text-primary"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          {/* Safe Plain-Text Content */}
          <div className="space-y-3 break-words border-t border-border pt-4 text-sm leading-relaxed text-foreground">
            {paragraphs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
                Bài viết chưa có nội dung.
              </div>
            ) : (
              paragraphs.map((para, idx) => <p key={idx}>{para}</p>)
            )}
          </div>
        </CardContent>
      </Card>

      {/* Internal Moderation & Action Card (strictly separated from public content) */}
      <Card className="min-w-0">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">
              Kiểm duyệt nội bộ
            </h3>
            <span className="text-xs text-muted-foreground">
              Ghi chú nội bộ không hiển thị cho người dùng
            </span>
          </div>

          {post.status === "hidden" && post.hideReason ? (
            <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-sm">
              <p className="text-xs font-medium text-muted-foreground">
                Lý do ẩn / từ chối
              </p>
              <p className="mt-1 text-foreground">{post.hideReason}</p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="blog-internal-note">Ghi chú nội bộ</Label>
            <Textarea
              id="blog-internal-note"
              rows={2}
              value={internalNoteDraft}
              onChange={(e) => onInternalNoteChange(e.target.value)}
              placeholder="Ghi chú riêng cho đội ngũ kiểm duyệt (tùy chọn)..."
              disabled={actionInFlight}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">
              Dữ liệu mẫu · Thao tác chỉ minh họa
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {post.status === "pending" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionInFlight}
                    onClick={() => {
                      setHideError(null);
                      setHideReason("");
                      setHideNote(internalNoteDraft);
                      setHideOpen(true);
                    }}
                  >
                    <Prohibit size={15} aria-hidden="true" />
                    <span>Ẩn / Từ chối</span>
                  </Button>
                  <Button
                    type="button"
                    disabled={actionInFlight}
                    onClick={() => {
                      setApproveError(null);
                      setApproveOpen(true);
                    }}
                  >
                    <CheckCircle size={15} aria-hidden="true" />
                    <span>Duyệt đăng</span>
                  </Button>
                </>
              ) : post.status === "published" ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={actionInFlight}
                  onClick={() => {
                    setHideError(null);
                    setHideReason("");
                    setHideNote(internalNoteDraft);
                    setHideOpen(true);
                  }}
                >
                  <Prohibit size={15} aria-hidden="true" />
                  <span>Ẩn bài viết</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={actionInFlight}
                  onClick={() => {
                    setReconsiderError(null);
                    setReconsiderOpen(true);
                  }}
                >
                  <ArrowCounterClockwise size={15} aria-hidden="true" />
                  <span>Xét lại (đưa về Chờ duyệt)</span>
                </Button>
              )}
            </div>
          </div>

          {/* Moderation History */}
          <div className="space-y-2 border-t border-border pt-3">
            <p className="text-xs font-medium text-muted-foreground">
              Lịch sử kiểm duyệt ({post.history.length})
            </p>
            <ul className="space-y-2 border-l-2 border-border pl-3.5">
              {post.history.map((entry) => (
                <li key={entry.id} className="space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {entry.action}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {entry.at} · {entry.actor}
                    </span>
                  </div>
                  {entry.reason ? (
                    <p className="text-foreground">Lý do: {entry.reason}</p>
                  ) : null}
                  {entry.internalNote ? (
                    <p className="text-muted-foreground">
                      Ghi chú nội bộ: {entry.internalNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Approve Confirm Dialog */}
      <Dialog
        open={approveOpen}
        onOpenChange={(open) => !actionInFlight && setApproveOpen(open)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>Xác nhận duyệt đăng bài viết?</DialogTitle>
            <DialogDescription>
              Bài viết <strong>{post.title}</strong> sẽ chuyển sang trạng thái{" "}
              <strong>Đã đăng</strong> (thao tác demo — không công khai bài viết thật).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmApprove} className="space-y-3">
            {approveError ? (
              <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                <WarningCircle size={14} aria-hidden="true" />
                <span>{approveError}</span>
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={actionInFlight}
                onClick={() => setApproveOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={actionInFlight}>
                {actionInFlight ? "Đang duyệt..." : "Xác nhận duyệt đăng"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Hide / Reject Dialog */}
      <Dialog
        open={hideOpen}
        onOpenChange={(open) => !actionInFlight && setHideOpen(open)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>
              {post.status === "pending"
                ? "Ẩn / Từ chối bài viết?"
                : "Ẩn bài viết đã đăng?"}
            </DialogTitle>
            <DialogDescription>
              Bài viết <strong>{post.title}</strong> sẽ chuyển sang trạng thái{" "}
              <strong>Đã ẩn</strong> (không xóa bài viết).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmHide} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="blog-hide-reason">
                Lý do ẩn / từ chối <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="blog-hide-reason"
                rows={3}
                value={hideReason}
                onChange={(e) => {
                  setHideReason(e.target.value);
                  if (hideError) setHideError(null);
                }}
                placeholder="VD: Nội dung chưa đủ thông tin trải nghiệm hoặc mang tính quảng cáo."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="blog-hide-internal-note">
                Ghi chú nội bộ (không hiển thị cho tác giả)
              </Label>
              <Textarea
                id="blog-hide-internal-note"
                rows={2}
                value={hideNote}
                onChange={(e) => setHideNote(e.target.value)}
                placeholder="Ghi chú nội bộ (tùy chọn)..."
              />
            </div>

            {hideError ? (
              <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                <WarningCircle size={14} aria-hidden="true" />
                <span>{hideError}</span>
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={actionInFlight}
                onClick={() => setHideOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" variant="destructive" disabled={actionInFlight}>
                {actionInFlight ? "Đang xử lý..." : "Xác nhận ẩn bài"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reconsider Dialog */}
      <Dialog
        open={reconsiderOpen}
        onOpenChange={(open) => !actionInFlight && setReconsiderOpen(open)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>Chuyển bài viết về Chờ duyệt?</DialogTitle>
            <DialogDescription>
              Bài viết <strong>{post.title}</strong> sẽ được đưa về hàng đợi{" "}
              <strong>Chờ duyệt</strong> để xét lại (không tự động đăng lại).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmReconsider} className="space-y-3">
            {reconsiderError ? (
              <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                <WarningCircle size={14} aria-hidden="true" />
                <span>{reconsiderError}</span>
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={actionInFlight}
                onClick={() => setReconsiderOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={actionInFlight}>
                {actionInFlight ? "Đang xử lý..." : "Đưa về Chờ duyệt"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
