import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Public_Sans, Hind_Siliguri } from "next/font/google";
import { I18nProvider } from "@/lib/i18n";
import { getServerLang } from "@/lib/server-lang";
import { NavBar } from "@/components/nav-bar";
import { Footer } from "@/components/footer";
import { FloatingDonate } from "@/components/floating-donate";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { ScrollToTop } from "@/components/scroll-to-top";
import "./globals.css";

const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09904a",
};

const USE_BASE_PATH = process.env.NEXT_PUBLIC_VBT_USE_BASEPATH !== "false";
const BASE_PATH = USE_BASE_PATH
  ? process.env.NEXT_PUBLIC_VBT_BASE_PATH || "/VBT"
  : "";

const KONKSHO_FACE_STYLE = `@font-face{font-family:'Konksho Numerals';src:url('${BASE_PATH}/fonts/KongshoNumerals.woff2') format('woff2');font-display:swap;unicode-range:U+09E6-09EF;size-adjust:128%;}body{font-family:'Konksho Numerals',var(--font-sans);}`;

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3005",
  ),
  title: {
    default: "Volunteer Bangladesh Trust",
    template: "%s | Volunteer Bangladesh Trust",
  },
  description:
    "Volunteer Bangladesh Trust — a registered non-profit Bangladeshi charitable trust serving humanity through youth volunteering, education, disaster relief, healthcare camps, and community welfare.",
  icons: {
    icon: `${BASE_PATH}/images/brand/favicon.png`,
    apple: `${BASE_PATH}/images/brand/favicon.png`,
  },
  openGraph: {
    title: "Volunteer Bangladesh Trust",
    description:
      "Volunteer Bangladesh Trust — serving humanity across Bangladesh through youth volunteering, education, disaster relief, and community welfare.",
    images: [`${BASE_PATH}/images/url-share-cover.svg`],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "VBT",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = await getServerLang();

  return (
    <html
      lang={lang}
      className={`${publicSans.variable} ${hindSiliguri.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <Script
          id="strip-browser-extension-hydration-attributes"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var cleanup=function(root){var nodes=root.querySelectorAll('[bis_skin_checked]');for(var i=0;i<nodes.length;i++){nodes[i].removeAttribute('bis_skin_checked')}};cleanup(document);if(typeof MutationObserver==='function'){var observer=new MutationObserver(function(){cleanup(document)});observer.observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['bis_skin_checked']})}})();",
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>
        <style dangerouslySetInnerHTML={{ __html: KONKSHO_FACE_STYLE }} />
        <I18nProvider initialLang={lang}>
          <a
            href="#main-content"
            className="sr-only fixed left-4 top-4 z-[100] rounded-lg bg-white px-5 py-3 font-bold text-[var(--color-primary-dark)] shadow-lg focus:not-sr-only"
          >
            {lang === "bn" ? "মূল বিষয়বস্তুতে যান" : "Skip to content"}
          </a>
          <NavBar />
          <main id="main-content" tabIndex={-1} className="flex-1">
            {children}
          </main>
          <Footer />
          <FloatingDonate />
          <MobileBottomNav />
          <ScrollToTop />
        </I18nProvider>
      </body>
    </html>
  );
}
