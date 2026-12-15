/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        papel: '#F4EDE0',
        creme: '#FBF7EF',
        tinta: '#1C1A17',
        tomate: '#E2462B',
        mostarda: '#F2B33D',
        manjericao: '#2F6B4F',
        carvao: '#151412',
        grafite: '#24221F',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Instrument Sans"', 'ui-sans-serif', 'sans-serif'],
        mono: ['"DM Mono"', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        sobe: { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'none' } },
        chega: { '0%': { transform: 'translateY(-16px) rotate(-1.5deg)', opacity: 0 }, '100%': { transform: 'none', opacity: 1 } },
      },
      animation: {
        sobe: 'sobe .45s cubic-bezier(.2,.7,.2,1) both',
        chega: 'chega .5s cubic-bezier(.2,.9,.3,1.2) both',
      },
    },
  },
  plugins: [],
};
