import React from "react";
import Providers from "./Providers";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18nInstance";
import HydrationSafe from "../components/HydrationSafe";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ClimateGuard - AI Disaster Response",
  description: "AI-powered climate disaster reporting and alert system",
  icons: {
    icon: "/favicon.ico",
  },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning>
        <HydrationSafe>
          <Providers>{children}</Providers>
        </HydrationSafe>
      </body>
    </html>
  );
}
