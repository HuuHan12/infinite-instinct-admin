import * as React from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { Button } from "@/component/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";
import { Input } from "@/component/ui/input";
import { Label } from "@/component/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import type { EvalSearchMethod } from "@/types/aiEval";

interface RunEvalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRunning: boolean;
  onRunEval: (params: {
    label?: string;
    method: EvalSearchMethod;
    datasetVersion: string;
  }) => Promise<void>;
}

export function RunEvalModal({
  open,
  onOpenChange,
  isRunning,
  onRunEval,
}: RunEvalModalProps) {
  const [label, setLabel] = React.useState("");
  const [method, setMethod] = React.useState<EvalSearchMethod>("HYBRID");
  const [datasetVersion, setDatasetVersion] = React.useState("v1.0");
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRunning) return;
    setError(null);
    try {
      await onRunEval({
        label: label.trim() || undefined,
        method,
        datasetVersion,
      });
      setLabel("");
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể chạy đánh giá mô phỏng. Vui lòng thử lại."
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isRunning) onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md gap-4 p-5 sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle>Chạy đánh giá chất lượng mới (mô phỏng)</DialogTitle>
          <DialogDescription>
            Tạo một lần chạy đánh giá mô phỏng mới và thêm vào danh sách so sánh (không ghi đè lịch sử, không gọi AI thật).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="eval-run-label">Tên lần chạy (tùy chọn)</Label>
            <Input
              id="eval-run-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="VD: V4 · Thử nghiệm Hybrid mới"
              disabled={isRunning}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="eval-run-method">Phương pháp tìm kiếm</Label>
              <Select
                value={method}
                onValueChange={(v) => setMethod(v as EvalSearchMethod)}
                disabled={isRunning}
              >
                <SelectTrigger id="eval-run-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="HYBRID">HYBRID</SelectItem>
                  <SelectItem value="VECTOR">VECTOR</SelectItem>
                  <SelectItem value="FULLTEXT">FULLTEXT</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="eval-run-dataset">Bộ câu hỏi</Label>
              <Select
                value={datasetVersion}
                onValueChange={setDatasetVersion}
                disabled={isRunning}
              >
                <SelectTrigger id="eval-run-dataset">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="v1.0">Bộ câu hỏi v1.0</SelectItem>
                  <SelectItem value="v2.0">Bộ câu hỏi v2.0</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {error ? (
            <p role="alert" className="flex items-start gap-1.5 text-xs text-destructive">
              <WarningCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Dữ liệu mẫu · Thời gian chạy được rút gọn để minh họa
          </p>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isRunning}
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isRunning}>
              {isRunning ? "Đang chạy mô phỏng..." : "Bắt đầu đánh giá"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
