import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminAuth } from '@/lib/admin-auth';
import { OLENIA_MEDIA_BUCKET } from '@/lib/product-utils';
import {
  createSupabaseAdminClient,
  getSupabaseAdminConfig,
} from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 МБ

const MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

const EXT_TO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

function resolveVideoTypeAndExt(
  rawMime: string,
  fileName: string
): { mime: string; ext: string } | null {
  const normalizedMime = rawMime.trim().toLowerCase().split(';')[0] ?? '';
  if (normalizedMime in MIME_TO_EXT) {
    return {
      mime: normalizedMime,
      ext: MIME_TO_EXT[normalizedMime],
    };
  }

  // На частині Android/iOS пристроїв .mov або .mp4 можуть передаватись як video/x-m4v чи порожній MIME
  const cleanExt = fileName.trim().toLowerCase().split('.').pop() ?? '';
  if (cleanExt in EXT_TO_MIME) {
    const inferredMime = EXT_TO_MIME[cleanExt];
    return {
      mime: inferredMime,
      ext: MIME_TO_EXT[inferredMime],
    };
  }

  return null;
}

export async function POST(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const adminConfig = getSupabaseAdminConfig();
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        serviceKeyMissing: true,
        error: adminConfig.misconfiguredPublishableKey
          ? 'У змінну SUPABASE_SERVICE_ROLE_KEY додано публічний ключ (sb_publishable_...). Замініть його на секретний ключ (sb_secret_... або service_role) у налаштуваннях Vercel.'
          : 'Для завантаження відео потрібно додати SUPABASE_SERVICE_ROLE_KEY у налаштуваннях Vercel.',
      },
      { status: 503 }
    );
  }

  let body: { fileName?: unknown; contentType?: unknown; sizeBytes?: unknown } | null = null;
  try {
    body = (await request.json()) as {
      fileName?: unknown;
      contentType?: unknown;
      sizeBytes?: unknown;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат запиту для завантаження відео.' },
      { status: 400 }
    );
  }

  const fileName = typeof body?.fileName === 'string' ? body.fileName : '';
  const rawMime = typeof body?.contentType === 'string' ? body.contentType : '';
  const sizeBytes = Number(body?.sizeBytes);

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return NextResponse.json(
      { ok: false, error: 'Обраний відеофайл порожній або пошкоджений.' },
      { status: 400 }
    );
  }

  if (sizeBytes > MAX_VIDEO_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Відео перевищує ліміт 50 МБ. Обріжте ролик до 10–30 секунд або зменшіть якість перед завантаженням.',
      },
      { status: 413 }
    );
  }

  const resolved = resolveVideoTypeAndExt(rawMime, fileName);
  if (!resolved) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Підтримуються лише відео у форматах MP4, MOV (QuickTime) або WebM.',
      },
      { status: 400 }
    );
  }

  const objectPath = `videos/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${resolved.ext}`;

  const { data: signedData, error: signedError } = await supabase.storage
    .from(OLENIA_MEDIA_BUCKET)
    .createSignedUploadUrl(objectPath);

  if (signedError || !signedData?.signedUrl) {
    console.error('[OLENIA /api/admin/upload-video POST]', signedError?.message);
    return NextResponse.json(
      {
        ok: false,
        error: `Не вдалося підготувати посилання для відео: ${signedError?.message ?? 'помилка Storage'}`,
      },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = supabase.storage
    .from(OLENIA_MEDIA_BUCKET)
    .getPublicUrl(objectPath);

  return NextResponse.json(
    {
      ok: true,
      signedUrl: signedData.signedUrl,
      token: signedData.token,
      path: signedData.path || objectPath,
      publicUrl: publicUrlData.publicUrl,
      contentType: resolved.mime,
    },
    { status: 200 }
  );
}
