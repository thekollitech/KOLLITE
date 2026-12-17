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

const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement;d.classList.add('light');d.classList.remove('dark');d.dataset.theme='light';localStorage.setItem('kollite-theme','light');}catch(e){}})();`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isSupabaseConfigured } = getPublicEnv();

  return (
    <html lang="en" className={`${inter.variable} light`} suppressHydrationWarning>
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
