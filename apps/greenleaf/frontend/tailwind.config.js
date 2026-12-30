/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        leaf: {
          50: '#f3faf3',
          100: '#e3f5e3',
          200: '#c6ebc7',
          400: '#56be67',
          600: '#2a8a3a',
          700: '#21712f',
          800: '#1d5b29'
        }
      }
    }
  },
  plugins: []
}
