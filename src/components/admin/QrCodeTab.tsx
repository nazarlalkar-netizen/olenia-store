'use client';

import React, {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react';
import type { AdminProductPayload } from '@/lib/product-utils';

const subscribeNoop = () => () => {};
const getClientWebShareSnapshot = () =>
  typeof navigator !== 'undefined' && typeof navigator.share === 'function';
const getServerWebShareSnapshot = () => false;

interface QrCodeTabProps {
  products: AdminProductPayload[];
}

type QrTargetMode = 'site' | 'product';
type QrStyleMode = 'post' | 'sticker' | 'print';
type QrColorOption = {
  id: string;
  label: string;
  hex: '#2F3727' | '#2A2623' | '#000000';
};

const CANONICAL_SITE_URL = 'https://olenia-store.vercel.app';

const QR_COLORS: QrColorOption[] = [
  { id: 'olive', label: 'Оливковий', hex: '#2F3727' },
  { id: 'graphite', label: 'Графітовий', hex: '#2A2623' },
  { id: 'black', label: 'Чорний', hex: '#000000' },
];

const QR_STYLES: Array<{
  id: QrStyleMode;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'post',
    title: 'Для постів і сторіс',
    subtitle: '1080×1080 PNG з логотипом OLENIA',
  },
  {
    id: 'sticker',
    title: 'Стікер на фото',
    subtitle: 'Компактна світла картка PNG',
  },
  {
    id: 'print',
    title: 'Для друку / візиток',
    subtitle: 'Чистий вектор SVG',
  },
];

// Криві фірмової квітки Olenia (збігаються з src/components/OleniaFlower.tsx, viewBox="3 6 110 103")
const FLOWER_OUTER_PATHS = [
  'M55 72C49 47 56 21 79 9C69 27 72 47 60 68',
  'M52 70C42 49 27 35 14 33C29 39 42 50 49 67',
  'M49 74C33 61 15 62 6 73C19 68 35 69 47 75',
  'M51 77C39 83 28 95 23 105C32 95 42 85 53 79',
  'M58 72C74 52 94 49 109 61C93 58 79 69 70 81C63 85 57 81 53 75',
];

const FLOWER_VEIN_PATHS = [
  'M58 66C57 49 61 33 74 18',
  'M48 64C39 51 29 42 20 37',
  'M61 73C75 64 89 60 101 61',
];

const FLOWER_STAMEN_PATHS = [
  'M55 69C54 57 52 49 48 42',
  'M57 70C64 60 72 51 81 47',
];

function drawOleniaFlower(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  width: number,
  color: string
) {
  const vbX = 3;
  const vbY = 6;
  const vbW = 110;
  const vbH = 103;
  const scale = width / vbW;
  const height = vbH * scale;

  ctx.save();
  ctx.translate(centerX - width / 2, centerY - height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-vbX, -vbY);

  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.lineWidth = 2.8;
  for (const d of FLOWER_OUTER_PATHS) {
    ctx.stroke(new Path2D(d));
  }

  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.65;
  for (const d of FLOWER_VEIN_PATHS) {
    ctx.stroke(new Path2D(d));
  }

  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 1.75;
  for (const d of FLOWER_STAMEN_PATHS) {
    ctx.stroke(new Path2D(d));
  }

  ctx.restore();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateLine(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trim()}…`;
}

async function renderQrPngCanvas(options: {
  targetUrl: string;
  productLabel: string | null;
  styleMode: 'post' | 'sticker';
  qrColor: '#2F3727' | '#2A2623' | '#000000';
}): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D контекст недоступний.');
  }

  const { targetUrl, productLabel, styleMode, qrColor } = options;

  if (styleMode === 'post') {
    const size = 1080;
    canvas.width = size;
    canvas.height = size;

    // Фон 1:1 кремовий #F6F1EA
    ctx.fillStyle = '#F6F1EA';
    ctx.fillRect(0, 0, size, size);

    // Делікатна рамка
    ctx.strokeStyle = 'rgba(166, 123, 81, 0.45)';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, 36, 36, size - 72, size - 72, 28);
    ctx.stroke();

    // Квітка Olenia зверху
    drawOleniaFlower(ctx, size / 2, 120, 110, qrColor);

    // Заголовок бренду OLENIA
    ctx.fillStyle = '#2A2623';
    ctx.textAlign = 'center';
    ctx.font = '600 56px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('O L E N I A', size / 2, 218);

    // Підпис created with soul
    ctx.fillStyle = '#6D5034';
    ctx.font = 'italic 400 28px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('created with soul', size / 2, 256);

    // Біла картка під QR із надійною світлою зоною
    const cardSize = 530;
    const cardX = (size - cardSize) / 2;
    const cardY = 296;

    ctx.fillStyle = '#FCFBF8';
    drawRoundedRectPath(ctx, cardX, cardY, cardSize, cardSize, 32);
    ctx.fill();

    ctx.strokeStyle = 'rgba(166, 123, 81, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Генеруємо QR високої корекції H на допоміжному canvas
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, targetUrl, {
      errorCorrectionLevel: 'H',
      margin: 3,
      width: 472,
      color: {
        dark: qrColor,
        light: '#FCFBF8',
      },
    });
    ctx.drawImage(qrCanvas, cardX + 29, cardY + 29, 472, 472);

    // Нижній блок із посиланням / виробом та підписом
    if (productLabel) {
      ctx.fillStyle = '#2F3727';
      ctx.font = '600 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(truncateLine(productLabel, 42), size / 2, 892);
    }

    ctx.fillStyle = '#2A2623';
    ctx.font = '500 24px "Manrope", system-ui, sans-serif';
    ctx.fillText('olenia-store.vercel.app', size / 2, productLabel ? 938 : 906);

    ctx.fillStyle = '#6B615A';
    ctx.font = '400 22px "Manrope", system-ui, sans-serif';
    ctx.fillText(
      'Авторські вироби ручної роботи',
      size / 2,
      productLabel ? 978 : 950
    );

    return canvas;
  }

  // Стікер на фото: компактний світлий блок із заокругленими кутами й тонкою рамкою
  const w = 680;
  const h = productLabel ? 790 : 750;
  canvas.width = w;
  canvas.height = h;

  ctx.clearRect(0, 0, w, h);

  // Світла картка, що контрастує з темними та світлими фото
  ctx.fillStyle = '#FCFBF8';
  drawRoundedRectPath(ctx, 12, 12, w - 24, h - 24, 44);
  ctx.fill();

  ctx.strokeStyle = 'rgba(166, 123, 81, 0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();

  drawOleniaFlower(ctx, w / 2, 74, 72, qrColor);

  ctx.fillStyle = '#2A2623';
  ctx.textAlign = 'center';
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('O L E N I A', w / 2, 144);

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, targetUrl, {
    errorCorrectionLevel: 'H',
    margin: 3,
    width: 480,
    color: {
      dark: qrColor,
      light: '#FCFBF8',
    },
  });
  ctx.drawImage(qrCanvas, (w - 480) / 2, 170, 480, 480);

  if (productLabel) {
    ctx.fillStyle = '#2F3727';
    ctx.font = '600 24px "Manrope", system-ui, sans-serif';
    ctx.fillText(truncateLine(productLabel, 34), w / 2, 688);
  }

  ctx.fillStyle = '#5A514A';
  ctx.font = '500 21px "Manrope", system-ui, sans-serif';
  ctx.fillText(
    'olenia-store.vercel.app',
    w / 2,
    productLabel ? 730 : 700
  );

  return canvas;
}

export function QrCodeTab({ products }: QrCodeTabProps) {
  const [targetMode, setTargetMode] = useState<QrTargetMode>('site');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.id ?? ''
  );
  const [styleMode, setStyleMode] = useState<QrStyleMode>('post');
  const [qrColor, setQrColor] =
    useState<'#2F3727' | '#2A2623' | '#000000'>('#2F3727');

  const [pngPreviewUrl, setPngPreviewUrl] = useState<string | null>(null);
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const selectedProduct = useMemo(() => {
    if (targetMode !== 'product') return null;
    return (
      products.find((p) => p.id === selectedProductId) ?? products[0] ?? null
    );
  }, [targetMode, selectedProductId, products]);

  const targetUrl = useMemo(() => {
    if (targetMode === 'product' && selectedProduct) {
      const slug = (selectedProduct.slug || selectedProduct.id).trim();
      return `${CANONICAL_SITE_URL}/?product=${encodeURIComponent(slug)}`;
    }
    return CANONICAL_SITE_URL;
  }, [targetMode, selectedProduct]);

  const fileSlug = useMemo(() => {
    if (targetMode === 'product' && selectedProduct) {
      const clean = (selectedProduct.slug || selectedProduct.id)
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-');
      return `olenia-qr-${clean}`;
    }
    return 'olenia-qr-site';
  }, [targetMode, selectedProduct]);

  useEffect(() => {
    let active = true;

    const generateAssets = async () => {
      try {
        const svgStr = await QRCode.toString(targetUrl, {
          type: 'svg',
          errorCorrectionLevel: 'H',
          margin: 4,
          color: {
            dark: qrColor,
            light: '#FCFBF8',
          },
        });

        const pngStyle = styleMode === 'print' ? 'post' : styleMode;
        const canvas = await renderQrPngCanvas({
          targetUrl,
          productLabel: selectedProduct?.name ?? null,
          styleMode: pngStyle,
          qrColor,
        });
        const dataUrl = canvas.toDataURL('image/png');

        if (!active) return;
        setSvgMarkup(svgStr);
        setPngPreviewUrl(dataUrl);
      } catch (err) {
        console.error('[OLENIA QR GENERATE]', err);
      }
    };

    void generateAssets();
    return () => {
      active = false;
    };
  }, [targetUrl, selectedProduct, styleMode, qrColor]);

  const handleDownloadPng = async () => {
    const pngStyle = styleMode === 'sticker' ? 'sticker' : 'post';
    const canvas = await renderQrPngCanvas({
      targetUrl,
      productLabel: selectedProduct?.name ?? null,
      styleMode: pngStyle,
      qrColor,
    });
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileSlug}-${pngStyle}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setStatusMessage('PNG-файл збережено на ваш пристрій.');
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `${fileSlug}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
    setStatusMessage('Векторний SVG-файл збережено на ваш пристрій.');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedLink(true);
      setStatusMessage('Посилання скопійовано в буфер обміну.');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setStatusMessage('Не вдалося скопіювати посилання автоматично.');
    }
  };

  const handleShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) {
      await handleCopyLink();
      return;
    }

    try {
      const pngStyle = styleMode === 'sticker' ? 'sticker' : 'post';
      const canvas = await renderQrPngCanvas({
        targetUrl,
        productLabel: selectedProduct?.name ?? null,
        styleMode: pngStyle,
        qrColor,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), 'image/png')
      );

      if (blob) {
        const file = new File([blob], `${fileSlug}-${pngStyle}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: selectedProduct
              ? `OLENIA — ${selectedProduct.name}`
              : 'OLENIA — авторський одяг та аксесуари',
            url: targetUrl,
          });
          setStatusMessage('Успішно передано до меню «Поділитися».');
          return;
        }
      }

      await navigator.share({
        title: selectedProduct
          ? `OLENIA — ${selectedProduct.name}`
          : 'OLENIA — авторський одяг та аксесуари',
        url: targetUrl,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      await handleCopyLink();
    }
  };

  const canUseWebShare = useSyncExternalStore(
    subscribeNoop,
    getClientWebShareSnapshot,
    getServerWebShareSnapshot
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl text-[#2A2623]">
          Генератор фірмових QR-кодів
        </h2>
        <p className="text-xs sm:text-sm text-[#5A514A] mt-0.5">
          Вічні статичні QR-коди високої надійності (рівень H) для постів, сторіс, фото й візиток.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ЛІВА КОЛОНКА: НАЛАШТУВАННЯ */}
        <div className="lg:col-span-6 space-y-4">
          {/* 1. Куди веде QR */}
          <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-5 space-y-3.5 shadow-xs">
            <p className="text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium">
              1. Куди веде QR-код
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTargetMode('site')}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                  targetMode === 'site'
                    ? 'border-[#424D35] bg-[#424D35] text-[#FCFBF8]'
                    : 'border-[#A67B51]/45 bg-[#F6F1EA]/70 text-[#2A2623]'
                }`}
              >
                Весь сайт
              </button>
              <button
                type="button"
                onClick={() => setTargetMode('product')}
                disabled={products.length === 0}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[44px] disabled:opacity-50 ${
                  targetMode === 'product'
                    ? 'border-[#424D35] bg-[#424D35] text-[#FCFBF8]'
                    : 'border-[#A67B51]/45 bg-[#F6F1EA]/70 text-[#2A2623]'
                }`}
              >
                Конкретний товар
              </button>
            </div>

            {targetMode === 'product' && products.length > 0 && (
              <div className="space-y-1.5">
                <label
                  htmlFor="qr-product-select"
                  className="block text-xs text-[#5A514A]"
                >
                  Оберіть виріб з каталогу (картка відкриється одразу при переході)
                </label>
                <select
                  id="qr-product-select"
                  value={selectedProduct?.id ?? ''}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full rounded-xl border border-[#A67B51]/55 bg-[#F6F1EA]/70 px-3.5 py-2.5 text-sm text-[#2A2623] focus:outline-none focus:border-[#424D35] min-h-[46px]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="rounded-xl bg-[#F6F1EA] border border-[#A67B51]/30 px-3.5 py-2.5 text-xs text-[#4A423C] break-all">
              <span className="font-medium text-[#2A2623]">Посилання: </span>
              {targetUrl}
            </div>
          </section>

          {/* 2. Стиль макета */}
          <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-5 space-y-3 shadow-xs">
            <p className="text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium">
              2. Стиль оформлення
            </p>
            <div className="space-y-2">
              {QR_STYLES.map((item) => {
                const active = styleMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStyleMode(item.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#424D35] bg-[#424D35]/10'
                        : 'border-[#A67B51]/40 bg-[#F6F1EA]/50 hover:border-[#424D35]'
                    }`}
                  >
                    <p className="text-sm font-medium text-[#2A2623]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#5A514A] mt-0.5">
                      {item.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Колір QR */}
          <section className="rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-5 space-y-3 shadow-xs">
            <p className="text-xs uppercase tracking-[0.14em] text-[#4A423C] font-medium">
              3. Колір QR-коду
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {QR_COLORS.map((color) => {
                const active = qrColor === color.hex;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => setQrColor(color.hex)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                      active
                        ? 'border-[#424D35] bg-[#424D35] text-[#FCFBF8]'
                        : 'border-[#A67B51]/45 bg-[#F6F1EA]/70 text-[#2A2623]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span>{color.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* ПРАВА КОЛОНКА: ПРЕВ’Ю ТА КНОПКИ */}
        <div className="lg:col-span-6 rounded-2xl border border-[#A67B51]/45 bg-[#FCFBF8] p-4 sm:p-6 space-y-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#424D35] font-semibold">
              <QrCode className="w-4 h-4" />
              Попередній перегляд
            </span>
            <span className="text-xs text-[#6B615A]">
              Рівень корекції H
            </span>
          </div>

          <div className="rounded-2xl bg-[#EDE5D9]/65 border border-[#A67B51]/30 p-4 sm:p-6 flex items-center justify-center min-h-[300px]">
            {styleMode === 'print' && svgMarkup ? (
              <div
                className="w-full max-w-[280px] aspect-square rounded-xl bg-[#FCFBF8] p-3 border border-[#A67B51]/35 shadow-sm [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            ) : pngPreviewUrl ? (
              <img
                src={pngPreviewUrl}
                alt={`QR-код для ${targetUrl}`}
                className="w-full max-w-[330px] h-auto rounded-xl shadow-md"
              />
            ) : (
              <span className="text-sm text-[#5A514A]">Генеруємо макет…</span>
            )}
          </div>

          {statusMessage && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs text-[#424D35] text-center font-medium"
            >
              {statusMessage}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleDownloadPng()}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#424D35] text-[#FCFBF8] text-sm font-medium hover:bg-[#2F3727] transition-colors cursor-pointer min-h-[48px]"
            >
              <Download className="w-4 h-4" />
              <span>Зберегти PNG</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={!svgMarkup}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-[#424D35] bg-[#FCFBF8] text-[#2F3727] text-sm font-medium hover:bg-[#424D35] hover:text-[#FCFBF8] disabled:opacity-50 transition-colors cursor-pointer min-h-[48px]"
            >
              <Download className="w-4 h-4" />
              <span>Зберегти SVG</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-[#A67B51]/70 bg-[#F6F1EA] text-[#2A2623] text-sm font-medium hover:border-[#424D35] transition-colors cursor-pointer min-h-[48px]"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-[#424D35]" />
                  <span>Скопійовано!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#6D5034]" />
                  <span>Копіювати посилання</span>
                </>
              )}
            </button>

            {canUseWebShare ? (
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-[#A67B51]/70 bg-[#F6F1EA] text-[#2A2623] text-sm font-medium hover:border-[#424D35] transition-colors cursor-pointer min-h-[48px]"
              >
                <Share2 className="w-4 h-4 text-[#6D5034]" />
                <span>Поділитися</span>
              </button>
            ) : (
              <a
                href={targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-[#A67B51]/70 bg-[#F6F1EA] text-[#2A2623] text-sm font-medium hover:border-[#424D35] transition-colors min-h-[48px]"
              >
                <Share2 className="w-4 h-4 text-[#6D5034]" />
                <span>Відкрити посилання</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
