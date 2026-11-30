import * as React from "react";
import { Images } from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";
import { PlaceThumbnail } from "@/routes/places/components/PlaceThumbnail";
import type { PlaceImageItem } from "@/types/places";

interface PlaceImagesTabProps {
  placeName: string;
  images: PlaceImageItem[];
}

export function PlaceImagesTab({ placeName, images }: PlaceImagesTabProps) {
  const [preview, setPreview] = React.useState<PlaceImageItem | null>(null);

  if (images.length === 0) {
    return (
      <EmptyState
        title="Chưa có hình ảnh"
        description={`Địa điểm "${placeName}" hiện chưa có hình ảnh nào trong dữ liệu mẫu.`}
        icon={<Images size={22} />}
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setPreview(img)}
            className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PlaceThumbnail
              src={img.url}
              alt={img.caption || placeName}
              size="lg"
              className="h-28 rounded-none border-0"
            />
            <span className="truncate px-2.5 py-2 text-xs font-medium text-foreground group-hover:text-primary">
              {img.caption || "Xem ảnh lớn"}
            </span>
          </button>
        ))}
      </div>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{preview?.caption || placeName}</DialogTitle>
            <DialogDescription>Xem ảnh lớn — {placeName}</DialogDescription>
          </DialogHeader>
          {preview ? (
            <PlaceThumbnail
              src={preview.url}
              alt={preview.caption || placeName}
              size="lg"
              className="h-72 w-full rounded-lg sm:h-80"
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
