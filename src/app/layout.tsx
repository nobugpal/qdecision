import type { Metadata } from "next";

import "./globals.css";

const metadataBase = new URL(process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://127.0.0.1:3000");

export const metadata: Metadata = {
  metadataBase,
  title: "Qdecision | 中文决策引擎",
  description: "本地优先的中文决策引擎。用 2 到 4 个关键问题，把纠结压缩成判断、行动和未来路径。",
  keywords: ["Qdecision", "decision engine", "Ollama", "OpenAI", "Next.js", "Chinese AI"],
  openGraph: {
    title: "Qdecision | 中文决策引擎",
    description: "把纠结压缩成判断、行动和未来路径。",
    siteName: "Qdecision",
    type: "website",
    images: [
      {
        url: "/og/qdecision-social-preview.svg",
        width: 1200,
        height: 630,
        alt: "Qdecision social preview"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Qdecision | 中文决策引擎",
    description: "本地优先的中文决策引擎。",
    images: ["/og/qdecision-social-preview.svg"]
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
