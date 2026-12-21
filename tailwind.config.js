/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'library-cobalt': 'var(--color-library-cobalt)',
        'cobalt-deep': 'var(--color-cobalt-deep)',
        'cobalt-wash': 'var(--color-cobalt-wash)',
        'catalog-white': 'var(--color-catalog-white)',
        'shelf-tint': 'var(--color-shelf-tint)',
        'cover-well': 'var(--color-cover-well)',
        'catalog-ink': 'var(--color-catalog-ink)',
        'reading-slate': 'var(--color-reading-slate)',
        'catalog-rule': 'var(--color-catalog-rule)',
        'input-edge': 'var(--color-input-edge)',
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Merriweather"', 'Georgia', 'serif'],
      },
      boxShadow: {
        resting: '0 1px 2px rgba(17, 24, 39, 0.05)',
        lift: '0 10px 24px -8px rgba(17, 24, 39, 0.12)',
        overlay: '0 20px 40px -12px rgba(17, 24, 39, 0.20)',
      },
      animation: {
        'fade-in': 'fadeIn 0.35s ease-out forwards',
        'slide-up': 'slideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scale-in': 'scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        }
      }
    },
  },
  plugins: [],
}
