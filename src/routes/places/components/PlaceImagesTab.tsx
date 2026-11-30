import { PhotoCredit } from "@/component/shared/PhotoCredit";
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
  const previewOpener = React.useRef<HTMLButtonElement | null>(null);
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
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        {images.map((img) => (
          <div key={img.id} className="min-w-0 space-y-2">
          <button
            type="button"
            onClick={(e) => { previewOpener.current = e.currentTarget; setPreview(img); }}
            className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PlaceThumbnail
              src={img.url}
              alt={img.caption || placeName}
              size="lg"
              className="h-44 rounded-none border-0"
            />
            <span className="line-clamp-2 px-3 py-2 text-xs font-medium text-foreground group-hover:text-primary">
              {img.caption || "Xem ảnh lớn"}
            </span>
          </button>
          <PhotoCredit credit={img.credit} />
          </div>
        ))}
      </div>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent onCloseAutoFocus={(e) => { e.preventDefault(); previewOpener.current?.focus(); }} className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{preview?.caption || placeName}</DialogTitle>
            <DialogDescription>Xem ảnh lớn — {placeName}</DialogDescription>
          </DialogHeader>
          {preview ? (
            <PlaceThumbnail
              src={preview.url}
              alt={preview.caption || placeName}
              size="lg"
              className="h-auto max-h-[65dvh] w-full rounded-lg object-contain"
            />
          ) : null}
          {preview && <PhotoCredit credit={preview.credit} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
