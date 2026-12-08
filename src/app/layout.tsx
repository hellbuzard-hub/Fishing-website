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
  title: { default: "CastLine & Lure — Fishing Line & Bait", template: "%s · CastLine & Lure" },
  description:
    "Braided, fluorocarbon and mono fishing line plus soft plastics, crankbaits, topwater and live-bait rigs — matched to your species and water clarity.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-foam">{children}</body>
    </html>
  );
}
