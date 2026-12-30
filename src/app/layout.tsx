import type { Metadata, Viewport } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { SITE } from "@/data/site";

const display = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const sans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? SITE.url;

const description =
  "Rent the Fujifilm X-M5 or X-T30 II kit in Bandar Bukit Puchong 2 — from RM55/day with a RM50 refundable deposit. Shared live availability, 3D studio preview, WhatsApp booking, straight-out-of-camera photography.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Fuji.rentbyAlie — Shoot straight out of camera. Rent Fuji in Puchong.",
  description,
  keywords: [
    "Fuji rental Puchong",
    "Fujifilm X-M5 rental Malaysia",
    "Fujifilm X-T30 II rental Malaysia",
    "camera rental Selangor",
    "Fuji.rentbyAlie",
    "camera rental Bandar Bukit Puchong",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Fuji.rentbyAlie",
    locale: "en_MY",
    title: "Fuji.rentbyAlie — Rent Fuji in Puchong",
    description,
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "Fuji.rentbyAlie — shoot straight out of camera",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fuji.rentbyAlie — Rent Fuji in Puchong",
    description,
    images: ["/og.jpg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f5f0e6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-MY"
      className={`${display.variable} ${sans.variable} ${mono.variable}`}
    >
      <body className="min-h-screen bg-cream font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
