/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF8F4',
        ink: '#23211E',
        muted: '#6E695F',
        line: '#E6E0D5',
        sage: { DEFAULT: '#2F5D50', soft: '#E9F0EC', deep: '#234A3F' },
        clay: { DEFAULT: '#A8432A', soft: '#F8E9E3' },
        sun: '#FFF4D6',
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        serif: ['"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', 'Georgia', 'Cambria', 'serif'],
      },
      keyframes: {
        in: { '0%': { opacity: 0, transform: 'translateY(4px)' }, '100%': { opacity: 1, transform: 'none' } },
        glow: { '0%': { backgroundColor: '#FFF4D6' }, '100%': { backgroundColor: 'transparent' } },
        dot: { '0%,80%,100%': { opacity: 0.25 }, '40%': { opacity: 1 } },
      },
      animation: {
        in: 'in .25s ease-out both',
        glow: 'glow 2.5s ease-out both',
        dot: 'dot 1.2s infinite',
      },
    },
  },
  plugins: [],
};
