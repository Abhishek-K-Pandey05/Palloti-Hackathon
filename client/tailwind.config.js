/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F1F5F9',
          100: '#E2E8F0',
          200: '#CBD5E1',
          600: '#334155',
          700: '#1E293B',
          800: '#142038',
          900: '#0F172A',
          950: '#090F1D',
        },
        electric: {
          50: '#EEF2F7',
          100: '#D9E2EC',
          400: '#274472',
          500: '#0F213D',
          600: '#162F54',
          700: '#0A172B',
        },
        skyaccent: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0284C7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
