/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        espresso: '#1a1210',
        cocoa: '#2d2320',
        walnut: '#4a3830',
        caramel: '#c8956c',
        honey: '#e8b88a',
        cream: '#faf5ef',
        linen: '#f3ece3',
        parchment: '#ede4d8',
        'warm-gray': '#9a8e84',
        'soft-brown': '#6b5d54',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        body: ['"DM Sans"', 'system-ui', '"Helvetica Neue"', 'Helvetica', 'Arial', '"Microsoft YaHei"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 24px rgba(26, 18, 16, 0.08)',
        'card-hover': '0 12px 40px rgba(26, 18, 16, 0.14)',
        floating: '0 24px 64px rgba(26, 18, 16, 0.16)',
        glow: '0 0 60px rgba(200, 149, 108, 0.15)',
        inner: 'inset 0 2px 4px rgba(26, 18, 16, 0.06)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
