/** @type {import('tailwindcss').Config} */
// SR Collection — Mocha Brown & Light Taupe theme.
// Tokens keep their original names so every existing component inherits the new palette.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand palette
        mocha: '#4B3029',          // Main page background (canvas)
        taupe: '#D8C5B2',          // Light taupe: cards and content panels
        coffee: '#705044',         // Coffee brown: footer, alternative dark sections
        warm: '#C8B39F',           // Warm taupe: image frames, section bands
        caramel: '#A98269',        // Muted caramel: borders, accents, hover
        'caramel-deep': '#8F6B56', // Caramel for text/buttons needing contrast
        beige: '#E7D9CB',          // Soft highlight: inputs, notices, rows
        ivory: '#F3EAE0',          // Light text on dark backgrounds
        paper: '#E7D9CB',          // Legacy alias: now soft highlight (no white surfaces)

        // Legacy token names, remapped so every existing class follows the palette.
        ink: {
          50: '#E7D9CB', 100: '#E7D9CB', 200: '#D8C5B2', 300: '#C8B39F',
          400: '#5A3E33', 500: '#4F3830', 600: '#4B3029', 700: '#4B3029',
          800: '#4B3029', 900: '#4B3029', 950: '#4B3029',
        },
        gold: {
          50: '#E7D9CB', 100: '#E7D9CB', 200: '#D8C5B2', 300: '#C8B39F',
          400: '#C4A38C', 500: '#A98269', 600: '#8F6B56', 700: '#664737',
          800: '#664737', 900: '#533A2E', 950: '#3B2820',
        },
        cream: '#C8B39F',
        sand: '#D8C5B2',
        wine: {
          100: '#EBD5CC', 500: '#A98269', 600: '#8F6B56', 700: '#705044', 800: '#4B3029',
        },
        sage: {
          100: '#E7D9CB', 500: '#A98269', 600: '#8F6B56', 700: '#705044',
        },
        success: { 100: '#CDDCC9', 600: '#2E6B3E' },
        warning: { 100: '#E9D3A6', 600: '#8A5A12' },
        error: { 100: '#EBCBC6', 600: '#A8393A' },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      letterSpacing: {
        widest2: '0.25em',
      },
      maxWidth: {
        '8xl': '88rem',
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(75, 48, 41, 0.22)',
      },
    },
  },
  plugins: [],
};
