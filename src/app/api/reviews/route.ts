import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { escapeHtml, sendTelegramNotification } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export interface ReviewItem {
  id: string;
  authorName: string;
  productTitle: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

interface SupabaseReviewRow {
  id: string;
  author_name: string;
  product_title: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const submissionBuckets = new Map<string, number[]>();

function getSupabaseConfig() {
  const url = (
    process.env.SUPABASE_URL ??
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    ""
  ).trim();
  const key = (
    process.env.SUPABASE_ANON_KEY ??
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    ""
  ).trim();

  return { url, key, isConfigured: Boolean(url && key) };
}

function createReviewSupabaseClient(url: string, key: string) {
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function mapReviewRow(row: SupabaseReviewRow): ReviewItem {
  return {
    id: row.id,
    authorName: row.author_name,
    productTitle: row.product_title,
    rating: Number(row.rating),
    comment: row.comment,
    createdAt: row.created_at,
  };
}

function getClientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local-visitor";
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  if (submissionBuckets.size > 500) {
    submissionBuckets.clear();
  }
  const timestamps = (submissionBuckets.get(clientKey) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    submissionBuckets.set(clientKey, timestamps);
    return false;
  }
  timestamps.push(now);
  submissionBuckets.set(clientKey, timestamps);
  return true;
}

function containsSuspiciousSpam(text: string): boolean {
  const urlMatches = text.match(/https?:\/\/|www\./gi);
  if (urlMatches && urlMatches.length > 2) return true;
  if (/<\s*script|javascript:|<\s*iframe/i.test(text)) return true;
  if (/(.)\1{14,}/.test(text)) return true;
  return false;
}

function formatKyivTimestamp(): string {
  return new Intl.DateTimeFormat("uk-UA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Kyiv",
  }).format(new Date());
}

export async function GET() {
  const { url, key, isConfigured } = getSupabaseConfig();

  if (!isConfigured) {
    return NextResponse.json(
      {
        ok: true,
        configured: false,
        mode: "fallback" as const,
        reviews: [] as ReviewItem[],
        averageRating: 0,
        totalCount: 0,
      },
      { status: 200 },
    );
  }

  try {
    const supabase = createReviewSupabaseClient(url, key);
    const { data, error, count } = await supabase
      .from("olenia_reviews")
      .select("id, author_name, product_title, rating, comment, created_at", {
        count: "exact",
      })
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("[OLENIA /api/reviews GET]", error.message);
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          mode: "fallback" as const,
          reviews: [] as ReviewItem[],
          averageRating: 0,
          totalCount: 0,
          error: "Тимчасово не вдалося завантажити відгуки.",
        },
        { status: 200 },
      );
    }

    const rows = (data ?? []) as SupabaseReviewRow[];
    const reviews = rows.map(mapReviewRow);
    const totalCount = typeof count === "number" ? count : reviews.length;
    const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
    const averageRating =
      reviews.length > 0 ? Math.round((sum / reviews.length) * 10) / 10 : 0;

    return NextResponse.json(
      {
        ok: true,
        configured: true,
        mode: "supabase" as const,
        reviews,
        averageRating,
        totalCount,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error(
      "[OLENIA /api/reviews GET unexpected]",
      err instanceof Error ? err.message : err,
    );
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        mode: "fallback" as const,
        reviews: [] as ReviewItem[],
        averageRating: 0,
        totalCount: 0,
        error: "Помилка з’єднання зі сховищем відгуків.",
      },
      { status: 200 },
    );
  }
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Некоректний формат даних запиту." },
      { status: 400 },
    );
  }

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json(
      { ok: false, error: "Дані відгуку відсутні." },
      { status: 400 },
    );
  }

  const body = rawBody as Record<string, unknown>;

  // Honeypot захист від автоматизованого спаму
  const honeypot = String(body.website ?? body.company ?? "").trim();
  if (honeypot.length > 0) {
    return NextResponse.json(
      { ok: false, error: "Не вдалося перевірити форму. Спробуйте ще раз." },
      { status: 400 },
    );
  }

  const clientKey = getClientKey(request);
  if (!checkRateLimit(clientKey)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Занадто багато відгуків за короткий час. Будь ласка, зачекайте кілька хвилин.",
      },
      { status: 429 },
    );
  }

  const authorName = String(body.authorName ?? body.author_name ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const productTitleRaw = String(
    body.productTitle ?? body.product_title ?? "",
  ).trim();
  const productTitle =
    productTitleRaw.length > 0 ? productTitleRaw.slice(0, 160) : null;
  const rating = Number(body.rating);
  const comment = String(body.comment ?? "")
    .trim()
    .replace(/\r\n/g, "\n");

  if (authorName.length < 2 || authorName.length > 80) {
    return NextResponse.json(
      {
        ok: false,
        error: "Будь ласка, вкажіть ваше ім’я (від 2 до 80 символів).",
      },
      { status: 400 },
    );
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { ok: false, error: "Оберіть оцінку від 1 до 5 зірок." },
      { status: 400 },
    );
  }

  if (comment.length < 5 || comment.length > 1200) {
    return NextResponse.json(
      {
        ok: false,
        error: "Текст відгуку має містити від 5 до 1200 символів.",
      },
      { status: 400 },
    );
  }

  if (containsSuspiciousSpam(authorName) || containsSuspiciousSpam(comment)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Відгук містить недопустимі фрагменти або забагато посилань. Будь ласка, перевірте текст.",
      },
      { status: 400 },
    );
  }

  const { url, key, isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        mode: "fallback" as const,
        error:
          "База відгуків ще не підключена на сервері (потрібні SUPABASE_URL та SUPABASE_ANON_KEY). Ви можете надіслати відгук напряму в Telegram майстрині.",
      },
      { status: 503 },
    );
  }

  try {
    const supabase = createReviewSupabaseClient(url, key);
    const { data, error } = await supabase
      .from("olenia_reviews")
      .insert({
        author_name: authorName,
        product_title: productTitle,
        rating,
        comment,
        is_published: true,
      })
      .select("id, author_name, product_title, rating, comment, created_at")
      .single();

    if (error || !data) {
      console.error("[OLENIA /api/reviews POST]", error?.message ?? "No data");
      return NextResponse.json(
        {
          ok: false,
          error:
            "Не вдалося зберегти відгук. Перевірте правильність полів або спробуйте пізніше.",
        },
        { status: 500 },
      );
    }

    const savedReview = mapReviewRow(data as SupabaseReviewRow);
    const stars = "★".repeat(savedReview.rating) + "☆".repeat(5 - savedReview.rating);

    const telegramHtml = [
      "<b>💬 Новий відгук на сайті OLENIA</b>",
      "",
      `<b>Оцінка:</b> ${stars} (${savedReview.rating}/5)`,
      `<b>Покупець:</b> ${escapeHtml(savedReview.authorName)}`,
      savedReview.productTitle
        ? `<b>Виріб:</b> ${escapeHtml(savedReview.productTitle)}`
        : "<b>Категорія:</b> Загальний відгук про бренд",
      "",
      `<b>Відгук:</b>\n«${escapeHtml(savedReview.comment)}»`,
      "",
      `<i>Дата (Київ): ${escapeHtml(formatKyivTimestamp())}</i>`,
    ].join("\n");

    const telegramResult = await sendTelegramNotification(telegramHtml);

    return NextResponse.json(
      {
        ok: true,
        configured: true,
        mode: "supabase" as const,
        review: savedReview,
        telegramNotified: telegramResult.sent,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error(
      "[OLENIA /api/reviews POST unexpected]",
      err instanceof Error ? err.message : err,
    );
    return NextResponse.json(
      {
        ok: false,
        error: "Виникла несподівана помилка під час збереження відгуку.",
      },
      { status: 500 },
    );
  }
}
