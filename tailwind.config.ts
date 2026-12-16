import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        charja: {
          navy: "#0F294A",
          teal: "#0D9488",
          white: "#FFFFFF",
          paper: "#F8FAFC",
          mist: "#F1F5F9",
          divider: "#E2E8F0",
          edge: "#CBD5E1",
          ink: "#1E293B",
          slate: "#475569"
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"]
      },
      boxShadow: {
        glass: "0 10px 34px rgba(15, 41, 74, 0.06)",
        "glass-sm": "0 2px 12px rgba(15, 41, 74, 0.04)",
        "glass-hover": "0 14px 38px rgba(15, 41, 74, 0.09)"
      },
      borderRadius: {
        control: "10px",
        glass: "20px",
        "glass-lg": "26px"
      }
    }
  },
  plugins: []
};

export default config;
