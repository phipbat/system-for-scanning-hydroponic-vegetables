/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // ฟอนต์เดียวกับแอปมือถือ
        sans: ['"IBM Plex Sans Thai"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // พาเลตต์เดียวกับ mobile_app/src/styles/theme.ts
        brand: {
          50:  '#E8F5E9',
          100: '#C8E6C9',
          200: '#A5D6A7',
          400: '#66BB6A',
          500: '#2E7D32',
          600: '#276B2A',
          700: '#1B5E20',
          900: '#0F3D13',
        },
        ink: '#1A1A2E',
        muted: '#6C757D',
        danger: '#D32F2F',
        warn: '#ED6C02',
      },
      borderRadius: {
        card: '20px',
      },
    },
  },
  plugins: [],
};
