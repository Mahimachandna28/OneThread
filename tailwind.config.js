/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#102B42', 2: '#183B53', 3: '#24506F' },
        accent: { DEFAULT: '#83D66C', soft: '#E7F6E1' },
        forest: { DEFAULT: '#246443', soft: '#E3EFE8' },
        canvas: '#F4F6F8',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,43,66,0.04), 0 4px 16px -4px rgba(16,43,66,0.08)',
        lift: '0 8px 30px -8px rgba(16,43,66,0.25)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(6px)' }, '100%': { opacity: 1, transform: 'none' } },
        pop: { '0%': { opacity: 0, transform: 'scale(.97)' }, '100%': { opacity: 1, transform: 'none' } },
        fall: { '0%': { transform: 'translateY(0) rotate(0)', opacity: 1 }, '100%': { transform: 'translateY(105vh) rotate(720deg)', opacity: 0.6 } },
        slideIn: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'none' } },
        shake: { '0%,100%': { transform: 'none' }, '25%': { transform: 'translateX(-6px)' }, '75%': { transform: 'translateX(6px)' } },
        draw: { '0%': { strokeDashoffset: 300 }, '60%,100%': { strokeDashoffset: 0 } },
        pulseDot: { '0%': { boxShadow: '0 0 0 0 rgba(131,214,108,.7)' }, '100%': { boxShadow: '0 0 0 8px rgba(131,214,108,0)' } },
      },
      animation: { fadeUp: 'fadeUp .3s ease-out both', pop: 'pop .18s ease-out both', fall: 'fall 2.2s ease-in forwards', slideIn: 'slideIn .3s cubic-bezier(.2,.8,.2,1) both', shake: 'shake .35s ease-in-out 2', draw: 'draw 3.5s ease-in-out infinite alternate', pulseDot: 'pulseDot 1.6s ease-out infinite' },
    },
  },
  plugins: [],
};
