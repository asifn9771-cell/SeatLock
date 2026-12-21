export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F5F3EE',
        ink: '#1A1A1A',
        muted: '#6B6A63',
        line: '#D9D5CB',
        brand: { DEFAULT: '#9B1B1B', dark: '#7E1515', soft: '#F6E7E5' },
        ok: { DEFAULT: '#3F7A56', soft: '#F3F8F4' },
        warn: { DEFAULT: '#B9701F', soft: '#FFF8F0' }
      },
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'] },
      letterSpacing: { tightest: '-0.035em' }
    }
  },
  plugins: []
}
