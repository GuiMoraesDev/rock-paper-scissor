/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      screens: {
        wide: {
          raw: "(min-width: 960px) and (min-height: 600px) and (min-aspect-ratio: 5/4)",
        },
      },
      fontFamily: {
        fun: ["var(--font-pixel)", "monospace"],
      },
      colors: {
        ink: "#241838",
        night: "#1a1c40",
        indigo: {
          DEFAULT: "#222858",
          light: "#38447a",
          hover: "#455490",
          faded: "#2a3058",
        },
        cream: "#fff4d8",
        parchment: "#fcf6e4",
        soft: { DEFAULT: "#ccd8ec", faded: "#b4bcd8" },
        gold: "#fcdc80",
        brass: "#cc9446",
        bronze: "#9c6238",
        peach: "#ffc0a0",
        teal: "#2c7070",
        rps: {
          blue: "#4285F4",
          red: "#EA4335",
          yellow: "#FBBC04",
        },
      },
      borderWidth: {
        3: "3px",
      },
      boxShadow: {
        button:
          "inset 0.125rem 0.125rem #7888b8, inset -0.125rem -0.125rem #1c2250, 0 0 0 0.125rem #241838",
        "button-main":
          "inset 0.125rem 0.125rem #fffbe2, inset -0.125rem -0.125rem #9c6238, 0 0 0 0.125rem #241838",
        "button-selected":
          "inset 0.125rem 0.125rem #74bc94, inset -0.125rem -0.125rem #142c44, 0 0 0 0.125rem #fcdc80",
        "button-disabled": "0 0 0 0.125rem #241838",
        field:
          "inset 0.125rem 0.125rem #b49a84, 0 0 0 0.125rem #241838, 0 0 0 0.25rem #cc9446",
        "field-active":
          "inset 0.125rem 0.125rem #b49a84, 0 0 0 0.125rem #241838, 0 0 0 0.375rem #fcdc80",
        "field-invalid":
          "inset 0.125rem 0.125rem #b49a84, 0 0 0 0.125rem #241838, 0 0 0 0.375rem #ffc0a0",
        bubble: "0 0 0 0.125rem #9c6238, 0 0 0 0.25rem #241838",
        tag: "0 0 0 0.125rem #cc9446, 0 0 0 0.25rem #241838",
      },
      keyframes: {
        "drop-in": {
          from: { transform: "translateY(-150%)" },
          to: { transform: "translateY(0)" },
        },
      },
      animation: {
        "drop-in": "drop-in 0.5s steps(6)",
      },
    },
  },
  plugins: [],
};
