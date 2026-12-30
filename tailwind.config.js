/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ground: '#efedfd',
        surface: '#ffffff',
        ink: '#140a5c',
        soft: '#575089',
        line: '#d0caf2',
        accent: '#1b0c8f',
        violet: '#a192ff',
        help: '#b81f4a',
      },
      fontFamily: {
        sans: ['"Bricolage Grotesque Variable"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
