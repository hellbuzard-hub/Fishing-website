import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CartProvider } from "@/components/cart/cart-context";
import { env } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(env("NEXT_PUBLIC_SITE_URL")),
  title: { default: "CastLine & Lure — Fishing Line & Bait", template: "%s · CastLine & Lure" },
  description:
    "Braided, fluorocarbon and mono fishing line plus soft plastics, crankbaits, topwater and live-bait rigs — matched to your species and water clarity.",
};

export const viewport: Viewport = {
  themeColor: "#0b1a2e",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-foam">
        <CartProvider freeShippingThresholdCents={env("FREE_SHIPPING_THRESHOLD_CENTS")}>{children}</CartProvider>
      </body>
    </html>
  );
}
