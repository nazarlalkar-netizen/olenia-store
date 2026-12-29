'use client';

export const MAX_PRODUCT_VIDEO_BYTES = 50 * 1024 * 1024; // 50 МБ

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const EXT_TO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

function inferVideoMime(file: File): string | null {
  const mime = (file.type || '').trim().toLowerCase().split(';')[0] ?? '';
  if (ALLOWED_VIDEO_MIMES.has(mime)) return mime;

  const ext = file.name.trim().toLowerCase().split('.').pop() ?? '';
  if (ext in EXT_TO_MIME) return EXT_TO_MIME[ext];
  return null;
}

export interface VideoUploadResult {
  publicUrl: string;
  path: string;
}

/**
 * Отримує Signed Upload URL від захищеного роута `/api/admin/upload-video`
 * та завантажує відео напряму з браузера у Supabase Storage з відслідковуванням прогресу (%).
 */
export async function uploadProductVideoDirect(
  file: File,
  onProgress?: (percent: number) => void
): Promise<VideoUploadResult> {
  if (file.size <= 0) {
    throw new Error('Обраний відеофайл порожній.');
  }

  if (file.size > MAX_PRODUCT_VIDEO_BYTES) {
    throw new Error(
      'Відео перевищує 50 МБ. Обріжте ролик до 10–30 секунд або оберіть менший файл.'
    );
  }

  const resolvedMime = inferVideoMime(file);
  if (!resolvedMime) {
    throw new Error('Підтримуються лише формати MP4, MOV або WebM.');
  }

  onProgress?.(2);

  const signRes = await fetch('/api/admin/upload-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      contentType: resolvedMime,
      sizeBytes: file.size,
    }),
  });

  const signPayload = (await signRes.json().catch(() => null)) as {
    ok?: boolean;
    signedUrl?: string;
    path?: string;
    publicUrl?: string;
    contentType?: string;
    error?: string;
  } | null;

  if (
    !signRes.ok ||
    !signPayload?.ok ||
    !signPayload.signedUrl ||
    !signPayload.publicUrl
  ) {
    throw new Error(
      signPayload?.error || 'Не вдалося отримати дозвіл на завантаження відео.'
    );
  }

  const normalizedFile =
    file.type === (signPayload.contentType ?? resolvedMime)
      ? file
      : new File([file], file.name || 'video.mp4', {
          type: signPayload.contentType ?? resolvedMime,
        });

  const formData = new FormData();
  formData.append('cacheControl', '31536000');
  formData.append('', normalizedFile);

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signPayload.signedUrl!);
    xhr.setRequestHeader('x-upsert', 'false');

    xhr.upload.onprogress = (evt) => {
      if (!evt.lengthComputable || evt.total <= 0) return;
      const pct = Math.min(99, Math.max(5, Math.round((evt.loaded / evt.total) * 100)));
      onProgress?.(pct);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
        return;
      }

      let errMsg = `Помилка завантаження у сховище (код ${xhr.status}).`;
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          message?: string;
          error?: string;
        };
        if (parsed?.message) errMsg = parsed.message;
        else if (parsed?.error) errMsg = parsed.error;
      } catch {
        // Залишаємо базове повідомлення
      }
      reject(new Error(errMsg));
    };

    xhr.onerror = () => {
      reject(
        new Error('Помилка мережі під час передачі відео. Перевірте інтернет і спробуйте ще раз.')
      );
    };

    xhr.onabort = () => {
      reject(new Error('Завантаження відео було скасовано.'));
    };

    xhr.send(formData);
  });

  return {
    publicUrl: signPayload.publicUrl,
    path: signPayload.path ?? '',
  };
}
