/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Main palette, taken from the logo (teal) and the hand-holding
        // paintings (evening gold, the red of the saree border)
        river: {
          DEFAULT: "#0F5C63",
          deep: "#0A3F45",
          soft: "#DDEDEC",
          mist: "#EEF5F4",
        },
        marigold: {
          DEFAULT: "#F4AA35",
          deep: "#E0921A",
          soft: "#FDF0D8",
          text: "#8A5200",
        },
        border: {
          red: "#9B2F2A",
        },
        ink: {
          DEFAULT: "#17302F",
          soft: "#4C605E",
          faint: "#647775",
        },
        line: "#D3E1DF",
        brand: {
          green: "#1E6B52",
          teal: "#248277",
          sage: "#52B788",
          forest: "#174C3D",
          dark: "#12332A",
          light: "#E8F5F1",
          hover: "#175542",
          mint: "#D2EFE6",
        },
        terracotta: {
          DEFAULT: "#C47752",
          light: "#F5E8DF",
          hover: "#AF623D",
          dark: "#8F4829",
        },
        saffron: {
          DEFAULT: "#D97706",
          light: "#FEF3C7",
          hover: "#B45309",
        },
        cream: {
          DEFAULT: "#F8F5EF",
          light: "#FFFDF9",
          dark: "#F0EAE0",
          surface: "#FFFFFF",
        },
        sand: {
          DEFAULT: "#E8DDCC",
          border: "#E9E1D5",
          dark: "#D8CEBE",
        },
        warmGray: {
          50: "#FAF8F5",
          100: "#F3EFEA",
          200: "#E6E0D5",
          400: "#A89E90",
          600: "#70675B",
          700: "#574F44",
          800: "#3C362F",
          900: "#231F1B",
        },
        muted: "#70675B",
      },
      fontFamily: {
        sans: ['"Anek Latin"', '"Anek Devanagari"', "system-ui", "sans-serif"],
        serif: ['"Anek Latin"', '"Anek Devanagari"', "system-ui", "sans-serif"],
        display: ['"Anek Latin"', '"Anek Devanagari"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 2px 12px rgba(24, 76, 61, 0.06)",
        card: "0 4px 20px rgba(24, 76, 61, 0.08)",
        "card-hover": "0 12px 30px rgba(24, 76, 61, 0.12)",
        warm: "0 8px 24px rgba(196, 119, 82, 0.12)",
      },
      borderRadius: {
        card: "18px",
        btn: "12px",
      },
    },
  },
  plugins: [],
};
