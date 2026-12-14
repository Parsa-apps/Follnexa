import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/vazirmatn";
import "./globals.css";
import { getLocale, getTheme } from "@/i18n/server";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    default: "Follnexa — Grow Together. Create More.",
    template: "%s · Follnexa",
  },
  description:
    "A legitimate creator-growth and digital services marketplace for creators, small businesses and social media teams. Strategy, design, video and campaigns — without fake engagement.",
  applicationName: "Follnexa",
  authors: [{ name: "Parsa Apps" }],
  creator: "Farshad Parsa",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/brand/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/icon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "Follnexa — Grow Together. Create More.",
    description: "Legitimate creator growth and digital services, in Persian and English.",
    url: "https://follnexa.app",
    siteName: "Follnexa",
    type: "website",
    locale: "fa_IR",
    alternateLocale: ["en_US"],
  },
  twitter: { card: "summary_large_image", title: "Follnexa", description: "Grow Together. Create More." },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f5ef" },
    { media: "(prefers-color-scheme: dark)", color: "#060e18" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, theme] = await Promise.all([getLocale(), getTheme()]);
  /** Single source of truth for writing direction: `fa` → RTL, `en` → LTR. */
  const dir: "rtl" | "ltr" = locale === "fa" ? "rtl" : "ltr";
  return (
    <html
      lang={locale}
      dir={dir}
      data-locale={locale}
      data-theme={theme}
      className={theme === "dark" ? "dark" : ""}
      suppressHydrationWarning
    >
      <body>
        <a
          href="#main"
          className="focus-ring fixed start-4 top-4 z-[200] -translate-y-24 rounded-full bg-jade-600 px-4 py-2 text-sm font-semibold text-white transition focus:translate-y-0"
        >
          {locale === "fa" ? "پرش به محتوا" : "Skip to content"}
        </a>
        <Providers locale={locale} theme={theme}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
