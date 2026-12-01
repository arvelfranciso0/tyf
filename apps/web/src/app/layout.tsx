import type { Metadata } from "next";
import { EB_Garamond, Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const garamond = EB_Garamond({ subsets: ["latin"], variable: "--font-eb-garamond" });

export const metadata: Metadata = {
  title: { default: "Toledo Youth Fusion", template: "%s · Toledo Youth Fusion" },
  description:
    "A youth movement for Jesus Christ in Toledo City, Cebu: fellowships, worship nights, conferences and outreach.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${garamond.variable}`}>
      <body>{children}</body>
    </html>
  );
}
