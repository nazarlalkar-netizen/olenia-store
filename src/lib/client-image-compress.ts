export interface CompressImageOptions {
  maxSide?: number;
  quality?: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Не вдалося прочитати зображення.'));
    };
    img.src = url;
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
 * Оптимізує фото прямо у браузері майстрині (через Canvas до ~1400px по довшій стороні),
 * щоб навіть важкі 8-15 МБ фото з телефону легко проходили ліміти хостингу та швидко вантажились.
 */
export async function compressImageForUpload(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  const maxSide = options.maxSide ?? 1400;
  const quality = options.quality ?? 0.85;

  let sourceWidth = 0;
  let sourceHeight = 0;
  let drawable: ImageBitmap | HTMLImageElement | null = null;
  let isBitmap = false;

  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      sourceWidth = bitmap.width;
      sourceHeight = bitmap.height;
      drawable = bitmap;
      isBitmap = true;
    }
  } catch {
    drawable = null;
  }

  if (!drawable) {
    const img = await loadImageElement(file);
    sourceWidth = img.naturalWidth || img.width;
    sourceHeight = img.naturalHeight || img.height;
    drawable = img;
  }

  try {
    if (!sourceWidth || !sourceHeight) {
      return file;
    }

    const longest = Math.max(sourceWidth, sourceHeight);
    const scale = longest > maxSide ? maxSide / longest : 1;
    const targetW = Math.max(1, Math.round(sourceWidth * scale));
    const targetH = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }

    // Тепла кремова підкладка на випадок PNG з прозорістю
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawable, 0, 0, targetW, targetH);

    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    let ext = 'webp';
    let mime = 'image/webp';

    // Деякі браузери (особливо старий Safari) замість image/webp повертають image/png або null
    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      ext = 'jpg';
      mime = 'image/jpeg';
    }

    if (!blob) {
      return file;
    }

    // Якщо стиснутий файл раптом більший за уже оптимізований крихітний оригінал (< 600 КБ і вже <= maxSide)
    if (scale === 1 && file.size < 600 * 1024 && blob.size > file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'olenia-photo';
    return new File([blob], `${baseName}.${ext}`, {
      type: mime,
      lastModified: Date.now(),
    });
  } finally {
    if (isBitmap && drawable && 'close' in drawable) {
      drawable.close();
    }
  }
}
