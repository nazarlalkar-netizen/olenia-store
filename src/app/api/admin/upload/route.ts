import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminAuth } from '@/lib/admin-auth';
import {
  OLENIA_MEDIA_BUCKET,
  extractOleniaMediaPath,
} from '@/lib/product-utils';
import {
  createSupabaseAdminClient,
  getSupabaseAdminConfig,
} from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 МБ (із запасом під ліміт 4.5 МБ Vercel)
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/png': 'png',
  'image/avif': 'avif',
};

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
          : 'Для завантаження фото потрібно додати SUPABASE_SERVICE_ROLE_KEY у налаштуваннях Vercel.',
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Не вдалося прочитати файл зображення.' },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: 'Файл зображення відсутній у запиті.' },
      { status: 400 }
    );
  }

  if (file.size <= 0) {
    return NextResponse.json(
      { ok: false, error: 'Обраний файл порожній.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Файл занадто великий після стиснення (понад 4 МБ). Спробуйте обрати інше фото.',
      },
      { status: 413 }
    );
  }

  const mime = (file.type || 'image/jpeg').toLowerCase();
  const ext = ALLOWED_MIME_EXT[mime];
  if (!ext) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Підтримуються лише зображення у форматах JPG, WebP, PNG або AVIF.',
      },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const objectPath = `products/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(OLENIA_MEDIA_BUCKET)
    .upload(objectPath, buffer, {
      contentType: mime,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    console.error('[OLENIA /api/admin/upload POST]', uploadError.message);
    return NextResponse.json(
      {
        ok: false,
        error: `Не вдалося зберегти фото у сховище: ${uploadError.message}`,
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
      url: publicUrlData.publicUrl,
      path: objectPath,
    },
    { status: 201 }
  );
}

export async function DELETE(request: NextRequest) {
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
          : 'Для видалення фото зі сховища потрібно додати SUPABASE_SERVICE_ROLE_KEY у налаштуваннях Vercel.',
      },
      { status: 503 }
    );
  }

  let url = request.nextUrl.searchParams.get('url')?.trim() ?? '';
  if (!url) {
    try {
      const body = (await request.json()) as { url?: unknown };
      if (typeof body?.url === 'string') url = body.url.trim();
    } catch {
      // Ігноруємо відсутнє тіло
    }
  }

  if (!url) {
    return NextResponse.json(
      { ok: false, error: 'Не вказано URL фотографії для видалення.' },
      { status: 400 }
    );
  }

  const objectPath = extractOleniaMediaPath(url);
  if (!objectPath) {
    // Локальні /images/products/*.jpg не лежать у бакеті Supabase Storage — просто підтверджуємо
    return NextResponse.json({ ok: true, skippedLocal: true }, { status: 200 });
  }

  const { error } = await supabase.storage
    .from(OLENIA_MEDIA_BUCKET)
    .remove([objectPath]);

  if (error) {
    console.error('[OLENIA /api/admin/upload DELETE]', error.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося видалити фото зі сховища: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, deletedPath: objectPath }, { status: 200 });
}
