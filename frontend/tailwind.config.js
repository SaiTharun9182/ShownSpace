/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#C99A43', hover: '#E2B85C', light: '#F3E5C5',
          50: '#FBF6E9', 100: '#F5E9C9', 200: '#EBD39A', 500: '#C99A43', 600: '#B88732', 700: '#8E6825',
        },
        background: { DEFAULT: '#071326', subtle: '#101F35' },
        surface: '#101F35',
        brandText: { DEFAULT: '#F8F6F0', secondary: '#C4CBD5', muted: '#9AAEC4' },
        border: { DEFAULT: 'rgba(201,154,67,0.28)', light: 'rgba(201,154,67,0.16)' },
        rose: {
          50: '#FBF6E9', 100: '#F5E9C9', 200: '#EBD39A', 300: '#E2B85C',
          400: '#D7AA50', 500: '#C99A43', 600: '#B88732', 700: '#8E6825',
          800: '#6B4E1D', 900: '#493513'
        },
        pink: {
          50: '#FBF6E9', 100: '#F5E9C9', 200: '#EBD39A', 300: '#E2B85C',
          400: '#D7AA50', 500: '#C99A43', 600: '#B88732', 700: '#8E6825',
          800: '#6B4E1D', 900: '#493513'
        },
        bms: {
          primary: "#C99A43",
          hover: "#E2B85C",
          dark: "#8E6825",
          surface: "#0f172a",
          card: "#1e293b",
          border: "#334155",
          accent: "#f59e0b"
        }
      },
      // Shared surfaces and shadows for the dark navy-and-gold theme.
      boxShadow: {
        'card': '0 2px 12px -2px rgba(0, 0, 0, 0.06), 0 1px 4px -1px rgba(0, 0, 0, 0.04)',
        'card-hover': '0 12px 28px -4px rgba(0, 0, 0, 0.12), 0 4px 10px -2px rgba(0, 0, 0, 0.06)',
        'dropdown': '0 10px 30px -5px rgba(0, 0, 0, 0.15)',
        'rail': '0 0 20px 0 rgba(0, 0, 0, 0.04)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
