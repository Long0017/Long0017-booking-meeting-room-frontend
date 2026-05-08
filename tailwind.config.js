/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  corePlugins: { preflight: false }, // avoid conflicts with Element Plus
  theme: {
    extend: {
      colors: {
        jdb: {
          950: '#0a1929',
          900: '#0f2544',
          800: '#1e3a5f',
          700: '#2d5a8e',
          600: '#2563a6',
        },
      },
      fontFamily: {
        lao: ['NotoSansLao', 'Noto Sans Lao', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
