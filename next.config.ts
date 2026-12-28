import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Використовуємо unoptimized, щоб заміна файлів у /public/images/ миттєво працювала
    // на будь-якому хостингу (Vercel, Netlify, Docker) без кешування оптимізатора
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
