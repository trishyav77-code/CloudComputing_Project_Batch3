/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#080B12',
        surface: '#0D121C',
        card: '#111827',
        emeraldAccent: '#10B981',
        cyanAccent: '#22D3EE',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 25px -5px rgba(16, 185, 129, 0.25)',
        'glow-cyan': '0 0 25px -5px rgba(34, 211, 238, 0.25)',
      },
    },
  },
  plugins: [],
};
