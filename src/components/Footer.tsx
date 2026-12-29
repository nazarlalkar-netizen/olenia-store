'use client';

import React from 'react';
import { Send } from 'lucide-react';
import { brandConfig, buildTelegramDirectUrl } from '@/config/brand';
import { CATALOG_CATEGORIES } from '@/data/products';
import { OleniaFlower } from './OleniaFlower';
import type { CatalogNavigationTarget } from './Header';

interface FooterProps {
  onNavigateCatalog: (target: CatalogNavigationTarget) => void;
  onNavigateSection: (sectionId: string) => void;
}

function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function Footer({ onNavigateCatalog, onNavigateSection }: FooterProps) {
  return (
    <footer className="border-t border-[#A67B51]/40 bg-[#FCFBF8] text-[#2A2623]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Бренд і філософія (фірмова вертикальна емблема: квітка зверху -> назва -> підпис) */}
          <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left space-y-4">
            <div
              data-testid="footer-logo"
              className="inline-flex flex-col items-center text-center"
            >
              <OleniaFlower className="w-[68px] h-[64px] sm:w-[76px] sm:h-[71px] text-[#2A2623] -mb-0.5" />
              <p className="font-serif text-3xl sm:text-[2.25rem] tracking-[0.24em] pl-[0.24em] leading-none text-[#2A2623]">
                {brandConfig.name}
              </p>
              <div className="mt-2 flex items-center justify-center gap-2.5 text-[#6D5034]">
                <span className="h-px w-5 bg-[#A67B51]/70" aria-hidden="true" />
                <p className="font-serif italic text-sm sm:text-[15px] tracking-[0.1em] leading-none">
                  {brandConfig.tagline}
                </p>
                <span className="h-px w-5 bg-[#A67B51]/70" aria-hidden="true" />
              </div>
            </div>
            <p className="font-serif italic text-lg text-[#2A2623]/90">
              «{brandConfig.slogan}»
            </p>
            <p className="text-xs sm:text-sm text-[#5A514A] leading-relaxed max-w-sm">
              Авторський український бренд майстрині {brandConfig.authorName}. Одяг у
              техніці макраме, плюшеві в’язані кардигани Alize Puffy Fine та аксесуари,
              створені вручну з любов’ю до деталей.
            </p>
          </div>

          {/* Навігація по категоріях */}
          <div className="md:col-span-4 space-y-3.5">
            <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#6D5034] font-medium">
              Категорії
            </h3>
            <ul className="space-y-2.5 text-sm">
              {CATALOG_CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateCatalog({
                        category: cat.id,
                        subcategory: 'all',
                        audience: 'all',
                      })
                    }
                    className="text-[#2A2623]/85 hover:text-[#424D35] transition-colors cursor-pointer"
                  >
                    {cat.label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCatalog({ category: 'all', audience: 'men' })}
                  className="text-[#2A2623]/85 hover:text-[#424D35] transition-colors cursor-pointer"
                >
                  Добірка для нього
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('brand-story')}
                  className="text-[#2A2623]/85 hover:text-[#424D35] transition-colors cursor-pointer"
                >
                  Історія бренду
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('reviews')}
                  className="text-[#2A2623]/85 hover:text-[#424D35] transition-colors cursor-pointer"
                >
                  Відгуки про Olenia
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('custom-order')}
                  className="text-[#2A2623]/85 hover:text-[#424D35] transition-colors cursor-pointer"
                >
                  Індивідуальне замовлення
                </button>
              </li>
            </ul>
          </div>

          {/* Соцмережі та прямий зв'язок */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#6D5034] font-medium">
              Ми у соцмережах
            </h3>

            <div className="flex flex-col gap-2.5">
              <a
                href={buildTelegramDirectUrl(
                  brandConfig.customOrder.defaultTelegramMessage
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#424D35] text-[#FCFBF8] text-xs font-medium hover:bg-[#2F3727] transition-colors w-fit"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Telegram майстрині</span>
              </a>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={brandConfig.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram сторінка Natali / OLENIA"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#A67B51]/45 bg-[#F6F1EA] text-xs text-[#2A2623] hover:border-[#424D35] transition-colors"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>Instagram</span>
                </a>

                <a
                  href={brandConfig.socials.tiktokMain}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok основний акаунт @oleniaaa0"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#A67B51]/45 bg-[#F6F1EA] text-xs text-[#2A2623] hover:border-[#424D35] transition-colors"
                >
                  <TikTokIcon className="w-3.5 h-3.5" />
                  <span>TikTok</span>
                </a>

                <a
                  href={brandConfig.socials.tiktokBrand}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok бренду Olenia @oleniaaa02"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#A67B51]/45 bg-[#F6F1EA] text-xs text-[#2A2623] hover:border-[#424D35] transition-colors"
                >
                  <TikTokIcon className="w-3.5 h-3.5" />
                  <span>TikTok Olenia</span>
                </a>

                {brandConfig.socials.facebook && (
                  <a
                    href={brandConfig.socials.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook бренду OLENIA"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#A67B51]/45 bg-[#F6F1EA] text-xs text-[#2A2623] hover:border-[#424D35] transition-colors"
                  >
                    <FacebookIcon className="w-3.5 h-3.5" />
                    <span>Facebook</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Нижній копірайт */}
        <div className="mt-12 pt-6 border-t border-[#A67B51]/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5A514A]">
          <p>
            © {new Date().getFullYear()} {brandConfig.name} ({brandConfig.tagline}).
            Створено руками й душею в Україні.
          </p>
          <p className="font-serif italic text-sm text-[#6D5034]">
            Одяг • Аксесуари • Макраме • В’язаний одяг
          </p>
        </div>
      </div>
    </footer>
  );
}
