import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07141A",
        mist: "#8DA7AF",
        aqua: "#4AD7D1",
        gold: "#F6B64E",
        ember: "#FF7A59",
        pine: "#133139"
      },
      boxShadow: {
        panel: "0 18px 50px rgba(0, 0, 0, 0.35)"
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)"
      }
    }
  },
  plugins: []
} satisfies Config;
