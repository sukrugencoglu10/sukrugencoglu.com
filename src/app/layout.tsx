import type { Metadata } from "next";
import { Outfit, Alex_Brush } from "next/font/google";
import Script from "next/script";
import { headers } from "next/headers";
import { OrganizationLd, WebSiteLd } from "@/lib/seo/JsonLd";
import { siteConfig } from "@/lib/seo/config";
import { A11Y_INIT_SCRIPT } from "@/lib/a11y";
import "./globals.css";

const inter = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit",
  display: "swap",
});

const signature = Alex_Brush({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-signature",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.baseUrl),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: { icon: "/g.svg" },
  verification: {
    ...(siteConfig.searchConsoleVerification
      ? { google: siteConfig.searchConsoleVerification }
      : {}),
    other: { "msvalidate.01": "02D9C5F711359A698CD7F511CF3801FB" },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const h = await headers();
  const lang = h.get("x-lang") ?? "tr";

  return (
    // suppressHydrationWarning: erişilebilirlik init script'i <html>'e sınıf/stil ekler
    <html lang={lang} className={`${inter.variable} ${signature.variable}`} suppressHydrationWarning>
      <body className="bg-white text-ink font-sans antialiased">
        {/* Kayıtlı erişilebilirlik ayarlarını ilk boyamadan önce uygula */}
        <script dangerouslySetInnerHTML={{ __html: A11Y_INIT_SCRIPT }} />
        {/* Google Tag Manager — ilk kullanıcı etkileşiminde veya 5.5sn sonra yüklenir; dataLayer en başta hazırdır */}
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d){w.dataLayer=w.dataLayer||[];var loaded=false;function loadGTM(){if(loaded)return;loaded=true;['pointerdown','keydown','scroll','touchstart','mousemove'].forEach(function(e){w.removeEventListener(e,loadGTM);});w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName('script')[0],j=d.createElement('script');j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id=GTM-KB82ZWW7';f.parentNode.insertBefore(j,f);}['pointerdown','keydown','scroll','touchstart','mousemove'].forEach(function(e){w.addEventListener(e,loadGTM,{once:true,passive:true});});setTimeout(loadGTM,5500);})(window,document);`,
          }}
        />
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KB82ZWW7"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          ></iframe>
        </noscript>
        <OrganizationLd />
        <WebSiteLd />
        {children}
      </body>
    </html>
  );
}
