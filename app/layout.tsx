import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://aurora-commerce.vercel.app",
  ),
  title: {
    default: "Aurora — Considered goods, built to last",
    template: "%s · Aurora",
  },
  description:
    "An independent shop for well-made apparel, footwear, electronics and homeware. Buy once, keep it for years.",
  openGraph: {
    type: "website",
    siteName: "Aurora",
    title: "Aurora — Considered goods, built to last",
    description: "Well-made apparel, footwear, electronics and homeware.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1d21" },
  ],
};

/**
 * Applied before paint so the first frame is already in the right theme —
 * otherwise a dark-mode user gets a white flash on every navigation-free load.
 */
const THEME_SCRIPT = `
(function() {
  try {
    var stored = localStorage.getItem('aurora-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (stored !== 'light' && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}</body>
    </html>
  );
}
