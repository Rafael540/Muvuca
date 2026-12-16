import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import Script from "next/script";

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
  title: "Muvuca",
  description: "Sua biblioteca visual de links e prompts.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const themeCookie = requestHeaders
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("muvuca_theme="));
  const theme = themeCookie?.split("=")[1] === "dark" ? "dark" : "light";
  const themeScript = `try{document.documentElement.dataset.theme=${JSON.stringify(theme)}}catch(e){}`;

  return (
    <html lang="pt-BR" data-theme={theme} suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <Script id="muvuca-theme" strategy="beforeInteractive" nonce={nonce}>
          {themeScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
