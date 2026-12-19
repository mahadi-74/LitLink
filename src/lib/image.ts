export interface CompressedImageResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg' | 'original';
}

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

function replaceExtension(filename: string, ext: string): string {
  const dot = filename.lastIndexOf('.');
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  return `${base}.${ext}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image.'));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Resizes an image to fit within maxWidth x maxHeight (without upscaling)
 * and encodes it as WebP (falling back to JPEG if WebP encoding is unsupported).
 * Keeps the original file if re-encoding produces a larger file and no resize occurred.
 */
export async function compressCoverImage(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressedImageResult> {
  const maxWidth = options.maxWidth ?? 800;
  const maxHeight = options.maxHeight ?? 1200;
  const quality = options.quality ?? 0.82;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;

    if (!srcW || !srcH) {
      throw new Error('Selected image has invalid dimensions.');
    }

    const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));
    const wasResized = scale < 1;

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        file,
        originalSize: file.size,
        compressedSize: file.size,
        width: srcW,
        height: srcH,
        format: 'original',
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Try WebP first; fallback to JPEG if browser returns null or non-WebP
    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    let mime = 'image/webp';
    let format: 'webp' | 'jpeg' = 'webp';
    let ext = 'webp';

    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      mime = 'image/jpeg';
      format = 'jpeg';
      ext = 'jpg';
    }

    if (!blob) {
      return {
        file,
        originalSize: file.size,
        compressedSize: file.size,
        width: srcW,
        height: srcH,
        format: 'original',
      };
    }

    // If not resized and already smaller in original format (e.g. tiny pre-optimized WebP), keep original
    if (!wasResized && blob.size >= file.size) {
      return {
        file,
        originalSize: file.size,
        compressedSize: file.size,
        width: srcW,
        height: srcH,
        format: 'original',
      };
    }

    const compressedFile = new File([blob], replaceExtension(file.name, ext), {
      type: mime,
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      originalSize: file.size,
      compressedSize: compressedFile.size,
      width: targetW,
      height: targetH,
      format,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
