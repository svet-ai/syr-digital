import type { Metadata, Viewport } from "next";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

export const metadata: Metadata = {
  title: { default: "SYR DIGITAL — Қызылорданың цифрлық егізі", template: "%s · SYR DIGITAL" },
  description: "Қызылорда қаласының цифрлық егізі: интерактивті карта, көлік, су, энергия және AI сценарийлері. Демонстрациялық MVP.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#050b16",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk">
      <body className="min-h-screen">
        <Sidebar />
        <div className="lg:pl-64">
          <Topbar />
          <main className="print-area mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
