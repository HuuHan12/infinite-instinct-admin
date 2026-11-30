import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, WarningCircle } from "@phosphor-icons/react";
import { z } from "zod";
import { Badge } from "@/component/ui/badge";
import { Input } from "@/component/ui/input";
import { Label } from "@/component/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { getPlaceCheckInfo } from "@/mocks/places";
import type { PlaceCategory, PlaceItem, UpdatePlaceDetailsInput } from "@/types/places";
import { formatNumber } from "@/utils/format";

const CATEGORIES: PlaceCategory[] = [
  "Chợ & mua sắm",
  "Danh lam",
  "Di sản",
  "Khu vui chơi",
  "Ẩm thực",
  "Bãi biển",
];

const optionalCoordField = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .refine(
      (v) => {
        if (v === "") return true;
        const n = Number(v);
        return !Number.isNaN(n) && Number.isFinite(n) && n >= min && n <= max;
      },
      { message: `${label} phải nằm trong khoảng ${min} đến ${max}.` }
    );

const editPlaceSchema = z
  .object({
    name: z.string().trim().min(2, "Tên địa điểm tối thiểu 2 ký tự."),
    category: z.enum([
      "Chợ & mua sắm",
      "Danh lam",
      "Di sản",
      "Khu vui chơi",
      "Ẩm thực",
      "Bãi biển",
    ]),
    province: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành."),
    location: z.string().trim().min(2, "Vui lòng nhập vị trí."),
    address: z.string().trim().min(5, "Vui lòng nhập địa chỉ chi tiết."),
    description: z.string().trim(),
    lat: optionalCoordField(-90, 90, "Vĩ độ (Lat)"),
    lng: optionalCoordField(-180, 180, "Kinh độ (Lng)"),
    openingHours: z.string().trim(),
    ticketPrice: z
      .string()
      .trim()
      .refine(
        (v) => {
          if (v === "") return true;
          const n = Number(v);
          return !Number.isNaN(n) && Number.isFinite(n) && n >= 0;
        },
        { message: "Giá vé không được âm." }
      ),
    dataSource: z.string().trim().min(2, "Vui lòng nhập nguồn dữ liệu."),
  })
  .refine(
    (data) => (data.lat === "" && data.lng === "") || (data.lat !== "" && data.lng !== ""),
    {
      message: "Cần nhập đủ cả vĩ độ (Lat) và kinh độ (Lng), hoặc để trống cả hai.",
      path: ["lng"],
    }
  );

type EditFormValues = z.infer<typeof editPlaceSchema>;

interface PlaceInfoTabProps {
  place: PlaceItem;
  isEditing: boolean;
  formId: string;
  onDirtyChange: (dirty: boolean) => void;
  onSubmitEdit: (input: UpdatePlaceDetailsInput) => Promise<void>;
}

function formatTicketPriceDisplay(price: number | null): string {
  if (price === null) return "Chưa có dữ liệu";
  if (price === 0) return "Miễn phí (0 đ)";
  return `${formatNumber(price)} đ`;
}

export function PlaceInfoTab({
  place,
  isEditing,
  formId,
  onDirtyChange,
  onSubmitEdit,
}: PlaceInfoTabProps) {
  const checkInfo = getPlaceCheckInfo(place.lastCheckedAt);

  const defaultValues: EditFormValues = React.useMemo(
    () => ({
      name: place.name,
      category: place.category,
      province: place.province,
      location: place.location,
      address: place.address,
      description: place.description,
      lat: place.coordinates !== null ? String(place.coordinates.lat) : "",
      lng: place.coordinates !== null ? String(place.coordinates.lng) : "",
      openingHours: place.openingHours ?? "",
      ticketPrice: place.ticketPriceVND !== null ? String(place.ticketPriceVND) : "",
      dataSource: place.dataSource,
    }),
    [place]
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editPlaceSchema),
    mode: "onBlur",
    defaultValues,
  });

  React.useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, isEditing, reset]);

  React.useEffect(() => {
    onDirtyChange(isEditing && isDirty);
  }, [isEditing, isDirty, onDirtyChange]);

  const handleFormSubmit = async (values: EditFormValues) => {
    const hasCoords = values.lat !== "" && values.lng !== "";
    await onSubmitEdit({
      name: values.name,
      category: values.category,
      province: values.province,
      location: values.location,
      address: values.address,
      description: values.description,
      coordinates: hasCoords ? { lat: Number(values.lat), lng: Number(values.lng) } : null,
      openingHours: values.openingHours || null,
      ticketPriceVND: values.ticketPrice === "" ? null : Number(values.ticketPrice),
      dataSource: values.dataSource,
    });
  };

  if (isEditing) {
    return (
      <form
        id={formId}
        onSubmit={handleSubmit(handleFormSubmit)}
        noValidate
        className="space-y-4"
      >
        <div className="rounded-lg border border-border bg-accent/50 px-3 py-2 text-xs text-accent-foreground">
          Chỉnh sửa thông tin không tự động đánh dấu đã kiểm tra định kỳ.
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-place-name">
              Tên địa điểm <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-place-name"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-place-category">Loại địa điểm</Label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="edit-place-category">
                    <SelectValue />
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
            <Label htmlFor="edit-place-province">
              Tỉnh/thành <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-place-province"
              aria-invalid={Boolean(errors.province)}
              {...register("province")}
            />
            {errors.province ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.province.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-place-location">
              Vị trí <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-place-location"
              aria-invalid={Boolean(errors.location)}
              {...register("location")}
            />
            {errors.location ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.location.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-place-address">
              Địa chỉ <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-place-address"
              aria-invalid={Boolean(errors.address)}
              {...register("address")}
            />
            {errors.address ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.address.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-place-lat">Vĩ độ (Lat)</Label>
            <Input
              id="edit-place-lat"
              inputMode="decimal"
              placeholder="Ví dụ: 21.0288"
              aria-invalid={Boolean(errors.lat)}
              {...register("lat")}
            />
            {errors.lat ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.lat.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-place-lng">Kinh độ (Lng)</Label>
            <Input
              id="edit-place-lng"
              inputMode="decimal"
              placeholder="Ví dụ: 105.8525"
              aria-invalid={Boolean(errors.lng)}
              {...register("lng")}
            />
            {errors.lng ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.lng.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-place-hours">Giờ mở cửa</Label>
            <Input
              id="edit-place-hours"
              placeholder="Để trống nếu chưa có dữ liệu"
              {...register("openingHours")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-place-price">Giá vé (VNĐ)</Label>
            <Input
              id="edit-place-price"
              inputMode="numeric"
              placeholder="0 = Miễn phí, trống = chưa có"
              aria-invalid={Boolean(errors.ticketPrice)}
              {...register("ticketPrice")}
            />
            {errors.ticketPrice ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.ticketPrice.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-place-source">
              Nguồn dữ liệu <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-place-source"
              aria-invalid={Boolean(errors.dataSource)}
              {...register("dataSource")}
            />
            {errors.dataSource ? (
              <p role="alert" className="text-xs text-destructive">
                {errors.dataSource.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-place-desc">Mô tả</Label>
            <textarea
              id="edit-place-desc"
              rows={3}
              className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register("description")}
            />
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4 text-sm">
      <div className="space-y-3 rounded-xl border border-border p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Tỉnh/thành</p>
            <p className="mt-0.5 font-medium text-foreground">{place.province}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Loại địa điểm</p>
            <p className="mt-0.5 font-medium text-foreground">{place.category}</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">Vị trí</p>
          <p className="mt-0.5 flex items-center gap-1.5 font-medium text-foreground">
            <MapPin size={15} className="shrink-0 text-primary" aria-hidden="true" />
            <span>{place.location}</span>
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">Địa chỉ chi tiết</p>
          <p className="mt-0.5 text-foreground">{place.address}</p>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">Mô tả</p>
          <p className="mt-0.5 leading-relaxed text-muted-foreground">
            {place.description || "Chưa có dữ liệu"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Tọa độ (Lat, Lng)</p>
          <p className="mt-0.5 font-medium text-foreground tabular-nums">
            {place.coordinates !== null
              ? `${place.coordinates.lat}, ${place.coordinates.lng}`
              : "Chưa có dữ liệu"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">Giờ mở cửa</p>
          <p className="mt-0.5 font-medium text-foreground tabular-nums">
            {place.openingHours || "Chưa có dữ liệu"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">Giá vé tham khảo</p>
          <p className="mt-0.5 font-medium text-foreground tabular-nums">
            {formatTicketPriceDisplay(place.ticketPriceVND)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground">Nguồn dữ liệu</p>
          <p className="mt-0.5 font-medium text-foreground">{place.dataSource}</p>
        </div>
      </div>

      <div className="rounded-xl border border-border p-4">
        <p className="text-xs font-medium text-muted-foreground">Ngày kiểm tra gần nhất</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="font-medium text-foreground tabular-nums">
            {checkInfo.formattedDate}
          </span>
          {checkInfo.isOverdue90 && checkInfo.daysSince !== null ? (
            <Badge variant="warning" className="gap-1">
              <WarningCircle size={13} weight="fill" aria-hidden="true" />
              <span>Quá {checkInfo.daysSince} ngày</span>
            </Badge>
          ) : null}
        </div>
        {checkInfo.isOverdue90 ? (
          <p className="mt-1.5 text-xs text-warning">
            Đã vượt mốc 90 ngày kể từ lần kiểm tra gần nhất (mốc tham chiếu 30/11/2026).
          </p>
        ) : null}
      </div>
    </div>
  );
}
