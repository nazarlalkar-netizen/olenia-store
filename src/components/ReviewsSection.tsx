'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { brandConfig, buildTelegramDirectUrl } from '@/config/brand';
import { products as fallbackProducts, type Product } from '@/data/products';
import { OleniaFlower } from './OleniaFlower';

export interface ReviewItem {
  id: string;
  authorName: string;
  productTitle: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ReviewsResponsePayload {
  ok: boolean;
  configured: boolean;
  mode: 'supabase' | 'fallback';
  reviews: ReviewItem[];
  averageRating: number;
  totalCount: number;
  error?: string;
}

function formatReviewsCountLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} відгук`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} відгуки`;
  }
  return `${count} відгуків`;
}

function formatReviewDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('uk-UA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

function StarRow({
  rating,
  sizeClass = 'w-4 h-4',
}: {
  rating: number;
  sizeClass?: string;
}) {
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= rounded;
        return (
          <Star
            key={star}
            className={`${sizeClass} ${
              filled
                ? 'fill-[#A67B51] text-[#A67B51]'
                : 'fill-transparent text-[#A67B51]/35'
            }`}
            strokeWidth={1.6}
          />
        );
      })}
    </span>
  );
}

export function ReviewsSection({
  products = fallbackProducts,
}: {
  products?: Product[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'supabase' | 'fallback'>('supabase');
  const [configured, setConfigured] = useState(true);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Стан модального вікна «Залишити відгук»
  const [modalOpen, setModalOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const meterId = useId();
  const formHeadingId = useId();

  // Поля форми
  const [authorName, setAuthorName] = useState('');
  const [productTitle, setProductTitle] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [justSubmittedName, setJustSubmittedName] = useState<string | null>(null);

  const productTitles = useMemo(() => products.map((p) => p.name), [products]);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialReviews() {
      try {
        const response = await fetch('/api/reviews', { cache: 'no-store' });
        const data = (await response.json()) as ReviewsResponsePayload;
        if (cancelled) return;
        setConfigured(Boolean(data.configured));
        setMode(data.mode ?? 'fallback');
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setAverageRating(
          typeof data.averageRating === 'number' ? data.averageRating : 0
        );
        setTotalCount(typeof data.totalCount === 'number' ? data.totalCount : 0);
        if (!data.ok && data.error) {
          setFetchError(data.error);
        }
      } catch {
        if (cancelled) return;
        setMode('fallback');
        setFetchError('Тимчасово не вдалося завантажити відгуки.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchInitialReviews();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [modalOpen]);

  const handleOpenModal = () => {
    setFormError(null);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = authorName.trim();
    const trimmedComment = comment.trim();

    if (trimmedName.length < 2) {
      setFormError('Будь ласка, вкажіть ваше ім’я (щонайменше 2 символи).');
      return;
    }

    if (trimmedComment.length < 5) {
      setFormError('Поділіться враженням у тексті відгуку (від 5 символів).');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: trimmedName,
          productTitle: productTitle.trim() || null,
          rating,
          comment: trimmedComment,
          website: honeypot,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        review?: ReviewItem;
      } | null;

      if (!response.ok || !payload?.ok || !payload.review) {
        setFormError(
          payload?.error || 'Не вдалося зберегти відгук. Спробуйте ще раз.'
        );
        return;
      }

      const nextReviews = [payload.review, ...reviews];
      const nextTotal = totalCount + 1;
      const sum = nextReviews.reduce((acc, item) => acc + item.rating, 0);
      const nextAverage =
        nextReviews.length > 0
          ? Math.round((sum / nextReviews.length) * 10) / 10
          : payload.review.rating;

      setReviews(nextReviews);
      setTotalCount(nextTotal);
      setAverageRating(nextAverage);
      setConfigured(true);
      setMode('supabase');
      setJustSubmittedName(payload.review.authorName);

      setAuthorName('');
      setProductTitle('');
      setRating(5);
      setComment('');
      setHoneypot('');
      setModalOpen(false);
    } catch {
      setFormError('Мережева помилка. Перевірте з’єднання або напишіть у Telegram.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayedStarValue = hoverRating ?? rating;
  const telegramFeedbackPreview = useMemo(() => {
    const parts = [
      'Доброго дня! Хочу поділитися відгуком про OLENIA:',
      authorName.trim() ? `Ім’я: ${authorName.trim()}` : null,
      productTitle.trim() ? `Виріб: ${productTitle.trim()}` : null,
      `Оцінка: ${rating}/5`,
      comment.trim() ? `Враження: ${comment.trim()}` : null,
    ].filter(Boolean);
    return parts.join('\n');
  }, [authorName, productTitle, rating, comment]);

  return (
    <section
      id="reviews"
      className="relative py-16 sm:py-24 border-t border-[#A67B51]/35 bg-[#F6F1EA] scroll-mt-20 overflow-hidden"
      aria-labelledby="reviews-heading"
    >
      {/* Делікатний фоновий акцент */}
      <div
        className="pointer-events-none absolute -right-16 bottom-6 opacity-[0.045] text-[#424D35]"
        aria-hidden="true"
      >
        <OleniaFlower className="w-[340px] h-[340px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 space-y-10">
        {/* Верхня шапка секції з рейтингом та кнопкою */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#A67B51]/35">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-3">
              <OleniaFlower className="w-5 h-5 text-[#A67B51]" />
              <span className="text-[11px] uppercase tracking-[0.24em] text-[#424D35] font-medium">
                Довіра та живі емоції
              </span>
            </div>
            <h2
              id="reviews-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2A2623] leading-tight"
            >
              Відгуки про Olenia
            </h2>
            <p className="text-sm sm:text-base text-[#5A514A]">
              Слова клієнток і клієнтів, які вже носять вироби ручної роботи від{' '}
              {brandConfig.authorName}.
            </p>
          </div>

          {/* Зведена картка середнього рейтингу + кнопка «Залишити відгук» */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-4 rounded-2xl border border-[#A67B51]/50 bg-[#FCFBF8] px-5 py-3.5 shadow-xs">
              <div className="text-center pr-4 border-r border-[#A67B51]/25">
                <p className="font-serif text-3xl sm:text-4xl text-[#2A2623] leading-none">
                  {totalCount > 0 ? averageRating.toFixed(1) : '5.0'}
                </p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#6D5034] mt-1">
                  із 5.0
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StarRow rating={totalCount > 0 ? averageRating : 5} />
                  <meter
                    id={meterId}
                    className="sr-only"
                    min={0}
                    max={5}
                    value={totalCount > 0 ? averageRating : 5}
                    aria-label={
                      totalCount > 0
                        ? `Середня оцінка ${averageRating} з 5 на основі ${formatReviewsCountLabel(totalCount)}`
                        : 'Рейтинг 5 з 5'
                    }
                  >
                    {averageRating} з 5
                  </meter>
                </div>
                <p className="text-xs text-[#5A514A]">
                  {loading
                    ? 'Оновлюємо відгуки…'
                    : totalCount > 0
                      ? `${formatReviewsCountLabel(totalCount)} покупців`
                      : configured
                        ? 'Очікуємо перші відгуки'
                        : 'Режим очікування бази відгуків'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-full bg-[#424D35] text-[#F6F1EA] border border-[#424D35] text-xs sm:text-sm uppercase tracking-[0.14em] font-medium shadow-[0_10px_24px_-12px_rgba(47,55,39,0.5)] hover:bg-[#2F3727] transition-colors cursor-pointer min-h-[52px]"
            >
              <MessageSquarePlus className="w-4 h-4 text-[#D9B894]" strokeWidth={1.7} />
              <span>Залишити відгук</span>
            </button>
          </div>
        </div>

        {/* Підтвердження щойно доданого відгуку */}
        {justSubmittedName && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#424D35]/40 bg-[#424D35]/10 px-5 py-3.5 text-sm text-[#2A2623]"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#424D35] shrink-0" />
              <span>
                Дякуємо, <strong>{justSubmittedName}</strong>! Ваш відгук вже
                опубліковано в каталозі OLENIA.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setJustSubmittedName(null)}
              className="text-xs underline underline-offset-4 text-[#424D35] cursor-pointer"
            >
              Сховати
            </button>
          </div>
        )}

        {/* Сітка / свайп-галерея відгуків або акуратний стан */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-52 rounded-2xl border border-[#A67B51]/30 bg-[#FCFBF8]/80 p-6 animate-pulse space-y-4"
              >
                <div className="h-4 w-28 rounded bg-[#EDE5D9]" />
                <div className="h-3.5 w-full rounded bg-[#EDE5D9]" />
                <div className="h-3.5 w-4/5 rounded bg-[#EDE5D9]" />
                <div className="h-4 w-32 rounded bg-[#EDE5D9] mt-auto" />
              </div>
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 sm:overflow-visible no-scrollbar">
            {reviews.map((review, index) => (
              <motion.article
                key={review.id}
                initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
                whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.25) }}
                className="w-[84vw] max-w-[360px] sm:w-auto sm:max-w-none shrink-0 snap-center flex flex-col justify-between gap-4 rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-6 shadow-[0_12px_32px_-22px_rgba(42,38,35,0.28)]"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <StarRow rating={review.rating} />
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#6D5034] font-medium">
                      {review.rating}.0 / 5
                    </span>
                  </div>

                  {review.productTitle && (
                    <div>
                      <span className="inline-flex items-center rounded-full border border-[#424D35]/30 bg-[#424D35]/8 px-3 py-1 text-[11px] text-[#424D35] font-medium line-clamp-1">
                        {review.productTitle}
                      </span>
                    </div>
                  )}

                  <p className="text-sm sm:text-[15px] text-[#2A2623]/92 leading-relaxed">
                    «{review.comment}»
                  </p>
                </div>

                <div className="pt-3.5 border-t border-[#A67B51]/25 flex items-baseline justify-between gap-3">
                  <span className="font-serif text-lg text-[#2A2623] font-medium">
                    {review.authorName}
                  </span>
                  <time
                    dateTime={review.createdAt}
                    className="text-[11px] text-[#5A514A] shrink-0"
                  >
                    {formatReviewDate(review.createdAt)}
                  </time>
                </div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] px-6 py-11 sm:px-12 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F6F1EA] border border-[#A67B51]/55 mx-auto">
              <Sparkles className="w-5 h-5 text-[#424D35]" strokeWidth={1.6} />
            </div>

            {mode === 'fallback' && !configured ? (
              <>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#2A2623]">
                  Розділ відгуків готовий до підключення бази
                </h3>
                <p className="text-sm text-[#5A514A] max-w-xl mx-auto leading-relaxed">
                  Поки змінні Supabase не активовані на сервері, ваші враження можна
                  одразу надіслати майстрині {brandConfig.authorName} у Telegram.
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={buildTelegramDirectUrl(telegramFeedbackPreview)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#424D35] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#2F3727] transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>Написати відгук у Telegram</span>
                  </a>
                </div>
              </>
            ) : (
              <>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#2A2623]">
                  Поділіться першим відгуком про OLENIA
                </h3>
                <p className="text-sm text-[#5A514A] max-w-xl mx-auto leading-relaxed">
                  {fetchError
                    ? fetchError
                    : `Якщо ви вже отримали авторську річ від ${brandConfig.authorName}, розкажіть про свої враження — ваш відгук надихне інших гостей бутика.`}
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleOpenModal}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#424D35] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#2F3727] transition-colors cursor-pointer"
                  >
                    <MessageSquarePlus className="w-4 h-4" />
                    <span>Залишити перший відгук</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Модальна форма додавання відгуку */}
      <dialog
        ref={dialogRef}
        aria-labelledby={formHeadingId}
        onCancel={(e) => {
          e.preventDefault();
          handleCloseModal();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) handleCloseModal();
        }}
        className="m-auto p-0 max-w-none bg-transparent backdrop:bg-[#2A2623]/55 backdrop:backdrop-blur-xs w-[min(94vw,540px)]"
      >
        <div className="relative rounded-2xl border border-[#A67B51]/55 bg-[#FCFBF8] text-[#2A2623] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#F6F1EA] border-b border-[#A67B51]/30">
            <div className="flex items-center gap-2.5">
              <OleniaFlower className="w-5 h-5 text-[#424D35]" />
              <h3 id={formHeadingId} className="font-serif text-2xl text-[#2A2623]">
                Залишити відгук
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Закрити форму відгуку"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] text-[#2A2623] hover:bg-[#2A2623] hover:text-[#FCFBF8] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4"
            noValidate
          >
            {/* Приховане honeypot-поле проти ботів */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="review-website-field">Ваш сайт</label>
              <input
                id="review-website-field"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="review-author"
                className="block text-xs font-medium text-[#2A2623]"
              >
                Ваше ім’я <span aria-hidden="true">*</span>
              </label>
              <input
                id="review-author"
                name="authorName"
                type="text"
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                value={authorName}
                onChange={(e) => {
                  setAuthorName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Наприклад, Марія або Олександр"
                className="w-full min-h-[46px] rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/50 px-3.5 py-2.5 text-sm text-[#2A2623] placeholder:text-[#5A514A]/65"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="review-product"
                className="block text-xs font-medium text-[#2A2623]"
              >
                Який виріб ви замовляли (необов’язково)
              </label>
              <select
                id="review-product"
                name="productTitle"
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/50 px-3.5 py-2.5 text-sm text-[#2A2623]"
              >
                <option value="">Загальне враження про бренд OLENIA</option>
                {productTitles.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="space-y-2">
              <legend className="block text-xs font-medium text-[#2A2623]">
                Оцінка <span aria-hidden="true">*</span>
              </legend>
              <div
                className="flex items-center gap-1.5"
                onMouseLeave={() => setHoverRating(null)}
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const active = starValue <= displayedStarValue;
                  const checked = rating === starValue;
                  return (
                    <label
                      key={starValue}
                      onMouseEnter={() => setHoverRating(starValue)}
                      className="relative inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#A67B51]/35 bg-[#F6F1EA]/65 hover:border-[#A67B51] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#424D35] cursor-pointer transition-colors"
                    >
                      <input
                        type="radio"
                        name="rating"
                        value={starValue}
                        checked={checked}
                        onChange={() => setRating(starValue)}
                        aria-label={`Оцінка ${starValue} з 5`}
                        className="sr-only"
                      />
                      <Star
                        className={`w-5 h-5 transition-colors ${
                          active
                            ? 'fill-[#A67B51] text-[#A67B51]'
                            : 'fill-transparent text-[#A67B51]/45'
                        }`}
                        strokeWidth={1.6}
                      />
                    </label>
                  );
                })}
                <span className="ml-2 text-xs text-[#6D5034] font-medium">
                  {rating} / 5
                </span>
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <label
                htmlFor="review-comment"
                className="block text-xs font-medium text-[#2A2623]"
              >
                Ваш відгук <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="review-comment"
                name="comment"
                required
                minLength={5}
                maxLength={1200}
                rows={4}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Поділіться враженнями про якість плетіння, комфорт, посадку чи спілкування з майстринею..."
                className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/50 px-3.5 py-2.5 text-sm text-[#2A2623] placeholder:text-[#5A514A]/65"
              />
            </div>

            {formError && (
              <div
                role="alert"
                aria-live="assertive"
                className="rounded-xl bg-[#9e4747]/10 border border-[#9e4747]/40 px-3.5 py-3 text-xs text-[#7d2e2e] space-y-2"
              >
                <p>{formError}</p>
                {!configured && (
                  <a
                    href={buildTelegramDirectUrl(telegramFeedbackPreview)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium underline underline-offset-4 text-[#424D35]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Надіслати відгук у Telegram майстрині</span>
                  </a>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-full bg-[#424D35] text-[#F6F1EA] text-xs sm:text-sm uppercase tracking-[0.16em] font-medium hover:bg-[#2F3727] disabled:opacity-70 transition-colors cursor-pointer min-h-[52px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Публікуємо відгук…</span>
                </>
              ) : (
                <span>Опублікувати відгук</span>
              )}
            </button>
          </form>
        </div>
      </dialog>
    </section>
  );
}
