import type { Metadata } from "next";
import Script from "next/script";
import { AppChrome } from "@/components/AppChrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ground",
  description: "Financial analysis workspace prototype"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppChrome>{children}</AppChrome>
        <Script src="https://e.naxe.dev/v.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
