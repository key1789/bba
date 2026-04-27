// File: tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Kita kunci warna brand di sini biar konsisten
        brand: {
          slate: '#f8fafc',   // bg-slate-50 (Background Utama)
          emerald: '#059669', // text/bg-emerald-600 (Primary/Success)
          amber: '#f59e0b',   // text/bg-amber-500 (Warning/Accent)
        }
      }
    },
  },
  plugins: [],
}