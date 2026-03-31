/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#0C0B0A',
        surface: '#1A1917',
        elevated: '#242220',
        accent: '#D4622A',
        'accent-light': '#E8845A',
        'text-primary': '#F5F1EC',
        'text-secondary': '#8A8680',
        border: '#2E2C29',
      },
      fontFamily: {
        fraunces: ['Fraunces_400Regular'],
        'fraunces-bold': ['Fraunces_700Bold'],
        'fraunces-italic': ['Fraunces_400Regular_Italic'],
        figtree: ['Figtree_400Regular'],
        'figtree-medium': ['Figtree_500Medium'],
        'figtree-semibold': ['Figtree_600SemiBold'],
        'figtree-bold': ['Figtree_700Bold'],
      },
    },
  },
  plugins: [],
};
