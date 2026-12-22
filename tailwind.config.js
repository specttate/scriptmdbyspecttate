/** @type {import('tailwindcss').Config} */
const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        app: c('bg'),
        panel: c('surface'),
        raised: c('raised'),
        line: c('line'),
        'line-strong': c('line-strong'),
        content: c('text'),
        muted: c('text-2'),
        soft: c('text-3'),
        accent: c('accent'),
        'accent-ink': c('accent-ink'),
        lead: c('lead'),
        danger: c('danger'),
        ok: c('ok'),
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      keyframes: {
        rise: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
        sheet: { from: { opacity: 0, transform: 'translateY(24px)' }, to: { opacity: 1, transform: 'none' } },
        toast: { from: { opacity: 0, transform: 'translateX(16px)' }, to: { opacity: 1, transform: 'none' } },
        shimmer: { '0%': { opacity: 0.45 }, '50%': { opacity: 0.8 }, '100%': { opacity: 0.45 } },
      },
      animation: {
        rise: 'rise .28s cubic-bezier(.2,.7,.2,1) both',
        fade: 'fade .18s ease both',
        sheet: 'sheet .24s cubic-bezier(.2,.7,.2,1) both',
        toast: 'toast .24s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 1.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
