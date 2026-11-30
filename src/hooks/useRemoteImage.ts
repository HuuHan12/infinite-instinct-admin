import * as React from "react";
/** Commons thumbnails can be unavailable while the original image still works. */
function originalPhotoUrl(src: string): string | undefined {
 const match = src.match(/^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/([^/]+\/[^/]+\/.+)\/[^/?]+(?:\?.*)?$/);
 return match ? `https://upload.wikimedia.org/wikipedia/commons/${match[1]}` : undefined;
}
export function useRemoteImage(src?: string) {
 const [failedUrls, setFailedUrls] = React.useState<string[]>([]);
 const imageSrc = src && failedUrls.includes(src) ? originalPhotoUrl(src) : src;
 const failed = !imageSrc || failedUrls.includes(imageSrc);
 function onError() { if (imageSrc) setFailedUrls((old) => old.includes(imageSrc) ? old : [...old, imageSrc]); }
 return { imageSrc, failed, onError };
}
