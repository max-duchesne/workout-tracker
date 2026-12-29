import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PressFeedback } from "@/components/PressFeedback";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Workout",
  description: "Plan your week, run your workout, and track progress over time.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Workout",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#141312",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-dvh">
        {/* Backs the translucent iOS status bar so scrolled content doesn't show through. */}
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-page" />
        {children}
        <PressFeedback />
        <ServiceWorker />
      </body>
    </html>
  );
}
