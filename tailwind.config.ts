import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        paper: "#f7f2e8",
        ink: "#17130f",
        ember: "#a54d2c",
        brass: "#c89b4c",
        fog: "#efe6d7",
        pine: "#263127"
      },
      boxShadow: {
        soft: "0 18px 60px rgba(23, 19, 15, 0.08)",
        panel: "0 20px 40px rgba(31, 24, 18, 0.12)"
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(circle at top left, rgba(200,155,76,0.28), transparent 38%), radial-gradient(circle at 85% 20%, rgba(165,77,44,0.22), transparent 30%), linear-gradient(180deg, #fffaf2 0%, #f5ecdf 100%)"
      },
      keyframes: {
        floatIn: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "float-in": "floatIn 500ms ease-out both"
      }
    }
  },
  plugins: []
};

export default config;
