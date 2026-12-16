import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/shell/app-shell";
import { getPublicEnv } from "@/lib/env";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap"
});

export const metadata: Metadata = {
  title: "KOLLITE — Your intelligence. Your way.",
  description: "AI workforce platform by THEKOLLI TECH."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isSupabaseConfigured } = getPublicEnv();

  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <AppShell supabaseConfigured={isSupabaseConfigured}>{children}</AppShell>
      </body>
    </html>
  );
}
