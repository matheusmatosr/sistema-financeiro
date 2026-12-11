/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (name, steps) => Object.fromEntries(steps.map((s) => [s, v(`${name}-${s}`)]));

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      colors: {
        canvas: v('canvas'),
        surface: v('surface'),
        ink: '#0b1220',
        slate: scale('slate', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        brand: {
          ...scale('brand', [50, 100, 700]),
          400: '#6d8dfb',
          500: '#4f6ef7',
          600: '#3f5be6',
        },
        red: { ...scale('red', [50, 100, 200, 300, 700]), 400: '#f87171', 500: '#ef4444', 600: '#dc2626' },
        emerald: { ...scale('emerald', [50, 100, 200, 300, 700]), 400: '#34d399', 500: '#10b981', 600: '#059669' },
        amber: { ...scale('amber', [50, 100, 200, 400, 800, 900]), 500: '#f59e0b', 600: '#d97706' },
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': { from: { opacity: '0', transform: 'translateY(8px) scale(0.98)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        'fade-in': 'fade-in 150ms ease-out',
        'pop-in': 'pop-in 180ms ease-out',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(15 23 42 / 0.04), 0 4px 16px -4px rgb(15 23 42 / 0.08)',
        card: '0 1px 2px rgb(15 23 42 / 0.06), 0 10px 28px -14px rgb(15 23 42 / 0.22)',
        'card-dark': 'inset 0 1px 0 0 rgb(255 255 255 / 0.05), 0 10px 28px -14px rgb(0 0 0 / 0.7)',
      },
    },
  },
  plugins: [],
};
