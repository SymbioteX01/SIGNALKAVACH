/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        kavach: {
          obsidian: '#05070B',
          bg: '#080B12',
          panel: '#111827',
          'panel-soft': '#0C121E',
          border: '#1F2937',
          hairline: 'rgba(248, 250, 252, 0.16)',
          emerald: '#10B981',
          amber: '#F59E0B',
          danger: '#EF4444',
          muted: '#94A3B8',
          text: '#F8FAFC',
        },
      },
      fontFamily: {
        display: [
          'Segoe UI Variable Display',
          'Segoe UI',
          'Inter',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        sans: [
          'Segoe UI Variable',
          'Segoe UI',
          'Inter',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        mono: [
          'Cascadia Code',
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
};
