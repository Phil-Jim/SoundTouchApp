/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  safelist: [
    {
      pattern: /(bg|text|border)-(spotify-green|spotify-black|spotify-dark|spotify-gray|spotify-light-gray)/,
    },
  ],
  theme: {
    extend: {
      colors: {
        // Spotify color scheme
        'spotify-green': '#1DB954',
        'spotify-black': '#191414',
        'spotify-dark': '#121212',
        'spotify-gray': '#282828',
        'spotify-light-gray': '#B3B3B3',
        primary: {
          50: '#E8F8EF',
          100: '#C2EBDA',
          200: '#9CDFC4',
          300: '#76D2AE',
          400: '#50C598',
          500: '#1DB954', // Spotify green
          600: '#179243',
          700: '#126B32',
          800: '#0C4521',
          900: '#071E11',
        },
      },
      fontFamily: {
        sans: ['Circular', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        'spotify': '8px',
      },
    },
  },
  plugins: [],
  darkMode: 'class',
}
