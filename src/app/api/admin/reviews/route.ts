import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminAuth } from '@/lib/admin-auth';
import {
  createSupabaseAdminClient,
  createSupabasePublicClient,
} from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

interface ReviewRow {
  id: string;
  author_name: string;
  product_title: string | null;
  rating: number;
  comment: string;
  is_published: boolean;
  created_at: string;
}

export async function GET(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const adminClient = createSupabaseAdminClient();
  const client = adminClient ?? createSupabasePublicClient();

  if (!client) {
    return NextResponse.json(
      {
        ok: true,
        serviceKeyConfigured: Boolean(adminClient),
        reviews: [],
      },
      { status: 200 }
    );
  }

  const { data, error } = await client
    .from('olenia_reviews')
    .select('id, author_name, product_title, rating, comment, is_published, created_at')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    console.error('[OLENIA /api/admin/reviews GET]', error.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося завантажити відгуки: ${error.message}` },
      { status: 500 }
    );
  }

  const reviews = ((data ?? []) as ReviewRow[]).map((row) => ({
    id: row.id,
    authorName: row.author_name,
    productTitle: row.product_title,
    rating: Number(row.rating),
    comment: row.comment,
    isPublished: row.is_published !== false,
    createdAt: row.created_at,
  }));

  return NextResponse.json(
    {
      ok: true,
      serviceKeyConfigured: Boolean(adminClient),
      reviews,
    },
    { status: 200 }
  );
}

export async function DELETE(request: NextRequest) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        serviceKeyMissing: true,
        error:
          'Для видалення відгуків потрібно додати SUPABASE_SERVICE_ROLE_KEY у налаштуваннях Vercel.',
      },
      { status: 503 }
    );
  }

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
      { ok: false, error: 'Не вказано id відгуку для видалення.' },
      { status: 400 }
    );
  }

  const { error } = await supabase.from('olenia_reviews').delete().eq('id', id);

  if (error) {
    console.error('[OLENIA /api/admin/reviews DELETE]', error.message);
    return NextResponse.json(
      { ok: false, error: `Не вдалося видалити відгук: ${error.message}` },
      { status: 500 }
    );
  }

  revalidatePath('/');

  return NextResponse.json({ ok: true, id }, { status: 200 });
}
