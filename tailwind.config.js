/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Poppins"', 'Arial', 'Helvetica', '"Helvetica Neue"', 'sans-serif'],
        mono: ['"Space Mono"', '"Courier New"', 'monospace'],
      },
      colors: {
        'arch-blue':    '#2346C8',
        'arch-red':     '#E8554A',
        'arch-footer':  '#2346C8',
        'arch-border':  '#C0CAEE',
        'arch-bg':      '#F0F2FA',
        'arch-nav-bg':  '#EEF1FA',
      },
    },
  },
  plugins: [],
}
