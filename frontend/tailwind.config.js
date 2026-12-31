/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#3B36C4',
          dark: '#2F2AA3',
          deep: '#332CB0',
          soft: '#EEF0FF',
          tint: '#F4F5FF',
        },
        surface: {
          canvas: '#F6F7FC',
          card: '#FFFFFF',
          border: '#E5E7F0',
          divider: '#ECEEF5',
        },
        ink: {
          primary: '#16143A',
          body: '#334155',
          muted: '#64748B',
        },
        tone: {
          danger: '#BE123C',
          'danger-bg': '#FDF2F4',
          'danger-pill': '#FCE7EB',
          warn: '#92400E',
          'warn-bg': '#FEF9EB',
          'warn-pill': '#FEF3C7',
          safe: '#15803D',
          'safe-bg': '#ECFDF5',
          'safe-pill': '#DCFCE7',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Segoe UI Variable',
          'Segoe UI',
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
      boxShadow: {
        card: '0 1px 3px rgba(22, 20, 58, 0.05), 0 4px 12px rgba(22, 20, 58, 0.03)',
        banner: '0 6px 20px rgba(59, 54, 196, 0.16)',
      },
    },
  },
  plugins: [],
};
