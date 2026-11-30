import { INITIAL_BLOG_POSTS } from "@/mocks/blogs";
import type { BlogPostItem, BlogsScenario } from "@/types/blogs";

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));

let blogsStore: BlogPostItem[] = INITIAL_BLOG_POSTS.map((p) => ({
  ...p,
  tags: [...p.tags],
  history: p.history.map((h) => ({ ...h })),
}));

function clonePost(p: BlogPostItem): BlogPostItem {
  return {
    ...p,
    tags: [...p.tags],
    history: p.history.map((h) => ({ ...h })),
  };
}

function formatCurrentMockTimestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `30/11/2026 ${hh}:${min}`;
}

export const blogsService = {
  async getPosts(scenario: BlogsScenario = "normal"): Promise<BlogPostItem[]> {
    await delay(170);

    if (scenario === "error") {
      throw new Error(
        "Không thể tải danh sách bài viết (lỗi mô phỏng). Vui lòng thử lại."
      );
    }

    if (scenario === "empty") {
      return [];
    }

    return blogsStore.map(clonePost);
  },

  async approvePost(
    postId: string,
    params: { internalNote?: string; simulateError?: boolean } = {}
  ): Promise<BlogPostItem> {
    await delay(180);

    if (params.simulateError) {
      throw new Error("Không thể duyệt đăng bài viết (lỗi mô phỏng). Vui lòng thử lại.");
    }

    const existing = blogsStore.find((p) => p.id === postId);
    if (!existing) {
      throw new Error("Không tìm thấy bài viết.");
    }
    if (existing.status !== "pending") {
      throw new Error("Chỉ có thể duyệt đăng bài viết đang ở trạng thái Chờ duyệt.");
    }

    const nowLabel = formatCurrentMockTimestamp();
    const note =
      params.internalNote !== undefined
        ? params.internalNote.trim()
        : existing.internalNote;

    const updated: BlogPostItem = {
      ...clonePost(existing),
      status: "published",
      publishedAtLabel: nowLabel,
      reviewerName: "Minh Anh",
      internalNote: note,
      history: [
        {
          id: `bhist-${Date.now()}`,
          at: nowLabel,
          actor: "Minh Anh",
          action: "Duyệt đăng bài viết (demo)",
          internalNote: note || undefined,
          statusAfter: "published",
        },
        ...existing.history,
      ],
    };

    blogsStore = blogsStore.map((p) => (p.id === postId ? updated : p));
    return clonePost(updated);
  },

  async hidePost(
    postId: string,
    params: { reason: string; internalNote?: string; simulateError?: boolean }
  ): Promise<BlogPostItem> {
    await delay(180);

    if (params.simulateError) {
      throw new Error("Không thể ẩn bài viết (lỗi mô phỏng). Vui lòng thử lại.");
    }

    const trimmedReason = params.reason.trim();
    if (!trimmedReason) {
      throw new Error("Vui lòng nhập lý do ẩn/từ chối bài viết.");
    }

    const existing = blogsStore.find((p) => p.id === postId);
    if (!existing) {
      throw new Error("Không tìm thấy bài viết.");
    }
    if (existing.status === "hidden") {
      throw new Error("Bài viết này đã ở trạng thái Đã ẩn.");
    }

    const nowLabel = formatCurrentMockTimestamp();
    const note =
      params.internalNote !== undefined
        ? params.internalNote.trim()
        : existing.internalNote;

    const updated: BlogPostItem = {
      ...clonePost(existing),
      status: "hidden",
      hideReason: trimmedReason,
      reviewerName: "Minh Anh",
      internalNote: note,
      history: [
        {
          id: `bhist-${Date.now()}`,
          at: nowLabel,
          actor: "Minh Anh",
          action:
            existing.status === "pending"
              ? "Từ chối & Ẩn bài viết (demo)"
              : "Ẩn bài viết đã đăng (demo)",
          reason: trimmedReason,
          internalNote: note || undefined,
          statusAfter: "hidden",
        },
        ...existing.history,
      ],
    };

    blogsStore = blogsStore.map((p) => (p.id === postId ? updated : p));
    return clonePost(updated);
  },

  async reconsiderPost(
    postId: string,
    params: { internalNote?: string; simulateError?: boolean } = {}
  ): Promise<BlogPostItem> {
    await delay(180);

    if (params.simulateError) {
      throw new Error("Không thể chuyển bài viết về Chờ duyệt (lỗi mô phỏng).");
    }

    const existing = blogsStore.find((p) => p.id === postId);
    if (!existing) {
      throw new Error("Không tìm thấy bài viết.");
    }
    if (existing.status !== "hidden") {
      throw new Error("Chỉ có thể xét lại bài viết đang ở trạng thái Đã ẩn.");
    }

    const nowLabel = formatCurrentMockTimestamp();
    const note =
      params.internalNote !== undefined
        ? params.internalNote.trim()
        : existing.internalNote;

    const updated: BlogPostItem = {
      ...clonePost(existing),
      status: "pending",
      internalNote: note,
      history: [
        {
          id: `bhist-${Date.now()}`,
          at: nowLabel,
          actor: "Minh Anh",
          action: "Xét lại — đưa về Chờ duyệt",
          internalNote: note || undefined,
          statusAfter: "pending",
        },
        ...existing.history,
      ],
    };

    blogsStore = blogsStore.map((p) => (p.id === postId ? updated : p));
    return clonePost(updated);
  },

  resetMockStore() {
    blogsStore = INITIAL_BLOG_POSTS.map((p) => ({
      ...p,
      tags: [...p.tags],
      history: p.history.map((h) => ({ ...h })),
    }));
  },
};
