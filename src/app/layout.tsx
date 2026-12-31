import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["cyrillic", "latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F6F1EA",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://olenia-store.vercel.app"),
  title: "OLENIA — created with soul | Авторський одяг макраме, в’язані речі та аксесуари ручної роботи",
  description:
    "Коли краса має сенс. Український slow-fashion бренд майстрині Natali: авторський одяг у техніці макраме, об’ємні кардигани Alize Puffy Fine, жіночі, чоловічі та унісекс аксесуари ручної роботи.",
  keywords: [
    "OLENIA",
    "одяг макраме",
    "ручна робота",
    "авторський одяг Україна",
    "кардиган макраме",
    "Alize Puffy Fine",
    "slow fashion Україна",
    "браслети ручної роботи",
    "індивідуальне замовлення",
  ],
  openGraph: {
    title: "OLENIA — created with soul",
    description:
      "Авторський одяг макраме, в’язані речі та аксесуари ручної роботи від майстрині Natali. Коли краса має сенс.",
    url: "https://olenia-store.vercel.app",
    siteName: "OLENIA",
    locale: "uk_UA",
    type: "website",
    images: [
      {
        url: "/images/hero-desktop.jpg",
        width: 1024,
        height: 576,
        alt: "OLENIA — created with soul | Авторський одяг макраме, в’язані речі та аксесуари ручної роботи",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OLENIA — created with soul",
    description:
      "Авторський одяг макраме, в’язані речі та аксесуари ручної роботи від майстрині Natali. Коли краса має сенс.",
    images: [
      {
        url: "/images/hero-desktop.jpg",
        alt: "OLENIA — created with soul | Авторський одяг макраме, в’язані речі та аксесуари ручної роботи",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="uk"
      className={`${cormorant.variable} ${manrope.variable} scroll-smooth`}
    >
      <body className="min-h-dvh bg-[#F6F1EA] text-[#2A2623] font-sans antialiased selection:bg-[#C7AFB1]/45 selection:text-[#2A2623]">
        {children}
      </body>
    </html>
  );
}
