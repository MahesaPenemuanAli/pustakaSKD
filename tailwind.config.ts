import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          50: '#FBFBF9',
          100: '#F6F5F1',
          200: '#ECEAE3',
          300: '#DDD9CE',
        },
        ink: {
          950: '#111214',
          900: '#18191C',
          800: '#27292E',
          700: '#3D4047',
          600: '#50545E',
          500: '#646873',
          400: '#8A8F9C',
          300: '#B0B5C0',
        },
        garuda: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          600: '#B91C1C',
          700: '#991B1B',
          800: '#7F1D1D',
          900: '#651616',
        },
        emerald: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          700: '#15803D',
          800: '#166534',
          950: '#052E16',
        },
        ochre: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          700: '#B45309',
          800: '#92400E',
        },
      },
    },
  },
  plugins: [],
};

export default config;
