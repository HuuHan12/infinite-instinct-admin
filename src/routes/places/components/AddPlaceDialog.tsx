import { CatalogPhoto } from "@/component/shared/CatalogPhoto";
import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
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
import type { CreatePlaceInput, PlaceCategory } from "@/types/places";

const CATEGORIES: PlaceCategory[] = [
  "Chợ & mua sắm",
  "Danh lam",
  "Di sản",
  "Khu vui chơi",
  "Ẩm thực",
  "Bãi biển",
];

const placeFormSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập tên địa điểm (tối thiểu 2 ký tự)."),
  category: z.enum([
    "Chợ & mua sắm",
    "Danh lam",
    "Di sản",
    "Khu vui chơi",
    "Ẩm thực",
    "Bãi biển",
  ]),
  province: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành phố."),
  location: z.string().trim().min(2, "Vui lòng nhập vị trí (quận/huyện, tỉnh/thành)."),
  address: z.string().trim().min(5, "Vui lòng nhập địa chỉ chi tiết."),
  description: z.string().trim(),
  imageUrl: z
    .string()
    .trim()
    .refine((v) => !v || /^https?:\/\/|^data:image\//i.test(v), {
      message: "URL ảnh cần bắt đầu bằng http:// hoặc https://",
    }),
});

type PlaceFormValues = z.infer<typeof placeFormSchema>;

interface AddPlaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: CreatePlaceInput) => Promise<void>;
}

export function AddPlaceDialog({ open, onOpenChange, onCreate }: AddPlaceDialogProps) {
  const [confirmDiscardOpen, setConfirmDiscardOpen] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PlaceFormValues>({
    resolver: zodResolver(placeFormSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      category: "Danh lam",
      province: "",
      location: "",
      address: "",
      description: "",
      imageUrl: "",
    },
  });

  const previewUrl = useWatch({ control, name: "imageUrl" });

  const handleRequestClose = (nextOpen: boolean) => {
    if (!nextOpen && isDirty && !isSubmitting) {
      setConfirmDiscardOpen(true);
      return;
    }
    if (!nextOpen) {
      reset();
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: PlaceFormValues) => {
    await onCreate({
      name: values.name,
      category: values.category,
      province: values.province,
      location: values.location,
      address: values.address,
      description: values.description,
      imageUrl: values.imageUrl || undefined,
    });
    reset();
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleRequestClose}>
        <DialogContent className="flex max-h-[calc(100dvh-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl sm:p-0">
          <DialogHeader className="shrink-0 border-b border-border p-5 pr-12">
            <DialogTitle>Thêm địa điểm mới</DialogTitle>
            <DialogDescription>
              Địa điểm mới tạo sẽ mặc định ở trạng thái <strong>Nháp</strong> và lưu trong phiên
              demo.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="grid min-h-0 grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="place-name">
                  Tên địa điểm <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="place-name"
                  placeholder="Ví dụ: Dinh Độc Lập"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "place-name-err" : undefined}
                  {...register("name")}
                />
                {errors.name ? (
                  <p id="place-name-err" role="alert" className="text-xs text-destructive">
                    {errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="place-category">
                  Loại địa điểm <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="place-category">
                        <SelectValue placeholder="Chọn loại" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="place-province">
                  Tỉnh/thành <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="place-province"
                  placeholder="Ví dụ: TP. Hồ Chí Minh"
                  aria-invalid={Boolean(errors.province)}
                  aria-describedby={errors.province ? "place-province-err" : undefined}
                  {...register("province")}
                />
                {errors.province ? (
                  <p id="place-province-err" role="alert" className="text-xs text-destructive">
                    {errors.province.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="place-location">
                  Vị trí hiển thị <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="place-location"
                  placeholder="Ví dụ: Quận 1, TP. Hồ Chí Minh"
                  aria-invalid={Boolean(errors.location)}
                  aria-describedby={errors.location ? "place-location-err" : undefined}
                  {...register("location")}
                />
                {errors.location ? (
                  <p id="place-location-err" role="alert" className="text-xs text-destructive">
                    {errors.location.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="place-address">
                  Địa chỉ chi tiết <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="place-address"
                  placeholder="Số nhà, tên đường, phường/xã..."
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={errors.address ? "place-address-err" : undefined}
                  {...register("address")}
                />
                {errors.address ? (
                  <p id="place-address-err" role="alert" className="text-xs text-destructive">
                    {errors.address.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="place-image">URL ảnh (tùy chọn)</Label>
                <Input
                  id="place-image"
                  type="url"
                  placeholder="https://..."
                  aria-invalid={Boolean(errors.imageUrl)}
                  aria-describedby={errors.imageUrl ? "place-image-err" : undefined}
                  {...register("imageUrl")}
                />
                {errors.imageUrl ? (
                  <p id="place-image-err" role="alert" className="text-xs text-destructive">
                    {errors.imageUrl.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                {/^https?:\/\/.+\..+/i.test(previewUrl ?? "") && <CatalogPhoto src={previewUrl} name="Ảnh địa điểm mới" />}
                <Label htmlFor="place-desc">Mô tả</Label>
                <textarea
                  id="place-desc"
                  rows={3}
                  placeholder="Mô tả ngắn gọn đặc điểm, giờ mở cửa hoặc lưu ý cho du khách..."
                  className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("description")}
                />
              </div>
            </div>

            <DialogFooter className="shrink-0 border-t border-border bg-card p-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleRequestClose(false)}
                disabled={isSubmitting}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Đang lưu..." : "Lưu bản nháp"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Bỏ thay đổi chưa lưu?"
        description="Thông tin địa điểm bạn vừa nhập chưa được lưu. Bạn có chắc muốn đóng biểu mẫu?"
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Tiếp tục nhập"
        destructive
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          reset();
          onOpenChange(false);
        }}
      />
    </>
  );
}
