/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F8F6EF',
        ink: '#101514',
        mineral: '#D8E6E1',
        fern: '#3F7D58',
        signal: '#E04F3A',
        steel: '#44615B',
      },
      fontFamily: {
        display: ['"Instrument Serif"', '"Noto Serif SC"', '"Songti SC"', 'serif'],
        body: ['"IBM Plex Sans"', '"Noto Sans SC"', '"Microsoft YaHei"', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 24px 70px rgb(16 21 20 / 0.16)',
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scan: {
          '0%, 100%': { transform: 'translateY(-18%)' },
          '50%': { transform: 'translateY(118%)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        rise: 'rise 700ms ease-out both',
        scan: 'scan 5s ease-in-out infinite',
        ticker: 'ticker 22s linear infinite',
      },
    },
  },
  plugins: [],
}
