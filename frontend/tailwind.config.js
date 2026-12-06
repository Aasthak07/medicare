/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        ink: 'var(--color-ink)',
        muted: 'var(--color-muted)',
        border: 'var(--color-border)',
        primary: 'var(--color-primary)',
        accent: 'var(--color-accent)',
        status: {
          ochre: 'var(--color-status-ochre)',
          'ochre-bg': 'var(--color-status-ochre-bg)',
          slate: 'var(--color-status-slate)',
          'slate-bg': 'var(--color-status-slate-bg)',
          brick: 'var(--color-status-brick)',
          'brick-bg': 'var(--color-status-brick-bg)',
          moss: 'var(--color-status-moss)',
          'moss-bg': 'var(--color-status-moss-bg)',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '6px',
        md: '6px',
        lg: '6px',
      },
      boxShadow: {
        none: 'none',
      },
    },
  },
  plugins: [],
};
