import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dungeon Escape",
  description: "Text-based dungeon escape adventure with RNG and inventory management.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const className = [
    geistSans.variable,
    geistMono.variable,
    "min-h-screen bg-background text-foreground antialiased",
  ].join(" ");

  return (
    <html lang="en">
      <body className={className}>{children}</body>
    </html>
  );
}
