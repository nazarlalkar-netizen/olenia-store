'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { products as fallbackProducts, type Product } from '@/data/products';
import { CartProvider, useCart } from './CartProvider';
import { Header, type CatalogNavigationTarget } from './Header';
import { HeroSection } from './HeroSection';
import { CatalogSection, type CatalogFilterState } from './CatalogSection';
import { BrandStorySection } from './BrandStorySection';
import { ReviewsSection } from './ReviewsSection';
import { CustomOrderSection } from './CustomOrderSection';
import { ProductModal } from './ProductModal';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { OleniaDivider } from './OleniaFlower';

function CartToast() {
  const { toastMessage, openCart } = useCart();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,420px)]"
    >
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto flex items-center justify-between gap-3 rounded-full bg-[#2F3727] text-[#FCFBF8] px-4 py-3 shadow-xl border border-[#A67B51]/60"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-full bg-[#A67B51] flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 text-[#FCFBF8]" />
              </span>
              <span className="text-xs sm:text-sm truncate">{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={openCart}
              className="shrink-0 text-xs uppercase tracking-[0.14em] text-[#D7B38C] hover:text-[#FCFBF8] font-medium cursor-pointer"
            >
              Кошик
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface BoutiqueExperienceProps {
  catalogProducts?: Product[];
  initialProductSlug?: string;
  cardPaymentAvailable?: boolean;
}

export function BoutiqueExperience({
  catalogProducts = fallbackProducts,
  initialProductSlug,
  cardPaymentAvailable = false,
}: BoutiqueExperienceProps) {
  const [filter, setFilter] = useState<CatalogFilterState>({
    category: 'all',
    subcategory: 'all',
    audience: 'all',
    availability: 'all',
  });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(() => {
    if (!initialProductSlug) return null;
    const normalized = initialProductSlug.trim();
    if (!normalized) return null;
    return (
      catalogProducts.find(
        (item) => item.slug === normalized || item.id === normalized
      ) ?? null
    );
  });

  useEffect(() => {
    if (selectedProduct !== null || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('product')) {
      url.searchParams.delete('product');
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, '', nextUrl || '/');
    }
  }, [selectedProduct]);

  const scrollToElement = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleNavigateCatalog = useCallback(
    (target: CatalogNavigationTarget) => {
      setFilter((prev) => ({
        ...prev,
        category: target.category,
        subcategory: target.subcategory ?? 'all',
        audience: target.audience ?? 'all',
      }));
      window.setTimeout(() => scrollToElement('catalog'), 60);
    },
    [scrollToElement]
  );

  const handleNavigateSection = useCallback(
    (sectionId: string) => {
      scrollToElement(sectionId);
    },
    [scrollToElement]
  );

  return (
    <CartProvider catalogProducts={catalogProducts}>
      <div className="relative min-h-dvh flex flex-col linen-backdrop silk-grain">
        <Header
          onNavigateCatalog={handleNavigateCatalog}
          onNavigateSection={handleNavigateSection}
        />

        <main id="main-content" className="flex-1">
          <HeroSection
            onNavigateCatalog={handleNavigateCatalog}
            onNavigateSection={handleNavigateSection}
          />

          <CatalogSection
            products={catalogProducts}
            filter={filter}
            onFilterChange={setFilter}
            onSelectProduct={setSelectedProduct}
            onScrollToCustomOrder={() => handleNavigateSection('custom-order')}
          />

          <OleniaDivider className="py-4" />

          <BrandStorySection />

          <ReviewsSection products={catalogProducts} />

          <CustomOrderSection />
        </main>

        <Footer
          onNavigateCatalog={handleNavigateCatalog}
          onNavigateSection={handleNavigateSection}
        />

        <ProductModal
          product={selectedProduct}
          allProducts={catalogProducts}
          onClose={() => setSelectedProduct(null)}
          onSwitchProduct={(next) => setSelectedProduct(next)}
        />

        <CartDrawer cardPaymentAvailable={cardPaymentAvailable} />

        <CartToast />
      </div>
    </CartProvider>
  );
}
