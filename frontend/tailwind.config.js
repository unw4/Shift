/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'Menlo', 'monospace'],
      },
      colors: {
        surface:        '#111111',
        'surface-raised': '#1a1a1a',
        'surface-hover':  '#222222',
        'border-subtle':  '#2a2a2a',
        'border-mid':     '#333333',
        'text-primary':   '#e5e5e5',
        'text-secondary': '#999999',
        'text-muted':     '#555555',
        'status-up':      '#2dd4a8',
        'status-warn':    '#F5C518',
        'status-down':    '#e5534b',
      },
      animation: {
        'blink': 'blink 1.2s step-end infinite',
        'fade-in': 'fadeIn 0.2s ease-out',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(-4px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
