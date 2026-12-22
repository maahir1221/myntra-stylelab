import type { Metadata } from "next";
import { Archivo_Black, Bodoni_Moda, Manrope } from "next/font/google";
import { CartProvider } from "@/lib/cart/cart-context";
import "./globals.css";

const archivoBlack = Archivo_Black({
  variable: "--font-poster-display",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const bodoniModa = Bodoni_Moda({
  variable: "--font-editorial-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-ui-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Myntra StyleLab — Discover Your Style",
  description:
    "Discover fashion, build personalised outfits and find your perfect fit with Myntra StyleLab.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivoBlack.variable} ${bodoniModa.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
