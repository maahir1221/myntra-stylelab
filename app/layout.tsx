import type { Metadata } from "next";
import { Archivo_Black, Bodoni_Moda, Manrope } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { GeminiNavbar } from "@/components/gemini/GeminiNavbar";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-bodoni",
  display: "swap",
});

const archivo = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Myntra StyleLab — Smart Outfit Builder & Size-Confidence Storefront",
  description:
    "Explore the movable Runway Studio, ORZR Hanger Rail, Ghost Mannequin Outfit Builder, and Smart Size & Fit Confidence Advisor.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${bodoni.variable} ${archivo.variable}`}
    >
      <body className="flex min-h-screen flex-col font-sans text-obsidian antialiased selection:bg-myntra selection:text-white">
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 h-16 border-b border-black/10 bg-stonebg/90 backdrop-blur-md" />
          }
        >
          <GeminiNavbar />
        </Suspense>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
        <footer className="border-t border-black/10 bg-stonebg/80 py-8 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 text-xs text-warmgray sm:flex-row">
            <p className="font-serif text-base font-medium text-obsidian">
              Myntra <span className="italic text-myntra">StyleLab</span>
            </p>
            <p>
              Runway Studio · Outfit Builder · Smart Fit Advisor · Store Insights
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
