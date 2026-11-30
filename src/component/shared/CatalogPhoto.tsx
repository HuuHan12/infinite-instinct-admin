import { useRemoteImage } from "@/hooks/useRemoteImage";
import * as React from "react";
import { ImageBroken, ArrowsOut } from "@phosphor-icons/react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/component/ui/dialog";
import { PhotoCredit } from "./PhotoCredit";
import type { ImageCredit } from "@/types/media";
export function CatalogPhoto({ src, name, credit }: { src?: string; name: string; credit?: ImageCredit }) {
 const opener = React.useRef<HTMLButtonElement>(null);
 const [open, setOpen] = React.useState(false);
 const { imageSrc, failed, onError } = useRemoteImage(src);
 return <figure className="min-w-0 space-y-2">
 {failed ? <div role="img" aria-label={`Chưa tải được ảnh ${name}`} className="flex h-56 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-4 text-center text-sm text-muted-foreground"><ImageBroken size={28}/><span>{src ? "Không tải được ảnh từ nguồn bên ngoài" : "Chưa có hình ảnh"}</span></div> : <button ref={opener} type="button" aria-label={`Xem ảnh lớn ${name}`} onClick={() => setOpen(true)} className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-border focus-visible:ring-2 focus-visible:ring-ring"><img src={imageSrc} alt={name} loading="lazy" decoding="async" onError={onError} className="h-56 w-full object-cover sm:h-64"/><span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md bg-slate-950/65 px-2 py-1 text-xs text-white"><ArrowsOut size={14}/>Xem ảnh lớn</span></button>}
 <figcaption><PhotoCredit credit={credit}/></figcaption>
 <Dialog open={open} onOpenChange={setOpen}><DialogContent onCloseAutoFocus={(e) => { e.preventDefault(); opener.current?.focus(); }} className="sm:max-w-4xl"><DialogHeader><DialogTitle>{name}</DialogTitle><DialogDescription>Ảnh tham khảo từ nguồn bên ngoài; không xác minh tình trạng hiện tại.</DialogDescription></DialogHeader><img src={imageSrc} alt={name} className="max-h-[65dvh] w-full rounded-lg object-contain"/><PhotoCredit credit={credit}/></DialogContent></Dialog>
 </figure>;
}
