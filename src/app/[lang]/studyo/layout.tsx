import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Stüdyo | Şükrü Gençoğlu",
  robots: { index: false, follow: false, nocache: true },
  // Yalnızca stüdyo sayfalarında bağlanır: tarayıcıdan "uygulama olarak yükle"
  // denince kendi adı ve ikonuyla kurulur. Sitenin genel sayfaları kurulabilir olmaz.
  manifest: "/studyo.webmanifest",
  appleWebApp: { capable: true, title: "Stüdyo", statusBarStyle: "default" },
  icons: { apple: "/studyo-apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#1e6296" };

export default function StudyoLangLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
