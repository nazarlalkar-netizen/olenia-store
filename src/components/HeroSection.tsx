'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import { brandConfig } from '@/config/brand';
import { OleniaFlower } from './OleniaFlower';
import type { CatalogNavigationTarget } from './Header';

interface HeroSectionProps {
  onNavigateCatalog: (target: CatalogNavigationTarget) => void;
  onNavigateSection: (sectionId: string) => void;
}

const BRAND_SWATCHES = [
  { name: 'Ніжність', color: '#C7AFB1' },
  { name: 'Природність', color: '#F6F1EA' },
  { name: 'Гармонія', color: '#424D35' },
  { name: 'Світло', color: '#A67B51' },
  { name: 'Сила', color: '#2A2623' },
];

export function HeroSection({
  onNavigateCatalog,
  onNavigateSection,
}: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const fadeUp = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section className="relative overflow-hidden border-b border-[#A67B51]/35">
      {/* Делікатний водяний знак квітки Olenia на фоні */}
      <div
        className="pointer-events-none absolute -right-24 -top-16 opacity-[0.06] text-[#424D35]"
        aria-hidden="true"
      >
        <OleniaFlower className="w-[460px] h-[460px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pt-6 pb-12 sm:pt-11 sm:pb-20 lg:pt-14 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-12 items-center">
          {/* Ліва журнальна колонка */}
          <div className="lg:col-span-6 xl:col-span-6 space-y-6 sm:space-y-7 min-w-0">
            <motion.div {...fadeUp(0.05)} className="flex flex-wrap items-center gap-3">
              <span className="h-px w-8 bg-[#A67B51]" aria-hidden="true" />
              <span className="inline-flex items-center gap-2 rounded-full border border-[#A67B51]/50 bg-[#FCFBF8] px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-[#424D35] font-medium">
                Український авторський slow-fashion • {brandConfig.authorName}
              </span>
            </motion.div>

            {/* Повноцінний бренд-логотип із виразною квіткою зверху над OLENIA */}
            <motion.div
              {...fadeUp(0.12)}
              className="inline-flex flex-col items-center text-center"
            >
              <OleniaFlower className="w-[78px] h-[73px] sm:w-[92px] sm:h-[86px] xl:w-[104px] xl:h-[97px] text-[#2A2623] -mb-1" />
              <h1 className="font-serif text-[2.95rem] sm:text-6xl xl:text-[4.6rem] font-normal tracking-[0.18em] pl-[0.18em] text-[#2A2623] leading-[0.98]">
                {brandConfig.name}
              </h1>
              <div className="mt-2 flex items-center justify-center gap-3 text-[#6D5034]">
                <span className="h-px w-6 sm:w-9 bg-[#A67B51]/75" aria-hidden="true" />
                <p className="font-serif italic text-xl sm:text-2xl xl:text-[1.75rem] tracking-[0.05em] leading-none">
                  {brandConfig.tagline}
                </p>
                <span className="h-px w-6 sm:w-9 bg-[#A67B51]/75" aria-hidden="true" />
              </div>
            </motion.div>

            <motion.div
              {...fadeUp(0.18)}
              className="border-l-2 border-[#A67B51] pl-5 py-0.5 space-y-2.5 max-w-xl"
            >
              <p className="font-serif italic text-xl sm:text-2xl text-[#2A2623] leading-snug">
                «{brandConfig.slogan}»
              </p>
              <p className="text-sm sm:text-base text-[#5A514A] leading-relaxed">
                Авторський одяг у техніці макраме, об’ємні плюшеві кардигани Alize
                Puffy Fine та фактурні аксесуари ручної роботи. Кожен виріб
                сплетений у єдиному екземплярі або створений саме за вашими
                мірками.
              </p>
            </motion.div>

            {/* Головні кнопки дій та швидкі переходи */}
            <motion.div {...fadeUp(0.24)} className="space-y-4 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateCatalog({ category: 'all', audience: 'all' })}
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#424D35] text-[#F6F1EA] border border-[#424D35] text-xs sm:text-sm uppercase tracking-[0.16em] font-medium shadow-[0_12px_28px_-12px_rgba(47,55,39,0.55)] hover:bg-[#2F3727] hover:border-[#2F3727] transition-colors duration-300 cursor-pointer min-h-[48px]"
                >
                  <span>Переглянути каталог</span>
                  <ArrowDownRight className="w-4 h-4 text-[#D9B894]" strokeWidth={1.7} />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateSection('custom-order')}
                  className="group inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-[#A67B51] bg-[#FCFBF8] text-[#2A2623] text-xs sm:text-sm tracking-[0.06em] font-medium hover:bg-[#2F3727] hover:text-[#F6F1EA] hover:border-[#2F3727] transition-colors cursor-pointer min-h-[48px]"
                >
                  <Sparkles className="w-4 h-4 text-[#A67B51] group-hover:text-[#D9B894] transition-colors" strokeWidth={1.6} />
                  <span>Індивідуальне замовлення</span>
                </button>
              </div>

              {/* Швидкі сегменти Для неї / Для нього */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#5A514A] mr-1">
                  Добірки:
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateCatalog({ category: 'all', audience: 'women' })}
                  className="px-4 py-2 rounded-full border border-[#A67B51]/70 bg-[#FCFBF8] text-xs sm:text-sm text-[#2A2623] hover:bg-[#C7AFB1]/25 hover:border-[#424D35] transition-colors cursor-pointer min-h-[40px]"
                >
                  Для неї
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateCatalog({ category: 'all', audience: 'men' })}
                  className="px-4 py-2 rounded-full border border-[#424D35]/70 bg-[#424D35]/8 text-xs sm:text-sm font-medium text-[#424D35] hover:bg-[#424D35] hover:text-[#FCFBF8] transition-colors cursor-pointer min-h-[40px]"
                >
                  Для нього
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateCatalog({
                      category: 'macrame',
                      subcategory: 'all',
                      audience: 'all',
                    })
                  }
                  className="px-4 py-2 rounded-full border border-[#A67B51]/55 bg-[#FCFBF8]/80 text-xs sm:text-sm text-[#5A514A] hover:text-[#2A2623] hover:border-[#A67B51] transition-colors cursor-pointer min-h-[40px]"
                >
                  Одяг Macramé
                </button>
              </div>
            </motion.div>

            {/* Фірмова колофонна палітра з брендборду */}
            <motion.div
              {...fadeUp(0.32)}
              className="pt-4 border-t border-[#A67B51]/30 flex flex-wrap items-center gap-x-4 gap-y-2.5"
            >
              {BRAND_SWATCHES.map((swatch) => (
                <div
                  key={swatch.name}
                  className="inline-flex items-center gap-2 rounded-full border border-[#A67B51]/30 bg-[#FCFBF8]/85 px-2.5 py-1"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#2A2623]/25 shrink-0"
                    style={{ backgroundColor: swatch.color }}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#2A2623]/85 font-medium">
                    {swatch.name}
                  </span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Права асиметрична лукбук-композиція */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.985 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 xl:col-span-6 relative flex justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-[490px]">
              {/* Декоративна зміщена рамка 1px */}
              <div
                className="pointer-events-none absolute -inset-3 sm:-inset-4 translate-x-2 translate-y-2 sm:translate-x-3 sm:translate-y-3 border border-[#A67B51]/60 rounded-t-[180px] rounded-b-2xl"
                aria-hidden="true"
              />

              {/* Головний портрет лукбуку (LCP з fetchpriority="high") */}
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-[175px] rounded-b-xl bg-[#EDE5D9] border border-[#A67B51]/55 shadow-[0_24px_60px_-24px_rgba(42,38,35,0.34)]">
                <img
                  src="/images/editorial/hero-lookbook.jpg"
                  alt="Чорно-смарагдова сукня-туніка OLENIA із золотими нитками та бахромою ручної роботи"
                  width={900}
                  height={1125}
                  fetchPriority="high"
                  className="h-full w-full object-cover object-center"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2A2623]/55 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-[#FCFBF8]">
                  <span className="font-serif italic text-sm tracking-wide">
                    Одяг • Аксесуари • Макраме
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#424D35]/90 border border-[#A67B51]/65 text-[10px] uppercase tracking-[0.18em] text-[#F6F1EA]">
                    Handmade
                  </span>
                </div>
              </div>

              {/* Другорядна картка фактури (десктоп і планшет) */}
              <div className="hidden sm:block absolute -left-8 lg:-left-12 bottom-10 w-36 md:w-44 aspect-[4/5] overflow-hidden rounded-xl border border-[#A67B51]/65 bg-[#FCFBF8] p-1.5 shadow-[0_18px_40px_-14px_rgba(42,38,35,0.36)]">
                <div className="relative h-full w-full overflow-hidden rounded-lg">
                  <img
                    src="/images/products/cardigan-jeans-1.jpg"
                    alt="Кардиган макраме Джинс із бавовняного шнура"
                    width={360}
                    height={450}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Тонка флористична печатка зверху зліва */}
              <div className="hidden sm:flex absolute -top-4 -left-4 w-20 h-20 rounded-full bg-[#FCFBF8] border border-[#A67B51] ring-4 ring-[#F6F1EA]/70 items-center justify-center shadow-md">
                <OleniaFlower className="w-12 h-12 text-[#2A2623]" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
