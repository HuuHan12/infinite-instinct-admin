import * as React from "react";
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
import { Textarea } from "@/component/ui/textarea";
import type { PlaceReportItem } from "@/types/placeReports";
import type { PlaceItem, UpdatePlaceDetailsInput } from "@/types/places";
import { formatNumber } from "@/utils/format";

interface EditPlaceFromReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  place: PlaceItem | null;
  report: PlaceReportItem;
  isSaving: boolean;
  onSave: (input: UpdatePlaceDetailsInput, summaryNote: string) => Promise<void>;
}

export function EditPlaceFromReportDialog({
  open,
  onOpenChange,
  place,
  report,
  isSaving,
  onSave,
}: EditPlaceFromReportDialogProps) {
  const [openingHours, setOpeningHours] = React.useState("");
  const [ticketPrice, setTicketPrice] = React.useState("");
  const [lat, setLat] = React.useState("");
  const [lng, setLng] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const prevOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (open && !prevOpenRef.current && place) {
      setOpeningHours(place.openingHours ?? "");
      setTicketPrice(
        place.ticketPriceVND === null ? "" : String(place.ticketPriceVND)
      );
      setLat(place.coordinates ? String(place.coordinates.lat) : "");
      setLng(place.coordinates ? String(place.coordinates.lng) : "");
      setAddress(place.address);
      setDescription(place.description);
      setFormError(null);
    }
    prevOpenRef.current = open;
  }, [open, place]);

  if (!place) return null;

  const suggested = report.suggested;

  const handleApplySuggestion = () => {
    if (!suggested) return;
    if (suggested.openingHours !== undefined) {
      setOpeningHours(suggested.openingHours);
    }
    if (suggested.ticketPriceVND !== undefined) {
      setTicketPrice(String(suggested.ticketPriceVND));
    }
    if (suggested.coordinates !== undefined) {
      setLat(String(suggested.coordinates.lat));
      setLng(String(suggested.coordinates.lng));
    }
    if (suggested.address !== undefined) {
      setAddress(suggested.address);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedAddress = address.trim();
    if (!trimmedAddress) {
      setFormError("Vui lòng nhập địa chỉ địa điểm.");
      return;
    }

    let parsedPrice: number | null = null;
    if (ticketPrice.trim() !== "") {
      const n = Number(ticketPrice.trim());
      if (Number.isNaN(n) || n < 0) {
        setFormError("Giá vé phải là số không âm (nhập 0 nếu miễn phí).");
        return;
      }
      parsedPrice = n;
    }

    const hasLat = lat.trim() !== "";
    const hasLng = lng.trim() !== "";
    if (hasLat !== hasLng) {
      setFormError("Vui lòng nhập đủ cả vĩ độ (lat) và kinh độ (lng) hoặc để trống cả hai.");
      return;
    }

    let parsedCoords = null;
    if (hasLat && hasLng) {
      const nLat = Number(lat.trim());
      const nLng = Number(lng.trim());
      if (
        Number.isNaN(nLat) ||
        Number.isNaN(nLng) ||
        nLat < -90 ||
        nLat > 90 ||
        nLng < -180 ||
        nLng > 180
      ) {
        setFormError("Tọa độ không hợp lệ (lat: -90..90, lng: -180..180).");
        return;
      }
      parsedCoords = { lat: nLat, lng: nLng };
    }

    const input: UpdatePlaceDetailsInput = {
      name: place.name,
      category: place.category,
      province: place.province,
      location: place.location,
      address: trimmedAddress,
      description: description.trim() || place.description,
      coordinates: parsedCoords,
      openingHours: openingHours.trim() || null,
      ticketPriceVND: parsedPrice,
      dataSource: place.dataSource,
    };

    try {
      await onSave(
        input,
        `Đã đối chiếu và cập nhật "${place.name}" từ báo cáo ${report.code}.`
      );
      onOpenChange(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Không thể lưu thay đổi địa điểm."
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="max-w-xl gap-4 p-5 sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle>Sửa địa điểm từ báo cáo {report.code}</DialogTitle>
          <DialogDescription>
            Kiểm tra giá trị hiện tại và đề xuất trước khi lưu. Lưu sửa địa điểm không tự động đánh dấu báo cáo đã xử lý.
          </DialogDescription>
        </DialogHeader>

        {suggested ? (
          <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-primary">
                Đề xuất từ người báo cáo ({report.reporterUsername})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 bg-card px-2.5 text-xs"
                onClick={handleApplySuggestion}
              >
                Chép đề xuất vào form
              </Button>
            </div>
            <ul className="space-y-1 text-foreground">
              {suggested.openingHours !== undefined ? (
                <li>
                  Giờ mở cửa đề xuất: <strong>{suggested.openingHours}</strong>
                </li>
              ) : null}
              {suggested.ticketPriceVND !== undefined ? (
                <li>
                  Giá vé đề xuất:{" "}
                  <strong>
                    {suggested.ticketPriceVND === 0
                      ? "Miễn phí (0 đ)"
                      : `${formatNumber(suggested.ticketPriceVND)} đ`}
                  </strong>
                </li>
              ) : null}
              {suggested.coordinates !== undefined ? (
                <li className="tabular-nums">
                  Tọa độ đề xuất:{" "}
                  <strong>
                    {suggested.coordinates.lat}, {suggested.coordinates.lng}
                  </strong>
                </li>
              ) : null}
              {suggested.address !== undefined ? (
                <li>
                  Địa chỉ đề xuất: <strong>{suggested.address}</strong>
                </li>
              ) : null}
              {suggested.closedNote !== undefined ? (
                <li>
                  Ghi chú đóng cửa: <strong>{suggested.closedNote}</strong>
                </li>
              ) : null}
            </ul>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-report-hours">Giờ mở cửa</Label>
              <Input
                id="edit-report-hours"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                placeholder="VD: 06:00 – 18:00"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-report-price">Giá vé (VND)</Label>
              <Input
                id="edit-report-price"
                type="number"
                min={0}
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                placeholder="0 nếu miễn phí"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-report-lat">Vĩ độ (Lat)</Label>
              <Input
                id="edit-report-lat"
                type="number"
                step="any"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-report-lng">Kinh độ (Lng)</Label>
              <Input
                id="edit-report-lng"
                type="number"
                step="any"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-report-address">Địa chỉ</Label>
            <Input
              id="edit-report-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-report-desc">Mô tả</Label>
            <Textarea
              id="edit-report-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {formError ? (
            <p role="alert" className="text-xs text-destructive">
              {formError}
            </p>
          ) : null}

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Đang lưu..." : "Lưu sửa địa điểm"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
