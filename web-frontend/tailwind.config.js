/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#ffffff',
        ink: '#000000',
        chip: '#efefef',
        hover: '#e2e2e2',
        body: '#4b4b4b',
        muted: '#afafaf',
      },
      fontFamily: {
        display: ['Inter', 'system-ui', '"Helvetica Neue"', 'Helvetica', 'Arial', '"Microsoft YaHei"', 'sans-serif'],
        body: ['system-ui', '"Helvetica Neue"', 'Helvetica', 'Arial', '"Microsoft YaHei"', 'sans-serif'],
      },
      boxShadow: {
        card: 'rgba(0, 0, 0, 0.12) 0px 4px 16px 0px',
        floating: 'rgba(0, 0, 0, 0.16) 0px 2px 8px 0px',
      },
    },
  },
  plugins: [],
}
