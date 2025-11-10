import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    './utils/**/*.{ts,tsx}',
    './store/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        ocean: {
          50: '#f1f9ff',
          100: '#e2f2ff',
          200: '#b7e1ff',
          300: '#7fc9ff',
          400: '#3ea9ff',
          500: '#0c8ef5',
          600: '#006cd1',
          700: '#0054a9',
          800: '#044786',
          900: '#0a3d6e'
        }
      },
      boxShadow: {
        card: '0 20px 45px -20px rgba(8, 47, 73, 0.45)'
      }
    }
  },
  plugins: []
};

export default config;
