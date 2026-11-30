import { AuthProvider } from "@/contexts/AuthContext";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/component/ui/tooltip";
import AIEvalPage from "@/routes/ai/eval/AIEvalPage";
import { aiEvalService } from "@/services/aiEvalService";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub;
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

function renderAIEval() {
  return render(
    <TooltipProvider>
      <AuthProvider><MemoryRouter>
        <AIEvalPage />
      </MemoryRouter></AuthProvider>
    </TooltipProvider>
  );
}

describe("AIEvalPage metrics, heatmap, table, incompatibility & new eval run", () => {
  beforeEach(() => {
    aiEvalService.resetMockStore();
  });

  it("renders consistent KPIs, latency direction, heatmap group counts, and 40-question pagination", async () => {
    const user = userEvent.setup();
    renderAIEval();

    expect(await screen.findByText("Bộ 40 câu hỏi chuẩn")).toBeInTheDocument();
    expect(
      screen.getByText(/Loại 1 câu chưa gắn nhãn kỳ vọng khỏi mẫu tính điểm/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/\+\d+ ms chậm hơn/i)).toBeInTheDocument();
    expect(screen.getByText("Hiển thị 1–8 trên 40")).toBeInTheDocument();

    // Heatmap shows group counts
    expect(screen.getByText("9 câu")).toBeInTheDocument();
    expect(screen.getByText("7 câu")).toBeInTheDocument();

    // Switch to "Thất bại ở V2" tab -> shows "Không có trong Top 10" (never 0) and opens drawer
    await user.click(screen.getByRole("tab", { name: /Thất bại ở V2/i }));
    expect(
      await screen.findByText(/Quán phở mở cửa sau 22h ở Hà Nội/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText("Không có trong Top 10").length).toBeGreaterThanOrEqual(
      1
    );

    await user.click(
      screen.getByRole("button", { name: /Quán phở mở cửa sau 22h ở Hà Nội/i })
    );
    const drawer = screen.getByRole("dialog", {
      name: /Quán phở mở cửa sau 22h ở Hà Nội/i,
    });
    expect(
      within(drawer).getAllByText("Phở Thìn Bờ Hồ").length
    ).toBeGreaterThanOrEqual(2);
    expect(within(drawer).getAllByRole("listitem")).toHaveLength(11);
    await user.click(within(drawer).getByRole("button", { name: "Đánh dấu đã xem" }));
    expect(within(drawer).getByRole("button", { name: "Đã xem" })).toBeDisabled();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Quán phở mở cửa sau 22h ở Hà Nội/i })).toHaveFocus();
  });

  it("warns and disables direct delta comparison when runs use different dataset versions", async () => {
    const user = userEvent.setup();
    renderAIEval();

    await screen.findByText("Bộ 40 câu hỏi chuẩn");

    await user.click(screen.getByRole("combobox", { name: "Chọn lần chạy V2" }));
    await user.click(
      await screen.findByRole("option", { name: /V3 · 30\/11\/2026/i })
    );

    expect(
      await screen.findByText(
        /Hai lần chạy dùng bộ câu hỏi hoặc quy tắc đánh giá khác nhau/i
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Tốt lên/i })).toBeDisabled();
    expect(screen.getByRole("tab", { name: /Kém đi/i })).toBeDisabled();
  });

  it("runs a new mock evaluation and appends it without overwriting historical runs", async () => {
    const user = userEvent.setup();
    renderAIEval();

    await screen.findByText("Bộ 40 câu hỏi chuẩn");

    await user.click(screen.getByRole("button", { name: /Chạy đánh giá mới/i }));
    const modal = screen.getByRole("dialog", {
      name: /Chạy đánh giá chất lượng mới/i,
    });
    await user.type(
      within(modal).getByLabelText(/Tên lần chạy/i),
      "V4 · Hybrid Tinh chỉnh"
    );
    await user.click(
      within(modal).getByRole("button", { name: "Bắt đầu đánh giá" })
    );

    expect(
      await screen.findByText(/V4 · Hybrid Tinh chỉnh/i)
    ).toBeInTheDocument();
    // V1 historical run is still present
    expect(screen.getByText(/V1 · 15\/11\/2026/i)).toBeInTheDocument();
  });

  it("renders error state and recovers on retry", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(aiEvalService, "getEvalData")
      .mockRejectedValueOnce(new Error("Lỗi tải đánh giá mô phỏng"));

    renderAIEval();
    expect(
      await screen.findByText("Không thể tải dữ liệu đánh giá AI")
    ).toBeInTheDocument();

    spy.mockRestore();
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Bộ 40 câu hỏi chuẩn")).toBeInTheDocument();
  });
});
