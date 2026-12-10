import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0F172A',
        muted: '#475569',
        faint: '#64748B',
        mist: '#F3F5F9',
        line: '#DBE1EA',
        cobalt: { DEFAULT: '#2347C5', dark: '#1B3799', soft: '#E8EDFB' },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
export default config;
