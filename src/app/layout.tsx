import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Laboratório de Títulos — OpenClube", description: "Geração de títulos de benefícios para reuniões comerciais da OpenClube." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
