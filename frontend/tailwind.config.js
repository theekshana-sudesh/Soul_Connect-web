/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'soft-teal': '#4FB3A5',
        'teal-deep': '#006A60',
        'teal-tint': '#E7F3F0',
        'warm-lavender': '#8E8CD8',
        'lavender-deep': '#58569E',
        'lavender-tint': '#F2EFFF',
        surface: '#FAF8F5',
        'on-surface': '#2D3748',
        'surface-card': '#FFFFFF',
        'surface-subtle': '#F2F0ED',
        'on-surface-muted': '#55615E',
        'outline-variant': '#D9E5E1',
        'alert-amber': '#F4B860',
        'alert-amber-tint': '#FFEEDC',
        'crisis-coral': '#E57373',
        'crisis-deep': '#A03E40',
        'crisis-tint': '#FFEDEB',
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '12px',
        lg: '16px',
        xl: '24px',
      },
      fontFamily: {
        display: ['"Nunito"', 'sans-serif'],
        body: ['"Lato"', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px rgba(45, 55, 72, 0.06)',
      },
    },
  },
  plugins: [],
};
