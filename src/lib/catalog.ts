import { products as fallbackProducts, type Product } from '@/data/products';
import {
  DEFAULT_PRODUCT_AUTHOR,
  isValidAudience,
  isValidCategory,
  isValidStatus,
  type AdminProductPayload,
} from './product-utils';
import {
  createSupabaseAdminClient,
  createSupabasePublicClient,
} from './supabase-server';

export interface SupabaseProductRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  subcategory: string;
  audience: string;
  status: string;
  price: number | null;
  images: string[] | null;
  video: string | null;
  specs: Record<string, unknown> | null;
  description: string | null;
  styling_tip: string | null;
  recommended_ids: string[] | null;
  featured: boolean | null;
  sort_order: number | null;
  is_visible: boolean | null;
  created_at: string;
  updated_at: string;
}

export function mapSupabaseRowToAdminProduct(
  row: SupabaseProductRow
): AdminProductPayload {
  const specsObj = row.specs ?? {};
  const specString = (key: string, fallback = '') =>
    typeof specsObj[key] === 'string' && String(specsObj[key]).trim().length > 0
      ? String(specsObj[key]).trim()
      : fallback;

  return {
    id: row.id,
    slug: row.slug || row.id,
    name: row.title,
    category: isValidCategory(row.category) ? row.category : 'macrame',
    subcategory: row.subcategory,
    audience: isValidAudience(row.audience) ? row.audience : 'women',
    status: isValidStatus(row.status) ? row.status : 'in_stock',
    price: typeof row.price === 'number' ? row.price : null,
    images: Array.isArray(row.images) ? row.images.filter((s) => typeof s === 'string' && s.trim().length > 0) : [],
    video: row.video?.trim() ? row.video.trim() : undefined,
    specs: {
      size: specString('size', 'За запитом'),
      color: specString('color', 'Узгоджується'),
      material: specString('material', 'Авторські матеріали'),
      technique: specString('technique', 'Ручна робота'),
      author: specString('author', DEFAULT_PRODUCT_AUTHOR),
    },
    description: row.description ?? '',
    stylingNote: row.styling_tip?.trim() ? row.styling_tip.trim() : undefined,
    recommendedIds: Array.isArray(row.recommended_ids)
      ? row.recommended_ids.filter((id) => typeof id === 'string' && id.trim().length > 0)
      : [],
    featured: Boolean(row.featured),
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
    isVisible: row.is_visible !== false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAdminToPublicProduct(item: AdminProductPayload): Product {
  return {
    id: item.id,
    slug: item.slug || item.id,
    name: item.name,
    category: item.category,
    subcategory: item.subcategory,
    audience: item.audience,
    status: item.status,
    price: item.price,
    images: item.images,
    video: item.video,
    specs: item.specs,
    description: item.description,
    stylingNote: item.stylingNote,
    recommendedIds: item.recommendedIds,
    featured: item.featured,
  };
}

const PRODUCT_SELECT_COLUMNS =
  'id, slug, title, category, subcategory, audience, status, price, images, video, specs, description, styling_tip, recommended_ids, featured, sort_order, is_visible, created_at, updated_at';

/**
 * Завантажує видимий каталог для публічної вітрини `/` із Supabase `olenia_products`.
 * У разі відсутності конфігурації або помилки мережі повертає безпечний fallback із `src/data/products.ts`.
 */
export async function getPublicCatalogProducts(): Promise<{
  products: Product[];
  source: 'supabase' | 'fallback';
}> {
  const supabase = createSupabasePublicClient() ?? createSupabaseAdminClient();
  if (!supabase) {
    return { products: fallbackProducts, source: 'fallback' };
  }

  try {
    const { data, error } = await supabase
      .from('olenia_products')
      .select(PRODUCT_SELECT_COLUMNS)
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error || !data) {
      console.error('[OLENIA catalog] Supabase read error, using fallback:', error?.message);
      return { products: fallbackProducts, source: 'fallback' };
    }

    const mapped = (data as SupabaseProductRow[]).map((row) =>
      mapAdminToPublicProduct(mapSupabaseRowToAdminProduct(row))
    );

    return { products: mapped, source: 'supabase' };
  } catch (err) {
    console.error('[OLENIA catalog] Unexpected error, using fallback:', err);
    return { products: fallbackProducts, source: 'fallback' };
  }
}
