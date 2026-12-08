/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Light/dark follows the system setting (prefers-color-scheme).
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        // Gourney palette (Figma "CI" frame + variables used in the frames).
        whiteout: '#FBFBFB', // light background / card
        nordic: '#003344', // Nordic Noir: main text (light)
        feather: '#102329', // dark background / card
        frog: '#BEC187', // Kiss a Frog: buttons, links
        tealkiss: '#4A6E62', // Teal Kiss
        darkside: '#004444', // Dark Side
        ulthuan: '#C7E0D9', // Ulthuan Grey: dark-mode lines and placeholders
        teal: '#008080',
        sugar: '#F2E2A4', // Sugar Cookie
        mushroom: '#B49753',
        salmon: '#EFCCBF', // Salmon Tint
        crimson: '#9D3A3A', // Pale Crimson
        orchid: '#E5E999', // Orchid Hue
        lavender: '#C7BAD5', // Lavender Pillow
        lilac: '#E7E1ED', // Homeopathic Lavender
        // Not in the Figma palette: error text/borders (WCAG AA on the card colours).
        error: '#B3261E',
        'error-dark': '#F2A99E',
      },
      fontFamily: {
        // Figtree for UI text, Comfortaa for headings (Figma "Font").
        sans: ['Figtree', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Comfortaa', 'ui-rounded', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        field: '18.418px', // inputs and buttons
        card: '35px',
      },
      // Sign-up feature cards drift slowly "on water". Animates the separate
      // `translate` / `rotate` properties so each card's own tilt (in
      // `transform`) is kept. Safari 14.1+.
      keyframes: {
        float: {
          '0%, 100%': { translate: '0 0', rotate: '0deg' },
          '25%': { translate: '4px -6px', rotate: '0.6deg' },
          '50%': { translate: '-2px -10px', rotate: '-0.3deg' },
          '75%': { translate: '-5px -4px', rotate: '0.4deg' },
        },
      },
      animation: {
        float: 'float 10s ease-in-out infinite',
      },
      boxShadow: {
        card: '0px 0px 40px 15px rgba(0,51,68,0.03)',
        panel: '0px 0px 30px 0px rgba(0,51,68,0.15)',
        'panel-dark': '0px 0px 30px 0px rgba(199,224,217,0.05)',
      },
    },
  },
  plugins: [],
}
