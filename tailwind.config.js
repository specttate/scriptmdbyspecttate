/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        app: 'var(--color-bg)',
        panel: 'var(--color-surface)',
        raised: 'var(--color-surface-raised)',
        line: 'var(--color-border)',
        'line-strong': 'var(--color-border-strong)',
        content: 'var(--color-text)',
        muted: 'var(--color-text-secondary)',
        soft: 'var(--color-text-muted)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 16px 40px rgba(0, 0, 0, 0.18)',
      },
    },
  },
  plugins: [],
};
