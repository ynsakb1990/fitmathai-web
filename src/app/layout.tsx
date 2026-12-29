import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TÜBİTAK 2204-A | Matematik Destekli Kişisel Diyet & Spor Platformu",
  description:
    "Matematiksel modelleme ile günlük kalori/makro hesabı, alerji ve hastalık filtreleme, tarif gramaj ölçekleme ve spor planlama eğitsel prototipi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="min-h-screen flex flex-col font-sans">{children}</body>
    </html>
  );
}
