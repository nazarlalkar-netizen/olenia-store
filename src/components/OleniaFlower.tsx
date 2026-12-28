import React from 'react';

interface OleniaFlowerProps {
  className?: string;
  decorative?: boolean;
  label?: string;
}

/**
 * Фірмовий тонкий SVG-силует квітки Olenia (за мотивами емблеми бренду)
 */
export function OleniaFlower({
  className = 'w-7 h-7',
  decorative = true,
  label = 'Квітка Olenia',
}: OleniaFlowerProps) {
  return (
    <svg
      viewBox="0 0 120 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
    >
      {/* Центральна висока пелюстка з плавним вигином праворуч */}
      <path
        d="M55 72C49 47 56 21 79 9C69 27 72 47 60 68"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M58 66C57 49 61 33 74 18"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Верхня ліва пелюстка */}
      <path
        d="M52 70C42 49 27 35 14 33C29 39 42 50 49 67"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M48 64C39 51 29 42 20 37"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Ліва широка пелюстка */}
      <path
        d="M49 74C33 61 15 62 6 73C19 68 35 69 47 75"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Нижня ліва тонка пелюстка-стебло */}
      <path
        d="M51 77C39 83 28 95 23 105C32 95 42 85 53 79"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Права розкрита пелюстка */}
      <path
        d="M58 72C74 52 94 49 109 61C93 58 79 69 70 81C63 85 57 81 53 75"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M61 73C75 64 89 60 101 61"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Тендітні внутрішні тичинки */}
      <path
        d="M55 69C54 57 52 49 48 42"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d="M57 70C64 60 72 51 81 47"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}

/**
 * Делікатний горизонтальний роздільник секцій із золотою лінією 1px та квіткою Olenia
 */
export function OleniaDivider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-5 py-2 ${className}`}
      aria-hidden="true"
    >
      <span className="h-px w-20 sm:w-32 bg-[#A68966]/35" />
      <OleniaFlower className="w-6 h-6 text-[#A68966]/80" />
      <span className="h-px w-20 sm:w-32 bg-[#A68966]/35" />
    </div>
  );
}
