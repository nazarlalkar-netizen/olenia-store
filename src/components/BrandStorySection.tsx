'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flower2, HandHeart, Infinity as InfinityIcon, Sprout } from 'lucide-react';
import { brandConfig } from '@/config/brand';
import { OleniaFlower } from './OleniaFlower';

const VALUE_ICONS = {
  nature: Flower2,
  handmade: HandHeart,
  style: InfinityIcon,
  conscious: Sprout,
};

export function BrandStorySection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="brand-story"
      className="relative py-16 sm:py-24 lg:py-28 border-t border-[#A67B51]/35 bg-[#FCFBF8]/75 scroll-mt-20 overflow-hidden"
      aria-labelledby="story-heading"
    >
      {/* Легкий водяний знак квітки */}
      <div
        className="pointer-events-none absolute -left-20 top-12 opacity-[0.055] text-[#424D35]"
        aria-hidden="true"
      >
        <OleniaFlower className="w-[380px] h-[380px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Ліва журнальна фото-композиція */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 20 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-6 relative"
          >
            <div className="grid grid-cols-12 gap-4 items-end">
              <div className="col-span-7 aspect-[4/5] overflow-hidden rounded-xl border border-[#A67B51]/45 bg-[#EDE5D9] shadow-sm">
                <img
                  src="/images/editorial/story-macrame-back.jpg"
                  alt="Ручне плетіння макраме на спині сукні OLENIA"
                  width={800}
                  height={1000}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="col-span-5 space-y-4">
                <div className="aspect-[4/5] overflow-hidden rounded-xl border border-[#A67B51]/45 bg-[#EDE5D9] shadow-sm">
                  <img
                    src="/images/editorial/story-atelier.jpg"
                    alt="Натуральна пряжа, крафтова бірка, намистини та сухі квіти в майстерні Natali"
                    width={800}
                    height={600}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA] p-4 text-center">
                  <OleniaFlower className="w-12 h-11 text-[#2A2623] mx-auto mb-1" />
                  <p className="font-serif italic text-sm text-[#424D35] font-medium">
                    {brandConfig.tagline}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Права колонка з журнальним текстом історії */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 20 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-6 space-y-7"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <OleniaFlower className="w-7 h-7 text-[#8E653D]" />
                <span className="text-[11px] uppercase tracking-[0.24em] text-[#424D35] font-medium">
                  Філософія бренду
                </span>
              </div>
              <h2
                id="story-heading"
                className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] text-[#2A2623] leading-tight"
              >
                {brandConfig.story.title}
              </h2>
            </div>

            <div className="space-y-4 text-base sm:text-[17px] text-[#2A2623]/90 leading-[1.78]">
              {brandConfig.story.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <blockquote className="border-l-2 border-[#A67B51] pl-5 py-1 space-y-1.5">
              <p className="font-serif italic text-xl sm:text-2xl text-[#2A2623] leading-snug">
                {brandConfig.story.leadQuote}
              </p>
              <footer className="text-xs uppercase tracking-[0.18em] text-[#5A514A]">
                {brandConfig.authorName} — авторка {brandConfig.name}
              </footer>
            </blockquote>

            <p className="font-serif italic text-lg text-[#6D5034]">
              {brandConfig.story.closingQuote}
            </p>
          </motion.div>
        </div>

        {/* 4 ключові цінності бренду */}
        <div className="mt-14 sm:mt-20 pt-10 border-t border-[#A67B51]/35 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {brandConfig.story.values.map((val, idx) => {
            const Icon = VALUE_ICONS[val.id];
            return (
              <motion.div
                key={val.id}
                initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
                whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="rounded-xl border border-[#A67B51]/40 bg-[#F6F1EA]/90 p-5 sm:p-6 space-y-3 hover:border-[#424D35]/60 transition-colors"
              >
                <div className="w-10 h-10 rounded-full border border-[#A67B51]/65 bg-[#424D35] flex items-center justify-center text-[#F6F1EA]">
                  <Icon className="w-4 h-4" strokeWidth={1.6} />
                </div>
                <h3 className="font-serif text-xl text-[#2A2623]">{val.title}</h3>
                <p className="text-xs sm:text-sm text-[#5A514A] leading-relaxed">
                  {val.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
