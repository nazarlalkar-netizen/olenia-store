'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Send } from 'lucide-react';
import { brandConfig, buildTelegramDirectUrl } from '@/config/brand';
import { OleniaFlower } from './OleniaFlower';

export function CustomOrderSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="custom-order"
      className="relative overflow-hidden bg-[#2F3727] text-[#F6F1EA] py-16 sm:py-24 lg:py-28 border-t border-b border-[#A67B51]/45 scroll-mt-20"
      aria-labelledby="custom-order-heading"
    >
      {/* Декоративний водяний знак квітки в античному золоті */}
      <div
        className="pointer-events-none absolute -right-20 -top-16 opacity-[0.06] text-[#A67B51]"
        aria-hidden="true"
      >
        <OleniaFlower className="w-[420px] h-[420px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-[#A67B51]/50 bg-[#272E20]/55 backdrop-blur-xs p-6 sm:p-10 lg:p-14 shadow-[0_24px_64px_-24px_rgba(18,22,15,0.65)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Ліва текстова частина з 3 кроками */}
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#A67B51]" aria-hidden="true" />
                  <span className="text-[11px] uppercase tracking-[0.24em] text-[#D7B38C] font-medium">
                    Ательє OLENIA
                  </span>
                </div>
                <h2
                  id="custom-order-heading"
                  className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#F6F1EA] leading-tight"
                >
                  {brandConfig.customOrder.title}
                </h2>
                <p className="text-sm sm:text-base text-[#E5DDD0]/85 leading-relaxed max-w-2xl">
                  {brandConfig.customOrder.subtitle}
                </p>
              </div>

              {/* 3 лаконічні кроки */}
              <ol className="space-y-5">
                {brandConfig.customOrder.steps.map((item, idx) => (
                  <motion.li
                    key={item.step}
                    initial={prefersReducedMotion ? undefined : { opacity: 0, x: -12 }}
                    whileInView={prefersReducedMotion ? undefined : { opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: idx * 0.08 }}
                    className="flex items-start gap-4 sm:gap-5 pb-5 border-b border-[#A67B51]/35 last:border-b-0 last:pb-0"
                  >
                    <span className="font-serif italic text-2xl sm:text-3xl text-[#D7B38C] leading-none pt-0.5 shrink-0">
                      {item.step}
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-serif text-xl sm:text-2xl text-[#F6F1EA]">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#E5DDD0]/82 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </motion.li>
                ))}
              </ol>

              {/* Виразна кнопка переходу в Telegram */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
                <a
                  href={buildTelegramDirectUrl(
                    brandConfig.customOrder.defaultTelegramMessage
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-[#F6F1EA] text-[#2F3727] border border-[#A67B51] text-xs sm:text-sm uppercase tracking-[0.16em] font-semibold shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] hover:bg-[#A67B51] hover:text-[#FCFBF8] hover:border-[#D7B38C] transition-colors duration-300 min-h-[54px]"
                >
                  <Send className="w-4 h-4" strokeWidth={1.7} />
                  <span>Написати {brandConfig.authorName} у Telegram</span>
                </a>
                <span className="text-xs text-[#D7B38C]">
                  Живе спілкування з майстринею без складних форм замірів
                </span>
              </div>
            </div>

            {/* Права візуальна рамка з квіткою Olenia */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-sm">
                <div
                  className="pointer-events-none absolute -inset-3 border border-[#A67B51]/70 rounded-t-[160px] rounded-b-2xl"
                  aria-hidden="true"
                />
                <div className="relative aspect-[4/5] overflow-hidden rounded-t-[155px] rounded-b-xl bg-[#22281C] border border-[#A67B51]/45">
                  <img
                    src="/images/editorial/custom-flower.jpg"
                    alt="Сяюча квітка Olenia — символ неповторності кожного виробу"
                    width={800}
                    height={800}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E2419]/90 via-[#1E2419]/25 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6 text-center text-[#F6F1EA] space-y-2">
                    <OleniaFlower className="w-12 h-11 text-[#E5C6A2] mx-auto" />
                    <p className="font-serif italic text-lg sm:text-xl leading-snug">
                      «Кожен вузлик — це дотик душі до вашої історії»
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
