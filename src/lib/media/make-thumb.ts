// The browser side of the thumbnails (speed program, item G3): makes the smaller file of the same picture that is uploaded next to an original (the rule for its name is
// in ./thumb.ts). The editors already scale an upload to at most 1200 px and store it as WebP (src/components/ui/FileUploadDropzone.tsx); this takes that WebP and scales
// it again to `width` px. PROPORTIONAL: the height follows the width, nothing is cropped, and a picture narrower than `width` is not enlarged (it is re-encoded as it is).
// Browser only (createImageBitmap and a canvas). It never throws: a browser that cannot do it (no WebP encoder: Safari before 17 hands back a PNG) answers null, and the
// caller then uploads no derivative, which is fine: the guest menu falls back to the original.

/** WebP quality of a derivative (the same 80 the server-side scripts use). */
export const THUMB_QUALITY = 0.8;

export async function makeThumbBlob(source: Blob, width: number): Promise<Blob | null> {
  try {
    if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return null;
    const bitmap = await createImageBitmap(source);
    try {
      const scale = Math.min(1, width / bitmap.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) return null;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', THUMB_QUALITY));
      return blob && blob.type === 'image/webp' && blob.size > 0 ? blob : null;
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}
