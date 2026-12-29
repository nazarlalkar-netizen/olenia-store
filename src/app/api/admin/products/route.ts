import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { products as fallbackProducts } from '@/data/products';
import { requireAdminAuth } from '@/lib/admin-auth';
import {
  mapSupabaseRowToAdminProduct,
  type SupabaseProductRow,
} from '@/lib/catalog';
import {
  OLENIA_MEDIA_BUCKET,
  extractOleniaMediaPath,
  generateProductId,
  getSubcategoriesForCategory,
  isValidAudience,
  isValidCategory,
  isValidStatus,
  normalizePrice,
  sanitizeImageList,
  sanitizeSpecs,
  slugifyProductTitle,
} from '@/lib/product-utils';
import {
  createSupabaseAdminClient,
  getSupabaseAdminConfig,
} from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

const SELECT_COLUMNS =
  'id, slug, title, category, subcategory, audience, status, price, images, video, specs, description, styling_tip, recommended_ids, featured, sort_order, is_visible, created_at, updated_at';

function missingServiceKeyResponse() {
  const adminConfig = getSupabaseAdminConfig();
  return NextResponse.json(
    {
      ok: false,
      serviceKeyMissing: true,
      error: adminConfig.misconfiguredPublishableKey
        ? 'У змінну SUPABASE_SERVICE_ROLE_KEY додано публічний ключ (sb_publishable_...). Замініть його на секретний ключ (sb_secret_... або service_role) у налаштуваннях Vercel.'
        : 'Для збереження та редагування товарів потрібно додати SUPABASE_SERVICE_ROLE_KEY у налаштуваннях Vercel.',
    },
    { status: 503 }
  );
}

async function cleanupUnusedMediaPaths(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  candidateUrls: string[],
  excludeProductId?: string
) {
  const uniquePaths = Array.from(
    new Set(
      candidateUrls
        .map((url) => extractOleniaMediaPath(url))
        .filter((p): p is string => Boolean(p))
    )
  );
  if (uniquePaths.length === 0) return;

  try {
    let query = supabase.from('olenia_products').select('id, images, video');
    if (excludeProductId) {
      query = query.neq('id', excludeProductId);
    }
    const { data } = await query;
    const stillUsedPaths = new Set<string>();
    for (const row of (data ?? []) as Array<{
      id: string;
      images: string[] | null;
      video: string | null;
    }>) {
      for (const img of row.images ?? []) {
        const path = extractOleniaMediaPath(img);
        if (path) stillUsedPaths.add(path);
      }
      if (row.video) {
        const videoPath = extractOleniaMediaPath(row.video);
        if (videoPath) stillUsedPaths.add(videoPath);
      }
    }

    const toDelete = uniquePaths.filter((p) => !stillUsedPaths.has(p));
    if (toDelete.length > 0) {
      await supabase.storage.from(OLENIA_MEDIA_BUCKET).remove(toDelete);
    }
  } catch (err) {
    console.warn('[OLENIA admin cleanupUnusedMediaPaths]', err);
  }
}

function sanitizeVideoUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
    return null;
  }
  return trimmed.slice(0, 600);
}

export async function GET(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const adminConfig = getSupabaseAdminConfig();
  if (adminConfig.misconfiguredPublishableKey) {
    return NextResponse.json(
      {
        ok: false,
        serviceKeyConfigured: false,
        error:
          'У змінну SUPABASE_SERVICE_ROLE_KEY додано публічний ключ (sb_publishable_...). Замініть його на секретний ключ (sb_secret_... або service_role) у налаштуваннях Vercel.',
      },
      { status: 500 }
    );
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    const fallbackAdmin = fallbackProducts.map((p, idx) => ({
      ...p,
      slug: p.id,
      sortOrder: (idx + 1) * 10,
      isVisible: true,
    }));
    return NextResponse.json(
      {
        ok: true,
        serviceKeyConfigured: false,
        products: fallbackAdmin,
      },
      { status: 200 }
    );
  }

  const { data, error } = await supabase
    .from('olenia_products')
    .select(SELECT_COLUMNS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[OLENIA /api/admin/products GET]', error.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося завантажити каталог: ${error.message}` },
      { status: 500 }
    );
  }

  const mapped = ((data ?? []) as SupabaseProductRow[]).map(mapSupabaseRowToAdminProduct);
  return NextResponse.json(
    {
      ok: true,
      serviceKeyConfigured: true,
      products: mapped,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const supabase = createSupabaseAdminClient();
  if (!supabase) return missingServiceKeyResponse();

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат даних запиту.' },
      { status: 400 }
    );
  }

  const title = String(rawBody.name ?? rawBody.title ?? '').trim();
  if (title.length < 2 || title.length > 180) {
    return NextResponse.json(
      { ok: false, error: 'Вкажіть назву виробу (від 2 до 180 символів).' },
      { status: 400 }
    );
  }

  const category = isValidCategory(rawBody.category) ? rawBody.category : null;
  if (!category) {
    return NextResponse.json(
      { ok: false, error: 'Оберіть коректну категорію.' },
      { status: 400 }
    );
  }

  const allowedSubs = getSubcategoriesForCategory(category);
  const rawSub = String(rawBody.subcategory ?? '').trim();
  const subcategory = allowedSubs.includes(rawSub)
    ? rawSub
    : allowedSubs[0] ?? 'Інше';

  const audience = isValidAudience(rawBody.audience) ? rawBody.audience : 'women';
  const status = isValidStatus(rawBody.status) ? rawBody.status : 'in_stock';

  const priceResult = normalizePrice(rawBody.price);
  if (!priceResult.ok) {
    return NextResponse.json({ ok: false, error: priceResult.error }, { status: 400 });
  }

  const images = sanitizeImageList(rawBody.images);
  const specs = sanitizeSpecs(rawBody.specs);
  const description = String(rawBody.description ?? '').trim().slice(0, 4000);
  const stylingRaw = String(rawBody.stylingNote ?? rawBody.styling_tip ?? '').trim();
  const stylingTip = stylingRaw ? stylingRaw.slice(0, 1200) : null;
  const video = sanitizeVideoUrl(rawBody.video);
  const isVisible = rawBody.isVisible === undefined ? true : Boolean(rawBody.isVisible);
  const recommendedIds = Array.isArray(rawBody.recommendedIds)
    ? rawBody.recommendedIds.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6)
    : [];

  let productId = generateProductId(title);
  // Переконаємось, що згенерований id/slug унікальний
  const { data: existingCheck } = await supabase
    .from('olenia_products')
    .select('id')
    .eq('id', productId)
    .maybeSingle();
  if (existingCheck) {
    productId = `${slugifyProductTitle(title)}-${Date.now().toString(36).slice(-5)}`;
  }

  const { data, error } = await supabase
    .from('olenia_products')
    .insert({
      id: productId,
      slug: productId,
      title,
      category,
      subcategory,
      audience,
      status,
      price: priceResult.value,
      images,
      video,
      specs,
      description,
      styling_tip: stylingTip,
      recommended_ids: recommendedIds,
      featured: Boolean(rawBody.featured),
      sort_order: typeof rawBody.sortOrder === 'number' ? rawBody.sortOrder : 0,
      is_visible: isVisible,
    })
    .select(SELECT_COLUMNS)
    .single();

  if (error || !data) {
    console.error('[OLENIA /api/admin/products POST]', error?.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося створити виріб: ${error?.message ?? 'помилка БД'}` },
      { status: 500 }
    );
  }

  revalidatePath('/');

  return NextResponse.json(
    {
      ok: true,
      product: mapSupabaseRowToAdminProduct(data as SupabaseProductRow),
    },
    { status: 201 }
  );
}

export async function PATCH(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const supabase = createSupabaseAdminClient();
  if (!supabase) return missingServiceKeyResponse();

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Некоректний формат даних запиту.' },
      { status: 400 }
    );
  }

  const id = String(rawBody.id ?? '').trim();
  if (!id) {
    return NextResponse.json(
      { ok: false, error: 'Не вказано ідентифікатор товару.' },
      { status: 400 }
    );
  }

  const { data: existingRow, error: fetchErr } = await supabase
    .from('olenia_products')
    .select(SELECT_COLUMNS)
    .eq('id', id)
    .maybeSingle();

  if (fetchErr || !existingRow) {
    return NextResponse.json(
      { ok: false, error: 'Виріб не знайдено в базі даних.' },
      { status: 404 }
    );
  }

  const updates: Record<string, unknown> = {};

  if (rawBody.name !== undefined || rawBody.title !== undefined) {
    const title = String(rawBody.name ?? rawBody.title ?? '').trim();
    if (title.length < 2 || title.length > 180) {
      return NextResponse.json(
        { ok: false, error: 'Назва виробу має містити від 2 до 180 символів.' },
        { status: 400 }
      );
    }
    updates.title = title;
  }

  if (rawBody.category !== undefined) {
    if (!isValidCategory(rawBody.category)) {
      return NextResponse.json(
        { ok: false, error: 'Оберіть коректну категорію.' },
        { status: 400 }
      );
    }
    updates.category = rawBody.category;
  }

  if (rawBody.subcategory !== undefined) {
    const targetCategory = isValidCategory(updates.category)
      ? updates.category
      : isValidCategory(existingRow.category)
        ? existingRow.category
        : 'macrame';
    const allowedSubs = getSubcategoriesForCategory(targetCategory);
    const sub = String(rawBody.subcategory ?? '').trim();
    updates.subcategory = allowedSubs.includes(sub) ? sub : allowedSubs[0] ?? sub;
  }

  if (rawBody.audience !== undefined) {
    if (!isValidAudience(rawBody.audience)) {
      return NextResponse.json(
        { ok: false, error: 'Некоректне значення поля «Для кого».' },
        { status: 400 }
      );
    }
    updates.audience = rawBody.audience;
  }

  if (rawBody.status !== undefined) {
    if (!isValidStatus(rawBody.status)) {
      return NextResponse.json(
        { ok: false, error: 'Некоректний статус товару.' },
        { status: 400 }
      );
    }
    updates.status = rawBody.status;
  }

  if (rawBody.price !== undefined) {
    const priceResult = normalizePrice(rawBody.price);
    if (!priceResult.ok) {
      return NextResponse.json({ ok: false, error: priceResult.error }, { status: 400 });
    }
    updates.price = priceResult.value;
  }

  const removedMediaUrls: string[] = [];
  if (rawBody.images !== undefined) {
    const nextImages = sanitizeImageList(rawBody.images);
    const prevImages = Array.isArray(existingRow.images) ? (existingRow.images as string[]) : [];
    removedMediaUrls.push(...prevImages.filter((url) => !nextImages.includes(url)));
    updates.images = nextImages;
  }

  if (rawBody.specs !== undefined) {
    updates.specs = sanitizeSpecs(rawBody.specs);
  }

  if (rawBody.description !== undefined) {
    updates.description = String(rawBody.description ?? '').trim().slice(0, 4000);
  }

  if (rawBody.stylingNote !== undefined || rawBody.styling_tip !== undefined) {
    const rawTip = String(rawBody.stylingNote ?? rawBody.styling_tip ?? '').trim();
    updates.styling_tip = rawTip ? rawTip.slice(0, 1200) : null;
  }

  if (rawBody.video !== undefined) {
    const nextVideo = sanitizeVideoUrl(rawBody.video);
    const prevVideo = typeof existingRow.video === 'string' ? existingRow.video.trim() : null;
    if (prevVideo && prevVideo !== nextVideo) {
      removedMediaUrls.push(prevVideo);
    }
    updates.video = nextVideo;
  }

  if (rawBody.isVisible !== undefined || rawBody.is_visible !== undefined) {
    updates.is_visible = Boolean(rawBody.isVisible ?? rawBody.is_visible);
  }

  if (rawBody.recommendedIds !== undefined) {
    updates.recommended_ids = Array.isArray(rawBody.recommendedIds)
      ? rawBody.recommendedIds
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0 && s !== id)
          .slice(0, 6)
      : [];
  }

  if (rawBody.featured !== undefined) {
    updates.featured = Boolean(rawBody.featured);
  }

  if (typeof rawBody.sortOrder === 'number') {
    updates.sort_order = Math.round(rawBody.sortOrder);
  }

  const { data: updatedRow, error: updateErr } = await supabase
    .from('olenia_products')
    .update(updates)
    .eq('id', id)
    .select(SELECT_COLUMNS)
    .single();

  if (updateErr || !updatedRow) {
    console.error('[OLENIA /api/admin/products PATCH]', updateErr?.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося оновити виріб: ${updateErr?.message ?? 'помилка БД'}` },
      { status: 500 }
    );
  }

  if (removedMediaUrls.length > 0) {
    await cleanupUnusedMediaPaths(supabase, removedMediaUrls, id);
  }

  revalidatePath('/');

  return NextResponse.json(
    {
      ok: true,
      product: mapSupabaseRowToAdminProduct(updatedRow as SupabaseProductRow),
    },
    { status: 200 }
  );
}

export async function DELETE(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const supabase = createSupabaseAdminClient();
  if (!supabase) return missingServiceKeyResponse();

  let id = request.nextUrl.searchParams.get('id')?.trim() ?? '';
  if (!id) {
    try {
      const body = (await request.json()) as { id?: unknown };
      if (typeof body?.id === 'string') id = body.id.trim();
    } catch {
      // Ігноруємо відсутнє тіло
    }
  }

  if (!id) {
    return NextResponse.json(
      { ok: false, error: 'Не вказано id товару для видалення.' },
      { status: 400 }
    );
  }

  const { data: existingRow } = await supabase
    .from('olenia_products')
    .select('id, images, video')
    .eq('id', id)
    .maybeSingle();

  const { error } = await supabase.from('olenia_products').delete().eq('id', id);

  if (error) {
    console.error('[OLENIA /api/admin/products DELETE]', error.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося видалити виріб: ${error.message}` },
      { status: 500 }
    );
  }

  if (existingRow) {
    const urlsToClean: string[] = Array.isArray(existingRow.images)
      ? [...(existingRow.images as string[])]
      : [];
    if (typeof existingRow.video === 'string' && existingRow.video.trim()) {
      urlsToClean.push(existingRow.video.trim());
    }
    if (urlsToClean.length > 0) {
      await cleanupUnusedMediaPaths(supabase, urlsToClean, id);
    }
  }

  revalidatePath('/');

  return NextResponse.json({ ok: true, id }, { status: 200 });
}
