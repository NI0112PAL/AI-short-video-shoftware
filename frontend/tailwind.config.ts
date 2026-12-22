import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        studio: {
          950: "#07080c",
          900: "#0d0f17",
          850: "#131622",
          800: "#1a1e2e",
          700: "#262b40",
          600: "#363d59",
          500: "#505a80",
          400: "#828eb5",
          300: "#a9b4d4",
          200: "#d2d8eb",
          100: "#edf0f9",
          50: "#f8f9fd",
        },
        accent: {
          purple: "#8b5cf6",
          indigo: "#6366f1",
          cyan: "#06b6d4",
          pink: "#ec4899",
          amber: "#f59e0b",
          emerald: "#10b981",
        }
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
