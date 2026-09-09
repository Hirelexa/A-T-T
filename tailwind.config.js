/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'Arial', 'Helvetica', '"Helvetica Neue"', 'sans-serif'],
        mono: ['"Space Mono"', '"Courier New"', 'monospace'],
      },
      colors: {
        'arch-blue':    '#0F172A',
        'arch-red':     '#2563EB',
        'arch-footer':  '#0F172A',
        'arch-border':  '#E2E5F0',
        'arch-bg':      '#F8FAFC',
        'arch-nav-bg':  '#F5F7FC',
      },
    },
  },
  plugins: [],
}
