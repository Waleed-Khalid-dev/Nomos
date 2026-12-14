/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Outfit"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        phoenix: {
          cream: '#FDF5EE',
          ivory: '#FFFBF7',
          navy: '#0B1628',
          navyDeep: '#070E1C',
          navyCard: '#101D33',
          coral: '#F27462',
          coralLight: '#F58A6E',
          coralDark: '#E2574C',
          border: '#F0DFD3',
          ink: '#141D2E',
        },
      },
      boxShadow: {
        phoenix: '0 4px 20px -4px rgba(11, 22, 40, 0.06), 0 1px 3px rgba(11, 22, 40, 0.04)',
        coral: '0 8px 22px -6px rgba(242, 116, 98, 0.48)',
      },
    },
  },
  plugins: [],
};
