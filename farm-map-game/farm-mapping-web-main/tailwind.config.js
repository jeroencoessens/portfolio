/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Brand palette — earthy green to match the agricultural theme.
        brand: {
          50: "#f0f7f1",
          100: "#dcecde",
          500: "#2f8f4e",
          600: "#26743f",
          700: "#1f5d33",
          900: "#143c21",
        },
        ink: "#1a1f1c",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
