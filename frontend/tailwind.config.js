/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-main': '#000000',
        'bg-card': '#111111',
        'bg-elevated': '#222222',
        'primary': '#A855F7',
        'lavender': '#D8B4FE',
        'text-main': '#F8F5FF',
        'safe': '#4EDEA3',
        'alert': '#FF9DAB',
        'border-card': '#222222'
      },
      fontFamily: {
        sans: ['Lato', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      }
    },
  },
  plugins: [],
}
