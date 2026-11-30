import { useRemoteImage } from "@/hooks/useRemoteImage";
import { MapPin } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface PlaceThumbnailProps {
  src?: string;
  alt: string;
  size?: "sm" | "lg";
  className?: string;
}

export function PlaceThumbnail({
  src,
  alt,
  size = "sm",
  className,
}: PlaceThumbnailProps) {
  const { imageSrc, failed, onError } = useRemoteImage(src);

  const dims = size === "sm" ? "h-14 w-16 rounded-lg" : "h-56 w-full rounded-xl";

  if (failed) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center border border-border bg-muted/70 text-muted-foreground",
          dims,
          className
        )}
        aria-label={`Chưa có ảnh cho ${alt}`}
      >
        <MapPin size={size === "sm" ? 18 : 28} weight="duotone" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={onError}
      className={cn("shrink-0 border border-border object-cover", dims, className)}
    />
  );
}
