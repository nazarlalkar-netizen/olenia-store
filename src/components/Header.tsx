'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Menu, ShoppingBag, Send, X, ChevronRight, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { brandConfig, buildTelegramDirectUrl } from '@/config/brand';
import { CATALOG_CATEGORIES, type ProductCategoryId } from '@/data/products';
import { OleniaFlower } from './OleniaFlower';
import { useCart } from './CartProvider';

export interface CatalogNavigationTarget {
  category: 'all' | ProductCategoryId;
  subcategory?: string;
  audience?: 'all' | 'women' | 'men' | 'unisex';
}

interface HeaderProps {
  onNavigateCatalog: (target: CatalogNavigationTarget) => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Header({ onNavigateCatalog, onNavigateSection }: HeaderProps) {
  const { totalCount, openCart } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (mobileMenuOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [mobileMenuOpen]);

  const handleNavClick = (target: CatalogNavigationTarget) => {
    setMobileMenuOpen(false);
    onNavigateCatalog(target);
  };

  const handleSectionClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-[#2A2623] focus:text-[#FCFBF8] focus:px-4 focus:py-2 focus:text-sm"
      >
        Перейти до основного змісту
      </a>

      <header
        className={`sticky top-0 z-40 w-full transition-all duration-500 ${
          scrolled
            ? 'bg-[#F6F1EA]/92 backdrop-blur-md border-b border-[#A67B51]/35 shadow-[0_6px_28px_-18px_rgba(42,38,35,0.24)]'
            : 'bg-[#F6F1EA]/60 backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          {/* Ліва навігація (Десктоп) / Кнопка меню (Мобільний) */}
          <div className="flex items-center gap-2 lg:gap-7">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-full text-[#2A2623] hover:bg-[#FCFBF8]/80 transition-colors"
              aria-label="Відкрити меню категорій"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>

            <nav aria-label="Основна навігація" className="hidden lg:flex items-center gap-5">
              <button
                type="button"
                onClick={() => handleNavClick({ category: 'all', audience: 'all' })}
                className="text-xs uppercase tracking-[0.16em] text-[#2A2623]/90 hover:text-[#424D35] transition-colors py-2 cursor-pointer"
              >
                Каталог
              </button>
              <button
                type="button"
                onClick={() => handleNavClick({ category: 'all', audience: 'women' })}
                className="text-xs uppercase tracking-[0.16em] text-[#2A2623]/90 hover:text-[#424D35] transition-colors py-2 cursor-pointer"
              >
                Для неї
              </button>
              <button
                type="button"
                onClick={() => handleNavClick({ category: 'all', audience: 'men' })}
                className="text-xs uppercase tracking-[0.16em] text-[#2A2623]/90 hover:text-[#424D35] transition-colors py-2 cursor-pointer"
              >
                Для нього
              </button>
              <button
                type="button"
                onClick={() => handleSectionClick('brand-story')}
                className="text-xs uppercase tracking-[0.16em] text-[#2A2623]/90 hover:text-[#424D35] transition-colors py-2 cursor-pointer"
              >
                Історія
              </button>
              <button
                type="button"
                onClick={() => handleSectionClick('reviews')}
                className="text-xs uppercase tracking-[0.16em] text-[#2A2623]/90 hover:text-[#424D35] transition-colors py-2 cursor-pointer"
              >
                Відгуки
              </button>
              <button
                type="button"
                onClick={() => handleSectionClick('custom-order')}
                className="text-xs uppercase tracking-[0.16em] text-[#6D5034] font-medium hover:text-[#424D35] transition-colors py-2 cursor-pointer"
              >
                Індивідуально
              </button>
            </nav>
          </div>

          {/* Центральний логотип OLENIA */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group flex flex-col items-center justify-center text-center cursor-pointer"
            aria-label="OLENIA — на початок сторінки"
          >
            <div className="flex items-center gap-2">
              <OleniaFlower className="w-5 h-5 sm:w-6 sm:h-6 text-[#424D35] group-hover:text-[#A67B51] transition-colors duration-300" />
              <span className="font-serif text-2xl sm:text-[1.85rem] tracking-[0.26em] text-[#2A2623] leading-none pl-[0.26em]">
                {brandConfig.name}
              </span>
            </div>
            <span className="font-serif italic text-[11px] sm:text-xs tracking-[0.14em] text-[#5A514A] mt-0.5">
              {brandConfig.tagline}
            </span>
          </button>

          {/* Права частина: Telegram + Кошик */}
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={buildTelegramDirectUrl(brandConfig.customOrder.defaultTelegramMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#A67B51]/55 bg-[#FCFBF8]/90 text-xs tracking-wide text-[#2A2623] hover:border-[#424D35] hover:text-[#424D35] transition-colors"
              aria-label="Написати майстрині у Telegram"
            >
              <Send className="w-3.5 h-3.5 text-[#424D35]" strokeWidth={1.6} />
              <span>Telegram</span>
            </a>

            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex items-center gap-2 px-3 sm:px-4 h-11 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] text-[#2A2623] hover:border-[#424D35] hover:bg-[#FCFBF8] transition-colors cursor-pointer"
              aria-label={`Відкрити кошик${totalCount > 0 ? `, товарів: ${totalCount}` : ''}`}
            >
              <ShoppingBag className="w-4 h-4 text-[#2A2623]" strokeWidth={1.6} />
              <span className="hidden sm:inline text-xs uppercase tracking-[0.14em]">
                Кошик
              </span>
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-medium transition-colors ${
                  totalCount > 0
                    ? 'bg-[#424D35] text-[#FCFBF8]'
                    : 'bg-[#F6F1EA] text-[#5A514A]'
                }`}
              >
                {totalCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Повноекранне мобільне drawer-меню на базі нативного <dialog> */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Меню категорій бренду OLENIA"
        onCancel={(e) => {
          e.preventDefault();
          setMobileMenuOpen(false);
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setMobileMenuOpen(false);
        }}
        className="m-0 p-0 max-w-none max-h-none w-full h-dvh bg-transparent backdrop:bg-[#2A2623]/45 backdrop:backdrop-blur-xs"
      >
        <div className="flex h-full w-full max-w-md flex-col bg-[#F6F1EA] text-[#2A2623] border-r border-[#A67B51]/40 shadow-2xl overflow-y-auto overscroll-contain">
          {/* Верхня шапка мобільного меню */}
          <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#F6F1EA]/95 backdrop-blur-sm border-b border-[#A67B51]/30">
            <div className="flex items-center gap-2">
              <OleniaFlower className="w-5 h-5 text-[#424D35]" />
              <div>
                <p className="font-serif text-xl tracking-[0.2em] leading-none">OLENIA</p>
                <p className="font-serif italic text-xs text-[#5A514A]">{brandConfig.tagline}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#A67B51]/45 bg-[#FCFBF8] text-[#2A2623]"
              aria-label="Закрити меню"
              autoFocus
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          {/* Швидкі добірки для зручності великим пальцем */}
          <div className="px-5 pt-5 pb-4 border-b border-[#A67B51]/25">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#5A514A] mb-3">
              Швидкий перехід
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleNavClick({ category: 'all', audience: 'women' })}
                className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#FCFBF8] border border-[#A67B51]/40 text-sm font-medium text-[#2A2623] active:scale-[0.98] transition"
              >
                <span>Для неї</span>
                <ChevronRight className="w-4 h-4 text-[#A67B51]" />
              </button>
              <button
                type="button"
                onClick={() => handleNavClick({ category: 'all', audience: 'men' })}
                className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#FCFBF8] border border-[#A67B51]/40 text-sm font-medium text-[#2A2623] active:scale-[0.98] transition"
              >
                <span>Для нього</span>
                <ChevronRight className="w-4 h-4 text-[#A67B51]" />
              </button>
              <button
                type="button"
                onClick={() => handleNavClick({ category: 'all', audience: 'all' })}
                className="col-span-2 flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#424D35] text-[#F6F1EA] text-sm font-medium active:scale-[0.98] transition"
              >
                <span>Усі вироби каталогу</span>
                <ChevronRight className="w-4 h-4 text-[#D9B894]" />
              </button>
            </div>
          </div>

          {/* Повне дерево категорій і підкатегорій */}
          <nav aria-label="Категорії каталогу" className="px-5 py-5 space-y-6 flex-1">
            {CATALOG_CATEGORIES.map((cat) => (
              <div key={cat.id} className="space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    handleNavClick({ category: cat.id, subcategory: 'all', audience: 'all' })
                  }
                  className="flex w-full items-center justify-between font-serif text-xl text-[#2A2623] hover:text-[#424D35] py-1"
                >
                  <span>{cat.label}</span>
                  <ChevronRight className="w-4 h-4 text-[#A67B51]" />
                </button>
                <div className="flex flex-wrap gap-2 pl-1">
                  {cat.subcategories.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() =>
                        handleNavClick({ category: cat.id, subcategory: sub, audience: 'all' })
                      }
                      className="px-3.5 py-2 rounded-full bg-[#FCFBF8] border border-[#A67B51]/35 text-xs text-[#2A2623] active:bg-[#424D35] active:text-[#FCFBF8] transition-colors"
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-[#A67B51]/25 space-y-2">
              <button
                type="button"
                onClick={() => handleSectionClick('custom-order')}
                className="flex w-full items-center justify-between px-4 py-3.5 rounded-xl bg-[#2F3727] text-[#F6F1EA] border border-[#A67B51]/50 text-sm font-medium"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#D9B894]" strokeWidth={1.6} />
                  Індивідуальне замовлення
                </span>
                <ChevronRight className="w-4 h-4 text-[#D9B894]" />
              </button>
              <button
                type="button"
                onClick={() => handleSectionClick('reviews')}
                className="flex w-full items-center justify-between px-4 py-3.5 rounded-xl bg-[#FCFBF8] border border-[#A67B51]/35 text-sm text-[#2A2623]"
              >
                <span>Відгуки про Olenia</span>
                <ChevronRight className="w-4 h-4 text-[#A67B51]" />
              </button>
              <button
                type="button"
                onClick={() => handleSectionClick('brand-story')}
                className="flex w-full items-center justify-between px-4 py-3.5 rounded-xl bg-[#FCFBF8] border border-[#A67B51]/35 text-sm text-[#2A2623]"
              >
                <span>Історія бренду Olenia</span>
                <ChevronRight className="w-4 h-4 text-[#A67B51]" />
              </button>
            </div>
          </nav>

          {/* Нижній блок зв'язку */}
          <div className="p-5 bg-[#FCFBF8] border-t border-[#A67B51]/30 space-y-3">
            <a
              href={buildTelegramDirectUrl(brandConfig.customOrder.defaultTelegramMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2.5 py-3.5 px-5 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm font-medium"
            >
              <Send className="w-4 h-4" strokeWidth={1.6} />
              <span>Написати Natali у Telegram</span>
            </a>
          </div>
        </div>
      </dialog>

      {/* Плаваюча кнопка кошика на мобільному під великий палець (коли є товари) */}
      <AnimatePresence>
        {totalCount > 0 && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            onClick={openCart}
            className="sm:hidden fixed bottom-5 right-4 z-30 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#2F3727] text-[#FCFBF8] shadow-[0_14px_30px_-8px_rgba(42,38,35,0.45)] border border-[#A67B51]/60"
            aria-label={`Кошик, обрано товарів: ${totalCount}`}
          >
            <ShoppingBag className="w-4 h-4 text-[#D9B894]" strokeWidth={1.6} />
            <span className="text-xs font-medium tracking-wide">Кошик</span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#A67B51] text-[#FCFBF8] text-[11px] font-semibold">
              {totalCount}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
