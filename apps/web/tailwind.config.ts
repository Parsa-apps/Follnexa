import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f4f6f8",
          100: "#e5e9ee",
          200: "#c9d2dc",
          300: "#a3b1c1",
          400: "#71859c",
          500: "#53677e",
          600: "#3e5065",
          700: "#2e3d4f",
          800: "#1b2838",
          900: "#0c1725",
          950: "#060e18",
        },
        jade: {
          50: "#ecfdf7",
          100: "#d0f9ea",
          200: "#a3f1d8",
          300: "#6ce3c2",
          400: "#34cda6",
          500: "#12b18c",
          600: "#068d72",
          700: "#05725e",
          800: "#075a4c",
          900: "#084a40",
          950: "#032a25",
        },
        sand: {
          50: "#fdfbf6",
          100: "#faf5e9",
          200: "#f3e8cd",
          300: "#e9d5a5",
          400: "#ddba74",
          500: "#d3a454",
          600: "#c08a3f",
          700: "#a06d35",
          800: "#82572f",
          900: "#6b482a",
        },
        cream: "#f7f5ef",
      },
      fontFamily: {
        sans: ["Manrope Variable", "Vazirmatn Variable", "system-ui", "sans-serif"],
        display: ["Manrope Variable", "Vazirmatn Variable", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(12,23,37,.04), 0 12px 32px -12px rgba(12,23,37,.18)",
        lift: "0 2px 4px rgba(12,23,37,.05), 0 24px 60px -24px rgba(12,23,37,.28)",
      },
      borderRadius: {
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      spacing: {
        "13": "3.25rem",
      },
      animation: {
        "fade-up": "fade-up .5s cubic-bezier(.2,.7,.3,1) both",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: ".5" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
