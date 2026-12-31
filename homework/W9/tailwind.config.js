/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        baby: "#F8DCE8",
        lavender: "#E8DDF8",
        rose: "#E9B9D0",
        lilac: "#C9B6E4",
        milky: "#FFFAFD",
        dusty: "#655B70",
      },
      fontFamily: {
        y2k: ['"Noto Sans TC"', '"Comic Sans MS"', '"MS PGothic"', "sans-serif"],
        pixel: ['"Press Start 2P"', "monospace"],
      },
      boxShadow: {
        win: "4px 4px 0 rgba(101,91,112,0.35)",
        paper: "0 12px 40px rgba(101,91,112,0.25)",
      },
    },
  },
  plugins: [],
};
