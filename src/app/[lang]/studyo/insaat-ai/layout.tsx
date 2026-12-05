import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "İnşaat YZ Stüdyosu | Şükrü Gençoğlu",
  robots: { index: false, follow: false, nocache: true },
  manifest: "/insaat-ai.webmanifest",
  appleWebApp: { capable: true, title: "İnşaat YZ", statusBarStyle: "default" },
  icons: {
    icon: "/insaat-ai-icon-192.png",
    apple: "/insaat-ai-apple-touch-icon.png",
  },
};

export const viewport: Viewport = { themeColor: "#d95f02" };

export default function InsaatAiLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
