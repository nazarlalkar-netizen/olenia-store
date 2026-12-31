'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import { brandConfig } from '@/config/brand';
import type { CatalogNavigationTarget } from './Header';

interface HeroSectionProps {
  onNavigateCatalog: (target: CatalogNavigationTarget) => void;
  onNavigateSection: (sectionId: string) => void;
}

export function HeroSection({
  onNavigateCatalog,
  onNavigateSection,
}: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const fadeUp = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <section
      aria-label="Головна колекція OLENIA"
      className="relative w-full overflow-hidden border-b border-[#A67B51]/35 bg-[#EDE5D9]"
    >
      {/* Адаптивний фото-контейнер: 9:16 на смартфонах (< md) та 16:9 на планшетах/ПК (md+) */}
      <div className="relative w-full aspect-[9/16] max-h-[calc(100svh-76px)] md:aspect-auto md:h-[min(56.25vw,calc(100svh-90px))] md:min-h-[432px]">
        <picture className="block h-full w-full">
          <source
            media="(min-width: 768px)"
            srcSet="/images/hero-desktop.jpg"
            width={1024}
            height={576}
          />
          <img
            src="/images/hero-mobile.jpg"
            alt="Моделі в авторському одязі макраме та в’язаному кардигані OLENIA на тлі логотипу OLENIA created with soul"
            width={576}
            height={1024}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-[50%_20%] md:object-top"
          />
        </picture>

        {/* М’який світлий градієнт у самому низу фото — забезпечує контраст тексту та не зачіпає обличчя й логотип */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-64 sm:h-44 md:h-40 bg-gradient-to-t from-[#F6F1EA] via-[#F6F1EA]/92 via-62% to-transparent"
          aria-hidden="true"
        />

        {/* Компактний нижній блок зі слоганом та головними кнопками */}
        <motion.div
          {...fadeUp}
          className="absolute inset-x-0 bottom-0 z-10 mx-auto max-w-7xl px-4 pb-4 pt-10 sm:px-6 sm:pb-5 lg:px-10 lg:pb-6"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6">
            <div className="min-w-0 max-w-xl">
              <h1 className="font-serif text-[1.35rem] sm:text-2xl lg:text-[1.75rem] font-normal text-[#2A2623] leading-tight tracking-[-0.01em]">
                <span className="block italic">«{brandConfig.slogan}»</span>
                <span className="block font-sans text-[12.5px] sm:text-[13px] lg:text-sm font-normal text-[#2A2623]/88 mt-0.5 leading-snug">
                  Авторський одяг макраме, в’язані речі та аксесуари ручної роботи
                </span>
              </h1>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateCatalog({ category: 'all', audience: 'all' })}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-full bg-[#424D35] text-[#F6F1EA] border border-[#424D35] text-xs uppercase tracking-[0.13em] sm:tracking-[0.14em] font-medium shadow-[0_10px_24px_-10px_rgba(47,55,39,0.6)] hover:bg-[#2F3727] hover:border-[#2F3727] transition-colors duration-300 cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <span>Переглянути каталог</span>
                <ArrowDownRight className="w-4 h-4 text-[#D9B894] shrink-0" strokeWidth={1.7} />
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('custom-order')}
                className="group inline-flex w-full sm:w-auto items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-full border border-[#A67B51] bg-[#FCFBF8]/95 backdrop-blur-xs text-[#2A2623] text-xs tracking-[0.04em] sm:tracking-[0.05em] font-medium shadow-[0_8px_20px_-12px_rgba(42,38,35,0.35)] hover:bg-[#2F3727] hover:text-[#F6F1EA] hover:border-[#2F3727] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-[#A67B51] group-hover:text-[#D9B894] transition-colors shrink-0" strokeWidth={1.6} />
                <span>Індивідуальне замовлення</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

