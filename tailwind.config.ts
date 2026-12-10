import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: { 950: "#080D1F", 900: "#0E1630", 800: "#17224A", 700: "#24336B" },
        silk: { 300: "#7FE8C0", 400: "#34D399", 500: "#10B981", 700: "#047857", 900: "#064E3B" },
        cream: "#FFF6E3",
        paper: "#FFFBF3",
        ink: "#0B1226",
        salmon: "#FF8C7A",
        pop: "#FF9EC4",
        flavor: {
          mysore: "#F7C948",
          palkova: "#FFF0CC",
          halwa: "#F4796B",
          laddu: "#FF9F4A",
          petti: "#5FD6A8",
        },
      },
      fontFamily: {
        display: ["var(--font-baloo)", "system-ui", "sans-serif"],
        body: ["var(--font-outfit)", "system-ui", "sans-serif"],
      },
      spacing: {
        "safe-top": "env(safe-area-inset-top, 0px)",
        "safe-bottom": "env(safe-area-inset-bottom, 0px)",
      },
      borderRadius: { card: "28px" },
      minHeight: { touch: "44px" },
      minWidth: { touch: "44px" },
    },
  },
  plugins: [],
};
export default config;
