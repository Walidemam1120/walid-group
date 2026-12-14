import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7f3',
          100: '#d6ece2',
          300: '#7dc4a8',
          500: '#12886a',
          600: '#0f7359',
          700: '#0e5b47',
          900: '#0a3a2d',
        },
        accent: { 100: '#fdf0d5', 300: '#f7c860', 500: '#e8a01c', 700: '#a86c05' },
        ink: { 900: '#141b1a', 700: '#33403d', 500: '#5d6b67', 300: '#9aa5a1' },
        paper: '#f6f7f5',
        danger: '#b42318',
      },
      fontFamily: { sans: ['system-ui', '-apple-system', 'Segoe UI', 'Noto Sans Arabic', 'Tahoma', 'sans-serif'] },
      borderRadius: { xl2: '1.25rem' },
    },
  },
  plugins: [],
} satisfies Config;
