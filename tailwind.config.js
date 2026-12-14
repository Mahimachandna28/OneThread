/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: v('paper'),
        card: v('card'),
        ink: v('ink'),
        muted: v('muted'),
        line: v('line'),
        cream: v('cream'),
        bubble: v('bubble'),
        side: '#17171B',
        gold: { DEFAULT: '#C9A063', deep: v('gold-deep'), soft: v('gold-soft') },
        sage: { DEFAULT: '#3F7A5F', soft: v('sage-soft'), deep: v('sage-deep') },
        clay: { DEFAULT: v('clay'), soft: v('clay-soft') },
      },
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: { soft: '0 1px 2px rgb(0 0 0 / 0.03), 0 6px 20px -8px rgb(60 40 10 / 0.12)' },
      keyframes: {
        in: { '0%': { opacity: 0, transform: 'translateY(4px)' }, '100%': { opacity: 1, transform: 'none' } },
        glow: { '0%': { backgroundColor: 'rgb(201 160 99 / 0.28)' }, '100%': { backgroundColor: 'transparent' } },
        dot: { '0%,80%,100%': { opacity: 0.25 }, '40%': { opacity: 1 } },
      },
      animation: { in: 'in .25s ease-out both', glow: 'glow 2.5s ease-out both', dot: 'dot 1.2s infinite' },
    },
  },
  plugins: [],
};
