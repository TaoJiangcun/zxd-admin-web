/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9ebff',
          500: '#1677ff',
          600: '#0f62d6',
          700: '#0d4ead',
        },
      },
      boxShadow: {
        panel: '0 8px 24px rgba(31, 35, 41, 0.06)',
      },
    },
  },
  corePlugins: {
    preflight: false,
  },
  plugins: [],
};
