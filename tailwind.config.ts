import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Text",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        apple: {
          blue: "#0071e3",
          "blue-hover": "#0077ed",
          gray: "#f5f5f7",
          "gray-dark": "#86868b",
          text: "#1d1d1f",
          "text-secondary": "#6e6e73",
        },
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: "none",
            color: "#1d1d1f",
            a: { color: "#0071e3" },
            "h1,h2,h3,h4": { color: "#1d1d1f" },
            code: {
              backgroundColor: "#f5f5f7",
              padding: "0.2em 0.4em",
              borderRadius: "4px",
              fontWeight: "normal",
            },
            "code::before": { content: '""' },
            "code::after": { content: '""' },
            pre: {
              backgroundColor: "#1d1d1f",
              color: "#f5f5f7",
            },
            table: { fontSize: "0.875rem" },
            blockquote: {
              borderLeftColor: "#0071e3",
              color: "#6e6e73",
              fontStyle: "normal",
            },
          },
        },
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};

export default config;
