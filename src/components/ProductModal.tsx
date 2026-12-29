'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  brandConfig,
  buildTelegramProductInquiryUrl,
} from '@/config/brand';
import type { Product } from '@/data/products';
import { useCart } from './CartProvider';
import { OleniaFlower } from './OleniaFlower';

interface ProductModalProps {
  product: Product | null;
  allProducts: Product[];
  onClose: () => void;
  onSwitchProduct: (product: Product) => void;
}

export function ProductModal({
  product,
  allProducts,
  onClose,
  onSwitchProduct,
}: ProductModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (product) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={product ? 'product-modal-title' : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-0 sm:m-auto p-0 max-w-none max-h-none w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:w-[min(94vw,1060px)] bg-transparent backdrop:bg-[#2A2623]/55 backdrop:backdrop-blur-xs"
    >
      {product && (
        <ProductModalBody
          key={product.id}
          product={product}
          allProducts={allProducts}
          onClose={onClose}
          onSwitchProduct={onSwitchProduct}
        />
      )}
    </dialog>
  );
}

function ProductModalBody({
  product,
  allProducts,
  onClose,
  onSwitchProduct,
}: {
  product: Product;
  allProducts: Product[];
  onClose: () => void;
  onSwitchProduct: (product: Product) => void;
}) {
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const { addItem, openCart } = useCart();
  const [activeSlide, setActiveSlide] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  const mediaSlides = useMemo(() => {
    const list: Array<{ type: 'image' | 'video'; src: string }> = product.images.map(
      (img) => ({ type: 'image', src: img })
    );
    if (product.video) {
      list.push({ type: 'video', src: product.video });
    }
    return list;
  }, [product]);

  const recommended = useMemo(
    () =>
      product.recommendedIds
        .map((id) => allProducts.find((item) => item.id === id))
        .filter((item): item is Product => Boolean(item)),
    [product.recommendedIds, allProducts]
  );

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    if (mobileTrackRef.current) {
      mobileTrackRef.current.scrollTo({ left: 0, behavior: 'instant' });
    }
  }, [product.id]);

  const handleMobileTrackScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index !== activeSlide) {
      setActiveSlide(index);
    }
  };

  const scrollToSlide = (idx: number) => {
    setActiveSlide(idx);
    const track = mobileTrackRef.current;
    if (track) {
      track.scrollTo({
        left: idx * track.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleAddToCart = () => {
    addItem(product, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 2200);
  };

  const telegramInquiryUrl = buildTelegramProductInquiryUrl(product.name);

  return (
    <div className="relative flex flex-col h-full sm:max-h-[92dvh] w-full bg-[#FCFBF8] text-[#2A2623] sm:rounded-2xl border-0 sm:border sm:border-[#A67B51]/35 shadow-2xl overflow-hidden">
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрити вікно товару"
        autoFocus
        className="absolute top-3.5 right-3.5 z-30 inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#FCFBF8]/92 backdrop-blur-sm border border-[#A67B51]/40 text-[#2A2623] hover:bg-[#2A2623] hover:text-[#FCFBF8] transition-colors cursor-pointer shadow-sm"
      >
        <X className="w-5 h-5" strokeWidth={1.5} />
      </button>

      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto overscroll-contain pb-24 lg:pb-0"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* ЛІВА ЧАСТИНА: Галерея фото */}
          <div className="lg:col-span-6 bg-[#F6F1EA] lg:p-6 flex flex-col gap-4 lg:sticky lg:top-0">
            {/* Мобільна свайп-галерея */}
            <div className="relative lg:hidden">
              <div
                ref={mobileTrackRef}
                onScroll={handleMobileTrackScroll}
                className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar overscroll-x-contain"
                role="region"
                aria-roledescription="carousel"
                aria-label="Фотогалерея та відео виробу"
              >
                {mediaSlides.length > 0 ? (
                  mediaSlides.map((slide, idx) => (
                    <div
                      key={`${product.id}-m-${idx}`}
                      role="group"
                      aria-roledescription="slide"
                      aria-label={`${idx + 1} з ${mediaSlides.length}`}
                      className="w-full shrink-0 snap-center aspect-[4/5] bg-[#EDE5D9]"
                    >
                      {slide.type === 'image' ? (
                        <img
                          src={slide.src}
                          alt={`${product.name} — ракурс ${idx + 1}`}
                          width={800}
                          height={1000}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <video
                          src={slide.src}
                          poster={product.images[0] || undefined}
                          controls
                          playsInline
                          preload="metadata"
                          width={800}
                          height={1000}
                          className="h-full w-full object-contain bg-[#221E1B]"
                        />
                      )}
                    </div>
                  ))
                ) : (
                  <div className="w-full shrink-0 aspect-[4/5] bg-[#EDE5D9] flex flex-col items-center justify-center gap-2 text-[#6D5034]">
                    <OleniaFlower className="w-14 h-13 text-[#A67B51]" />
                    <span className="font-serif italic text-sm">Фото готується</span>
                  </div>
                )}
              </div>

              {mediaSlides.length > 1 && (
                <div className="px-4 py-2.5 bg-[#F6F1EA] flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                  {mediaSlides.map((slide, idx) => (
                    <button
                      key={`${product.id}-mthumb-${idx}`}
                      type="button"
                      onClick={() => scrollToSlide(idx)}
                      aria-label={
                        slide.type === 'video'
                          ? 'Показати відео виробу'
                          : `Показати фото ${idx + 1}`
                      }
                      aria-current={activeSlide === idx ? 'true' : undefined}
                      className={`relative w-14 aspect-[4/5] shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                        activeSlide === idx
                          ? 'border-[#2A2623] ring-1 ring-[#2A2623]'
                          : 'border-[#A67B51]/35 opacity-80'
                      }`}
                    >
                      {slide.type === 'video' ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#2A2623] text-[#FCFBF8] gap-1">
                          {product.images[0] && (
                            <img
                              src={product.images[0]}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 h-full w-full object-cover opacity-40"
                            />
                          )}
                          <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#FCFBF8]/90 text-[#2A2623]">
                            <Play className="w-3 h-3 fill-current ml-0.5" />
                          </span>
                          <span className="relative z-10 text-[9px] uppercase tracking-wider font-medium">
                            Відео
                          </span>
                        </div>
                      ) : (
                        <img
                          src={slide.src}
                          alt=""
                          width={112}
                          height={140}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Десктоп головне фото + мініатюри */}
            <div className="hidden lg:block space-y-3">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#EDE5D9] border border-[#A67B51]/25">
                {mediaSlides.length === 0 ? (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-[#6D5034]">
                    <OleniaFlower className="w-16 h-15 text-[#A67B51]" />
                    <span className="font-serif italic text-sm">Фото готується</span>
                  </div>
                ) : mediaSlides[activeSlide]?.type === 'video' ? (
                  <video
                    src={mediaSlides[activeSlide].src}
                    poster={product.images[0] || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    width={800}
                    height={1000}
                    className="h-full w-full object-contain bg-[#221E1B]"
                  />
                ) : (
                  <img
                    src={mediaSlides[activeSlide]?.src ?? product.images[0]}
                    alt={`${product.name} — фото ${activeSlide + 1}`}
                    width={800}
                    height={1000}
                    className="h-full w-full object-cover"
                  />
                )}

                {mediaSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) =>
                          prev === 0 ? mediaSlides.length - 1 : prev - 1
                        )
                      }
                      aria-label="Попередній кадр"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FCFBF8]/88 backdrop-blur-xs border border-[#A67B51]/40 flex items-center justify-center text-[#2A2623] hover:bg-[#2A2623] hover:text-[#FCFBF8] transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) =>
                          prev === mediaSlides.length - 1 ? 0 : prev + 1
                        )
                      }
                      aria-label="Наступний кадр"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FCFBF8]/88 backdrop-blur-xs border border-[#A67B51]/40 flex items-center justify-center text-[#2A2623] hover:bg-[#2A2623] hover:text-[#FCFBF8] transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
                    </button>
                  </>
                )}
              </div>

              {mediaSlides.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
                  {mediaSlides.map((slide, idx) => (
                    <button
                      key={`${product.id}-thumb-${idx}`}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={
                        slide.type === 'video'
                          ? 'Обрати відео виробу'
                          : `Обрати кадр ${idx + 1}`
                      }
                      className={`relative w-20 aspect-[4/5] shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                        activeSlide === idx
                          ? 'border-[#2A2623] ring-1 ring-[#2A2623]'
                          : 'border-[#A67B51]/30 opacity-75 hover:opacity-100'
                      }`}
                    >
                      {slide.type === 'video' ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-center gap-1 bg-[#2A2623] text-[#FCFBF8]">
                          {product.images[0] && (
                            <img
                              src={product.images[0]}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 h-full w-full object-cover opacity-40"
                            />
                          )}
                          <span className="relative z-10 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FCFBF8]/92 text-[#2A2623] shadow-xs">
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          </span>
                          <span className="relative z-10 text-[10px] uppercase tracking-wider font-medium">
                            Відео
                          </span>
                        </div>
                      ) : (
                        <img
                          src={slide.src}
                          alt=""
                          width={160}
                          height={200}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ПРАВА ЧАСТИНА: Інформація та дії */}
          <div className="lg:col-span-6 p-5 sm:p-8 lg:p-9 space-y-6">
            <div className="flex flex-wrap items-center gap-2.5 pr-10">
              {product.status === 'in_stock' ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#424D35] text-[#FCFBF8] text-[11px] uppercase tracking-[0.1em] font-medium">
                  В наявності
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4ECE1] text-[#5C472E] border border-[#A67B51]/70 text-[11px] uppercase tracking-[0.1em] font-medium">
                  Під замовлення
                </span>
              )}
              <span className="text-xs text-[#635A53] tracking-wide">
                {product.subcategory}
              </span>
            </div>

            <div className="space-y-2 pb-4 border-b border-[#A67B51]/25">
              <h1
                id="product-modal-title"
                className="font-serif text-3xl sm:text-4xl text-[#2A2623] leading-[1.12]"
              >
                {product.name}
              </h1>
              <div className="pt-1">
                {product.price !== null ? (
                  <p className="text-xl sm:text-2xl font-medium text-[#2A2623]">
                    {product.price.toLocaleString('uk-UA')} {brandConfig.currency.symbol}
                  </p>
                ) : (
                  <p className="font-serif italic text-xl sm:text-2xl text-[#6D5538]">
                    {brandConfig.currency.priceOnRequestText}
                  </p>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 bg-[#F6F1EA]/75 rounded-xl p-4 sm:p-5 border border-[#A67B51]/25 text-sm">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-[#635A53]">
                  Розмір
                </dt>
                <dd className="text-[#2A2623] font-medium mt-0.5">{product.specs.size}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-[#635A53]">
                  Колір
                </dt>
                <dd className="text-[#2A2623] font-medium mt-0.5">{product.specs.color}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-[#635A53]">
                  Матеріал
                </dt>
                <dd className="text-[#2A2623] mt-0.5">{product.specs.material}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-[#635A53]">
                  Техніка
                </dt>
                <dd className="text-[#2A2623] mt-0.5">{product.specs.technique}</dd>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-[#A67B51]/20 flex items-center gap-2">
                <OleniaFlower className="w-4 h-4 text-[#424D35] shrink-0" />
                <dd className="text-xs text-[#635A53]">
                  <span className="font-medium text-[#2A2623]">Автор:</span>{' '}
                  {product.specs.author}
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <h2 className="text-xs uppercase tracking-[0.2em] text-[#6D5538] font-medium">
                Про виріб
              </h2>
              <p className="text-sm sm:text-[15px] text-[#2A2623]/90 leading-relaxed">
                {product.description}
              </p>

              {product.stylingNote && (
                <div className="rounded-xl border border-[#C7AFB1]/60 bg-[#C7AFB1]/15 p-4 flex items-start gap-3">
                  <Sparkles className="w-4 h-4 text-[#6D5538] shrink-0 mt-0.5" strokeWidth={1.6} />
                  <div className="text-xs sm:text-sm text-[#2A2623]/90 leading-relaxed">
                    <span className="font-medium text-[#2A2623]">Порада зі стилізації: </span>
                    {product.stylingNote}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden lg:flex flex-col gap-3 pt-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-full bg-[#2A2623] text-[#FCFBF8] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#424D35] transition-colors cursor-pointer min-h-[52px]"
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4 text-[#C7AFB1]" />
                      <span>Додано в кошик</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" strokeWidth={1.6} />
                      <span>Додати в кошик</span>
                    </>
                  )}
                </button>

                {justAdded && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openCart();
                    }}
                    className="px-5 py-4 rounded-full border border-[#424D35] text-[#424D35] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#424D35] hover:text-[#FCFBF8] transition-colors cursor-pointer min-h-[52px]"
                  >
                    Оформити
                  </button>
                )}
              </div>

              <a
                href={telegramInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full border border-[#A67B51]/70 bg-[#F6F1EA]/70 text-[#2A2623] text-xs sm:text-sm hover:border-[#424D35] hover:text-[#424D35] transition-colors min-h-[48px]"
              >
                <Send className="w-4 h-4 text-[#424D35]" strokeWidth={1.6} />
                <span>Узгодити заміри / інший колір у Telegram</span>
              </a>
            </div>

            <div className="lg:hidden pt-1">
              <a
                href={telegramInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA] text-xs text-[#2A2623]"
              >
                <Send className="w-3.5 h-3.5 text-[#424D35]" strokeWidth={1.6} />
                <span>Узгодити заміри або інший колір у Telegram</span>
              </a>
            </div>

            {recommended.length > 0 && (
              <div className="pt-5 border-t border-[#A67B51]/25 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl sm:text-2xl text-[#2A2623]">
                    Доповніть образ
                  </h2>
                  <span className="text-[11px] uppercase tracking-[0.18em] text-[#635A53]">
                    Ідеальні пари
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {recommended.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => onSwitchProduct(rec)}
                      className="group text-left rounded-xl border border-[#A67B51]/25 bg-[#F6F1EA]/55 p-2 hover:border-[#A67B51] transition-colors cursor-pointer"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#EDE5D9] mb-2">
                        {rec.images[0] ? (
                          <img
                            src={rec.images[0]}
                            alt={rec.name}
                            width={320}
                            height={400}
                            className="h-full w-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center">
                            <OleniaFlower className="w-8 h-8 text-[#A67B51]" />
                          </div>
                        )}
                      </div>
                      <p className="font-serif text-sm text-[#2A2623] leading-snug line-clamp-2 group-hover:text-[#424D35]">
                        {rec.name}
                      </p>
                      <p className="text-[11px] text-[#6D5538] mt-0.5">
                        {rec.price !== null
                          ? `${rec.price.toLocaleString('uk-UA')} ${brandConfig.currency.symbol}`
                          : brandConfig.currency.priceOnRequestText}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Закріплена нижня панель дій на мобільному */}
      <div className="lg:hidden sticky bottom-0 inset-x-0 z-20 bg-[#FCFBF8]/95 backdrop-blur-md border-t border-[#A67B51]/30 px-4 py-3 flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleAddToCart}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#2A2623] text-[#FCFBF8] text-xs uppercase tracking-[0.14em] font-medium active:scale-[0.98] transition min-h-[48px]"
        >
          {justAdded ? (
            <>
              <Check className="w-4 h-4 text-[#C7AFB1]" />
              <span>У кошику ✓</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-4 h-4" strokeWidth={1.6} />
              <span>В кошик</span>
            </>
          )}
        </button>

        <a
          href={telegramInquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Узгодити заміри або інший колір у Telegram"
          className="inline-flex items-center justify-center gap-1.5 h-12 px-4 rounded-full border border-[#424D35] bg-[#424D35]/10 text-[#424D35] text-xs font-medium shrink-0"
        >
          <Send className="w-4 h-4" strokeWidth={1.7} />
          <span>Заміри</span>
        </a>
      </div>
    </div>
  );
}
