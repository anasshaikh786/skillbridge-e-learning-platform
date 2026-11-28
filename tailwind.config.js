/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        inter: ["Inter", "system-ui", "sans-serif"],
        display: ["'Plus Jakarta Sans'", "Inter", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      colors: {
        // App surfaces (deep navy)
        ink: {
          950: "#05070F",
          900: "#080B16",
          850: "#0C1020",
          800: "#11162A",
          700: "#181F38",
          600: "#232B4A",
          500: "#343D63",
          400: "#5B6489",
          300: "#8A92B4",
          200: "#B4BAD3",
          100: "#DCE0EE",
          50: "#F3F4FA",
        },
        // Primary accent (violet)
        brand: {
          50: "#F1EEFF",
          100: "#E2DDFF",
          200: "#C7BDFF",
          300: "#A898FF",
          400: "#8B7BFF",
          500: "#7262F5",
          600: "#5D4DDB",
          700: "#4A3CB3",
          800: "#382D88",
          900: "#251E5C",
        },
        // Secondary accent (cyan)
        aqua: {
          300: "#7EE8F5",
          400: "#3DD8EC",
          500: "#14BCD4",
          600: "#0E95A9",
        },
        mint: { 400: "#3EE0A1", 500: "#1FC587" },
        amber: { 400: "#FFC857", 500: "#F5B02E" },
        rose: { 400: "#FF6B8B", 500: "#F0436A" },
      },
      maxWidth: {
        maxContent: "1240px",
        maxContentTab: "650px",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(139,123,255,.25), 0 10px 40px -10px rgba(114,98,245,.45)",
        card: "0 1px 0 0 rgba(255,255,255,.04) inset, 0 20px 40px -24px rgba(0,0,0,.6)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: 0, transform: "translateY(12px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        blink: { "0%,100%": { opacity: 1 }, "50%": { opacity: 0 } },
      },
      animation: {
        "fade-up": "fade-up .5s ease-out both",
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite",
        blink: "blink 1s step-end infinite",
      },
    },
  },
  plugins: [],
}
