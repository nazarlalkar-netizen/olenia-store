'use client';

import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LayoutGrid, Play, Rows3, Send, Sparkles, SlidersHorizontal, X } from 'lucide-react';
import {
  brandConfig,
  buildTelegramSubcategoryInquiryUrl,
} from '@/config/brand';
import {
  CATALOG_CATEGORIES,
  type Product,
  type ProductAudience,
  type ProductCategoryId,
  type ProductStatus,
} from '@/data/products';
import { OleniaFlower } from './OleniaFlower';

export interface CatalogFilterState {
  category: 'all' | ProductCategoryId;
  subcategory: string; // 'all' або конкретна назва підкатегорії
  audience: 'all' | ProductAudience;
  availability: 'all' | ProductStatus;
}

interface CatalogSectionProps {
  products: Product[];
  filter: CatalogFilterState;
  onFilterChange: (next: CatalogFilterState) => void;
  onSelectProduct: (product: Product) => void;
  onScrollToCustomOrder: () => void;
}

const AUDIENCE_LABELS: Record<'all' | ProductAudience, string> = {
  all: 'Усі',
  women: 'Жіночі',
  men: 'Чоловічі',
  unisex: 'Унісекс',
};

export function CatalogSection({
  products,
  filter,
  onFilterChange,
  onSelectProduct,
  onScrollToCustomOrder,
}: CatalogSectionProps) {
  const [mobileColumns, setMobileColumns] = useState<1 | 2>(2);
  const prefersReducedMotion = useReducedMotion();

  const activeCategoryDef = useMemo(
    () => CATALOG_CATEGORIES.find((cat) => cat.id === filter.category) ?? null,
    [filter.category]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      if (filter.category !== 'all' && item.category !== filter.category) {
        return false;
      }
      if (filter.subcategory !== 'all' && item.subcategory !== filter.subcategory) {
        return false;
      }
      if (filter.availability !== 'all' && item.status !== filter.availability) {
        return false;
      }
      if (filter.audience !== 'all') {
        if (filter.category === 'accessories') {
          // У вкладці аксесуарів перемикач Жіночі / Чоловічі / Унісекс працює точно за полем audience
          if (item.audience !== filter.audience) return false;
        } else {
          // Для глобальних добірок «Для неї» / «Для нього» включаємо й унісекс-позиції
          if (filter.audience === 'women') {
            if (item.audience !== 'women' && item.audience !== 'unisex') return false;
          } else if (filter.audience === 'men') {
            if (item.audience !== 'men' && item.audience !== 'unisex') return false;
          } else if (filter.audience === 'unisex') {
            if (item.audience !== 'unisex') return false;
          }
        }
      }
      return true;
    });
  }, [products, filter]);

  const setCategory = (category: 'all' | ProductCategoryId) => {
    onFilterChange({
      ...filter,
      category,
      subcategory: 'all',
      // Якщо користувач переходить з глобального фільтру «Для неї» в аксесуари, зберігаємо audience
      audience: category === 'all' ? filter.audience : filter.audience,
    });
  };

  const resetAllFilters = () => {
    onFilterChange({
      category: 'all',
      subcategory: 'all',
      audience: 'all',
      availability: 'all',
    });
  };

  const hasActiveFilter =
    filter.category !== 'all' ||
    filter.subcategory !== 'all' ||
    filter.audience !== 'all' ||
    filter.availability !== 'all';

  const currentCategoryLabel =
    activeCategoryDef?.label ??
    (filter.audience === 'men'
      ? 'Добірка для нього'
      : filter.audience === 'women'
        ? 'Добірка для неї'
        : 'Каталог OLENIA');

  const currentSubcategoryLabel =
    filter.subcategory !== 'all' ? filter.subcategory : undefined;

  return (
    <section
      id="catalog"
      className="py-14 sm:py-20 lg:py-24 scroll-mt-20"
      aria-labelledby="catalog-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Заголовок секції каталогу */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-[#A67B51]/35">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#424D35] font-medium">
              Авторська вітрина
            </p>
            <h2
              id="catalog-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#2A2623] tracking-tight"
            >
              Каталог виробів ручної роботи
            </h2>
            <p className="text-sm sm:text-base text-[#5A514A]">
              Обирайте готові вироби з позначкою «В наявності» або замовляйте улюблену
              модель у бажаному відтінку та за вашими мірками.
            </p>
          </div>

          {/* Лічильник і мобільний перемикач сітки 1 / 2 колонки */}
          <div className="flex items-center justify-between md:justify-end gap-4">
            <span className="text-xs tracking-[0.14em] uppercase text-[#5A514A]">
              Позицій: <strong className="text-[#424D35] font-semibold">{filteredProducts.length}</strong>
            </span>

            <div
              className="sm:hidden inline-flex items-center rounded-full border border-[#A67B51]/50 bg-[#FCFBF8] p-0.5"
              role="group"
              aria-label="Кількість колонок у каталозі"
            >
              <button
                type="button"
                onClick={() => setMobileColumns(2)}
                className={`p-2 rounded-full transition-colors ${
                  mobileColumns === 2
                    ? 'bg-[#424D35] text-[#FCFBF8]'
                    : 'text-[#5A514A]'
                }`}
                aria-label="2 колонки"
                aria-pressed={mobileColumns === 2}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMobileColumns(1)}
                className={`p-2 rounded-full transition-colors ${
                  mobileColumns === 1
                    ? 'bg-[#424D35] text-[#FCFBF8]'
                    : 'text-[#5A514A]'
                }`}
                aria-label="1 колонка"
                aria-pressed={mobileColumns === 1}
              >
                <Rows3 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Рівень 1: Основні категорії (горизонтальний свайп на телефоні) */}
        <div className="pt-6 space-y-4">
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
            role="tablist"
            aria-label="Основні категорії"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter.category === 'all'}
              onClick={() => setCategory('all')}
              className={`shrink-0 px-5 py-2.5 rounded-full text-xs sm:text-sm tracking-[0.04em] transition-all cursor-pointer border min-h-[42px] ${
                filter.category === 'all'
                  ? 'bg-[#424D35] text-[#F6F1EA] border-[#424D35] shadow-sm font-medium'
                  : 'bg-[#FCFBF8] text-[#2A2623] border-[#A67B51]/45 hover:border-[#424D35]'
              }`}
            >
              Усі вироби
            </button>

            {CATALOG_CATEGORIES.map((cat) => {
              const active = filter.category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`shrink-0 px-5 py-2.5 rounded-full text-xs sm:text-sm tracking-[0.04em] transition-all cursor-pointer border min-h-[42px] ${
                    active
                      ? 'bg-[#424D35] text-[#F6F1EA] border-[#424D35] shadow-sm font-medium'
                      : 'bg-[#FCFBF8] text-[#2A2623] border-[#A67B51]/45 hover:border-[#424D35]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onScrollToCustomOrder}
              className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm tracking-[0.04em] border border-[#A67B51] bg-[#A67B51]/14 text-[#6D5034] font-medium hover:bg-[#A67B51] hover:text-[#FCFBF8] transition-colors cursor-pointer min-h-[42px]"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Індивідуальне замовлення</span>
            </button>
          </div>

          {/* Рівень 2: Аудиторія (для Аксесуарів — Жіночі/Чоловічі/Унісекс; або швидка фільтрація Для неї / Для нього) + Наявність */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {/* Перемикач аудиторії */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
              <span className="shrink-0 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#5A514A] mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#A67B51]" />
                {filter.category === 'accessories' ? 'Стиль:' : 'Для кого:'}
              </span>

              {filter.category === 'accessories' ? (
                (['all', 'women', 'men', 'unisex'] as const).map((aud) => (
                  <button
                    key={aud}
                    type="button"
                    onClick={() => onFilterChange({ ...filter, audience: aud })}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer border min-h-[36px] ${
                      filter.audience === aud
                        ? 'bg-[#424D35] text-[#FCFBF8] border-[#424D35] font-medium'
                        : 'bg-[#FCFBF8]/90 text-[#2A2623] border-[#A67B51]/40 hover:border-[#424D35]/70'
                    }`}
                  >
                    {AUDIENCE_LABELS[aud]}
                  </button>
                ))
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, audience: 'all' })}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer border min-h-[36px] ${
                      filter.audience === 'all'
                        ? 'bg-[#424D35] text-[#FCFBF8] border-[#424D35] font-medium'
                        : 'bg-[#FCFBF8]/90 text-[#2A2623] border-[#A67B51]/40 hover:border-[#424D35]/70'
                    }`}
                  >
                    Усі
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, audience: 'women' })}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer border min-h-[36px] ${
                      filter.audience === 'women'
                        ? 'bg-[#424D35] text-[#FCFBF8] border-[#424D35] font-medium'
                        : 'bg-[#FCFBF8]/90 text-[#2A2623] border-[#A67B51]/40 hover:border-[#424D35]/70'
                    }`}
                  >
                    Для неї
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, audience: 'men' })}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer border min-h-[36px] ${
                      filter.audience === 'men'
                        ? 'bg-[#424D35] text-[#FCFBF8] border-[#424D35] font-medium'
                        : 'bg-[#FCFBF8]/90 text-[#2A2623] border-[#A67B51]/40 hover:border-[#424D35]/70'
                    }`}
                  >
                    Для нього
                  </button>
                </>
              )}
            </div>

            {/* Фільтр наявності: Усі | В наявності | Під замовлення */}
            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0"
              role="group"
              aria-label="Фільтр за наявністю"
            >
              {(
                [
                  { id: 'all', label: 'Усі' },
                  { id: 'in_stock', label: 'В наявності' },
                  { id: 'made_to_order', label: 'Під замовлення' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onFilterChange({ ...filter, availability: opt.id })}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer border min-h-[36px] ${
                    filter.availability === opt.id
                      ? opt.id === 'made_to_order'
                        ? 'bg-[#7A5734] text-[#FCFBF8] border-[#7A5734] font-medium'
                        : 'bg-[#424D35] text-[#FCFBF8] border-[#424D35] font-medium'
                      : 'bg-[#FCFBF8]/80 text-[#5A514A] border-[#A67B51]/35 hover:text-[#2A2623] hover:border-[#A67B51]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[#5A514A] hover:text-[#2A2623] underline underline-offset-4 cursor-pointer min-h-[36px]"
                >
                  <X className="w-3 h-3" />
                  <span>Скинути</span>
                </button>
              )}
            </div>
          </div>

          {/* Рівень 3: Підкатегорії активного розділу (чіпси з горизонтальним свайпом на телефоні) */}
          {activeCategoryDef && (
            <div className="pt-2 border-t border-[#A67B51]/25">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1">
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filter, subcategory: 'all' })}
                  className={`shrink-0 px-4 py-2 rounded-full text-xs transition-colors cursor-pointer border min-h-[38px] ${
                    filter.subcategory === 'all'
                      ? 'bg-[#2F3727] text-[#F6F1EA] border-[#2F3727] font-medium'
                      : 'bg-transparent text-[#5A514A] border-[#A67B51]/45 hover:text-[#2A2623] hover:bg-[#FCFBF8]'
                  }`}
                >
                  Усі в розділі
                </button>
                {activeCategoryDef.subcategories.map((sub) => {
                  const isActive = filter.subcategory === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => onFilterChange({ ...filter, subcategory: sub })}
                      className={`shrink-0 px-4 py-2 rounded-full text-xs transition-colors cursor-pointer border min-h-[38px] ${
                        isActive
                          ? 'bg-[#2F3727] text-[#F6F1EA] border-[#2F3727] font-medium'
                          : 'bg-[#FCFBF8]/80 text-[#2A2623]/90 border-[#A67B51]/40 hover:border-[#A67B51]'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Сітка товарів або витончена картка-запрошення для порожніх підкатегорій */}
        <div className="mt-8 sm:mt-10">
          {filteredProducts.length > 0 ? (
            <>
              <div
                className={`grid gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4 ${
                  mobileColumns === 1 ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                {filteredProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    reducedMotion={Boolean(prefersReducedMotion)}
                    onSelect={() => onSelectProduct(product)}
                  />
                ))}
              </div>

              {/* Якщо чоловіча аудиторія переглядає добірку «Для нього» — делікатне нагадування про чоловічий кардиган Alize Puffy Fine під замовлення */}
              {filter.audience === 'men' && filter.category !== 'accessories' && (
                <div className="mt-10 rounded-2xl border border-[#A67B51]/50 bg-[#FCFBF8] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xs">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#424D35] font-semibold">
                      Чоловічий в’язаний одяг під замовлення
                    </p>
                    <h3 className="font-serif text-2xl text-[#2A2623]">
                      Чоловічі кардигани та светри Alize Puffy Fine за вашими мірками
                    </h3>
                    <p className="text-sm text-[#5A514A]">
                      Окрім плетених браслетів та унісекс-тримачів, Natali в’яже об’ємні
                      чоловічі кардигани у графіті, темно-синьому, оливі чи хакі.
                    </p>
                  </div>
                  <a
                    href={buildTelegramSubcategoryInquiryUrl(
                      'Для нього',
                      'Чоловічий кардиган Alize Puffy Fine'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#424D35] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#2F3727] transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>Обговорити в Telegram</span>
                  </a>
                </div>
              )}
            </>
          ) : (
            /* Стильна картка-запрошення для порожніх підкатегорій */
            <motion.div
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 12 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="relative overflow-hidden rounded-2xl border border-[#A67B51]/50 bg-[#FCFBF8] px-6 py-12 sm:px-12 sm:py-16 text-center shadow-xs"
            >
              <div
                className="pointer-events-none absolute -right-10 -bottom-10 opacity-[0.08] text-[#A67B51]"
                aria-hidden="true"
              >
                <OleniaFlower className="w-60 h-60" />
              </div>

              <div className="relative mx-auto max-w-xl space-y-5">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F6F1EA] border border-[#A67B51]/60 mx-auto">
                  <OleniaFlower className="w-7 h-7 text-[#424D35]" />
                </div>

                {currentSubcategoryLabel && (
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#6D5034] font-medium">
                    {currentCategoryLabel} • {currentSubcategoryLabel}
                  </p>
                )}

                <h3 className="font-serif text-2xl sm:text-3xl text-[#2A2623] leading-snug">
                  Цей напрям створюється індивідуально за вашими побажаннями — оберіть
                  колір, розмір і фактуру
                </h3>

                <p className="text-sm text-[#5A514A] leading-relaxed">
                  Майстриня {brandConfig.authorName} підбере ідеальний шнур, нитку або
                  плюшеву пряжу Alize Puffy Fine та сплете виріб спеціально для вас.
                </p>

                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={buildTelegramSubcategoryInquiryUrl(
                      currentCategoryLabel,
                      currentSubcategoryLabel
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#424D35] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#2F3727] transition-colors min-h-[48px]"
                  >
                    <Send className="w-4 h-4" strokeWidth={1.6} />
                    <span>Написати майстрині у Telegram</span>
                  </a>

                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-5 py-3.5 rounded-full border border-[#A67B51]/65 text-xs sm:text-sm text-[#2A2623] hover:bg-[#F6F1EA] transition-colors cursor-pointer min-h-[48px]"
                  >
                    Показати весь каталог
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

interface ProductCardProps {
  product: Product;
  index: number;
  reducedMotion: boolean;
  onSelect: () => void;
}

function ProductCard({ product, index, reducedMotion, onSelect }: ProductCardProps) {
  const primaryImage = product.images[0];
  const secondaryImage = product.images[1] ?? product.images[0];
  const hasSecondary = Boolean(product.images[1] && product.images[1] !== product.images[0]);

  return (
    <motion.article
      initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
      whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.04, 0.24) }}
      className="group flex flex-col min-w-0"
    >
      <button
        type="button"
        onClick={onSelect}
        className="text-left flex flex-col h-full cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[#424D35]"
        aria-label={`Детальніше про ${product.name}`}
      >
        {/* Фотоконтейнер із єдиною пропорцією aspect-[4/5] */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#FCFBF8] border border-[#A67B51]/35 group-hover:border-[#A67B51] group-hover:shadow-[0_14px_34px_-18px_rgba(42,38,35,0.28)] transition-all duration-300">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              width={800}
              height={1000}
              loading="lazy"
              className={`h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.04] ${
                hasSecondary ? 'group-hover:opacity-0' : ''
              }`}
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-[#F6F1EA] text-[#6D5034] p-4">
              <OleniaFlower className="w-12 h-11 text-[#A67B51]" />
              <span className="font-serif italic text-xs text-center">
                Фото готується
              </span>
            </div>
          )}

          {/* Друге фото на hover (десктоп кроссфейд: лукбук -> деталь/другий ракурс) */}
          {hasSecondary && secondaryImage && (
            <img
              src={secondaryImage}
              alt=""
              aria-hidden="true"
              width={800}
              height={1000}
              loading="lazy"
              className="hidden sm:block absolute inset-0 h-full w-full object-cover opacity-0 scale-[1.02] group-hover:opacity-100 group-hover:scale-[1.05] transition-all duration-700 ease-out"
            />
          )}

          {/* Бейдж статусу у кутку */}
          <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10">
            {product.status === 'in_stock' ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#424D35] text-[#F6F1EA] border border-[#A67B51]/45 text-[10px] sm:text-[11px] tracking-[0.08em] uppercase font-medium shadow-xs">
                В наявності
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#7A5734] text-[#FCFBF8] border border-[#A67B51] text-[10px] sm:text-[11px] tracking-[0.08em] uppercase font-medium shadow-xs">
                Під замовлення
              </span>
            )}
          </div>

          {/* Мінімалістичний бейдж «Відео» якщо додано відео виробу */}
          {product.video && (
            <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2A2623]/80 backdrop-blur-xs text-[#FCFBF8] border border-[#FCFBF8]/25 text-[10px] sm:text-[11px] tracking-[0.06em] uppercase font-medium shadow-xs">
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Відео</span>
              </span>
            </div>
          )}

          {/* Ненав'язлива підказка на десктопному hover */}
          <div className="hidden sm:flex absolute inset-x-3 bottom-3 justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 pointer-events-none">
            <span className="px-4 py-1.5 rounded-full bg-[#FCFBF8]/95 backdrop-blur-sm border border-[#A67B51] text-[11px] uppercase tracking-[0.16em] text-[#2A2623] font-medium shadow-xs">
              Переглянути виріб
            </span>
          </div>
        </div>

        {/* Текстовий блок картки */}
        <div className="pt-3.5 px-0.5 flex flex-col flex-1 justify-between gap-2">
          <div className="space-y-1">
            <h3 className="font-serif text-lg sm:text-xl text-[#2A2623] leading-snug group-hover:text-[#424D35] transition-colors line-clamp-2">
              {product.name}
            </h3>
            <p className="text-xs text-[#5A514A] line-clamp-1">
              {product.specs.technique}
            </p>
          </div>

          <div className="pt-1 flex items-baseline justify-between gap-2 border-t border-[#A67B51]/25">
            {product.price !== null ? (
              <span className="text-sm sm:text-base font-medium text-[#2A2623]">
                {product.price.toLocaleString('uk-UA')} {brandConfig.currency.symbol}
              </span>
            ) : (
              <span className="font-serif italic text-sm sm:text-[15px] text-[#6D5034] font-medium">
                {brandConfig.currency.priceOnRequestText}
              </span>
            )}
            <span className="text-[11px] text-[#5A514A] hidden sm:inline">
              {product.specs.color.split(',')[0]}
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  );
}
