import * as React from "react";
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
  const [errored, setErrored] = React.useState(false);

  const dims = size === "sm" ? "h-10 w-10 rounded-lg" : "h-44 w-full rounded-xl";

  if (!src || errored) {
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
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setErrored(true)}
      className={cn("shrink-0 border border-border object-cover", dims, className)}
    />
  );
}
