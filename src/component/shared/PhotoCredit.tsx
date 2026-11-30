import type { ImageCredit } from "@/types/media";
export function PhotoCredit({ credit }: { credit?: ImageCredit }) {
 if (!credit) return null;
 return <p className="break-words text-[11px] leading-relaxed text-muted-foreground">Ảnh tham khảo · {credit.author && `${credit.author} · `}<a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">{credit.source}</a>{credit.licenseUrl && <>{" · "}<a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{credit.license}</a></>} · hiển thị cắt khung</p>;
}
