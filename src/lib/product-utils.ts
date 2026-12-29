import {
  CATALOG_CATEGORIES,
  type Product,
  type ProductAudience,
  type ProductCategoryId,
  type ProductSpecs,
  type ProductStatus,
} from '@/data/products';

export const OLENIA_MEDIA_BUCKET = 'olenia-media';
export const DEFAULT_PRODUCT_AUTHOR = 'Natali — створено вручну в одному екземплярі';

const UKR_TRANSLIT: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ye',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  ї: 'yi',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'yu',
  я: 'ya',
  "'": '',
  '’': '',
};

export function slugifyProductTitle(title: string): string {
  const lower = title.toLowerCase().trim();
  let transliterated = '';
  for (const ch of lower) {
    if (ch in UKR_TRANSLIT) {
      transliterated += UKR_TRANSLIT[ch];
    } else {
      transliterated += ch;
    }
  }
  const clean = transliterated
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 46)
    .replace(/-+$/, '');

  return clean || 'olenia-product';
}

export function generateProductId(title: string): string {
  const base = slugifyProductTitle(title);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base}-${rand}`;
}

export function isValidCategory(value: unknown): value is ProductCategoryId {
  return value === 'macrame' || value === 'knitted' || value === 'accessories';
}

export function isValidAudience(value: unknown): value is ProductAudience {
  return value === 'women' || value === 'men' || value === 'unisex';
}

export function isValidStatus(value: unknown): value is ProductStatus {
  return value === 'in_stock' || value === 'made_to_order';
}

export function getSubcategoriesForCategory(category: ProductCategoryId): string[] {
  return CATALOG_CATEGORIES.find((c) => c.id === category)?.subcategories ?? [];
}

/**
 * Якщо URL вказує на публічний об'єкт бакета olenia-media в Supabase Storage,
 * повертає відносний шлях всередині бакета (наприклад, "products/123-abc.webp").
 * Інакше повертає null (наприклад, для локальних /images/products/*.jpg).
 */
export function extractOleniaMediaPath(url: string): string | null {
  const marker = `/storage/v1/object/public/${OLENIA_MEDIA_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const raw = url.slice(idx + marker.length).split('?')[0]?.trim();
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function sanitizeImageList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (!trimmed.startsWith('/') && !trimmed.startsWith('https://')) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    clean.push(trimmed);
    if (clean.length >= 20) break;
  }
  return clean;
}

export function sanitizeSpecs(raw: unknown): ProductSpecs {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const str = (key: keyof ProductSpecs, fallback = '') => {
    const v = obj[key];
    return typeof v === 'string' ? v.trim().slice(0, 240) : fallback;
  };
  return {
    size: str('size', 'За запитом'),
    color: str('color', 'За узгодженням'),
    material: str('material', 'Ручна робота'),
    technique: str('technique', 'Авторська техніка OLENIA'),
    author: str('author', DEFAULT_PRODUCT_AUTHOR) || DEFAULT_PRODUCT_AUTHOR,
  };
}

export function normalizePrice(raw: unknown): { ok: true; value: number | null } | { ok: false; error: string } {
  if (raw === null || raw === undefined || raw === '') {
    return { ok: true, value: null };
  }
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim().replace(/\s+/g, ''));
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, error: 'Ціна має бути додатним числом або порожнім полем.' };
  }
  return { ok: true, value: Math.round(num) };
}

export interface AdminProductPayload extends Product {
  slug: string;
  sortOrder: number;
  isVisible: boolean;
  createdAt?: string;
  updatedAt?: string;
}
