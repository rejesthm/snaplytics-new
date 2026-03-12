/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        heigen: {
          primary: '#4F6E79',
          secondary: '#165166',
          accent: '#9BB5BC',
          muted: '#ABB7C2',
          cream: '#F6EFE3',
          amber: '#FFE8AD',
          teal: '#165166',
        },
      },
      fontFamily: {
        montserrat: ['Montserrat', 'sans-serif'],
        segoe: ['Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
