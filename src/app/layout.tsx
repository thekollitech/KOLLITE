import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/shell/app-shell";
import { MascotProvider } from "@/components/mascots/mascot-provider";
import { ThemeProvider } from "@/components/theme/theme-provider";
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

const THEME_INIT_SCRIPT = `(function(){try{var k=localStorage.getItem('kollite-theme');var r=(k==='light'||k==='dark')?k:(k==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');var d=document.documentElement;d.classList.toggle('light',r==='light');d.classList.toggle('dark',r==='dark');d.dataset.theme=r;}catch(e){}})();`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isSupabaseConfigured } = getPublicEnv();

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased transition-colors duration-200">
        <ThemeProvider>
          <MascotProvider>
            <AppShell supabaseConfigured={isSupabaseConfigured}>{children}</AppShell>
          </MascotProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
