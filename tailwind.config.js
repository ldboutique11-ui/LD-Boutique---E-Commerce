/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FBF7F2', cream: '#F4ECE3', ink: '#1F1A17', muted: '#6B625C',
        brand: { DEFAULT: '#7A1F3D', dark: '#5C1630', light: '#F6E7EC' },
        gold: { DEFAULT: '#B8893B', light: '#F3E7D1' },
        line: '#E8DFD5',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } },
      },
      animation: { marquee: 'marquee 40s linear infinite', fadeUp: 'fadeUp .5s ease both' },
    },
  },
  plugins: [],
};
