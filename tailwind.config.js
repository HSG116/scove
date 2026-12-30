/** SCOVE Crimson Cyber-HUD Theme */
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './types.ts',
    './components/**/*.{tsx,ts}',
    './utils/**/*.ts',
    './services/**/*.ts',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Outfit"', '"Tajawal"', 'sans-serif'],
        heading: ['"Cairo"', '"Outfit"', '"Tajawal"', 'sans-serif'],
        arabic: ['"Tajawal"', '"Cairo"', 'sans-serif'],
        cairo: ['"Cairo"', '"Tajawal"', 'sans-serif'],
        gaming: ['"Bangers"', 'cursive'],
      },
      colors: {
        kick: { DEFAULT: '#53FC18', dark: '#144D06', glow: 'rgba(83,252,24,0.35)' },
        neon: { DEFAULT: '#FF1E42', dim: '#7A091B' },
        emeraldx: { DEFAULT: '#FF1E42', deep: '#120306', glow: 'rgba(255,30,66,0.35)' },
        storm: { DEFAULT: '#FF1E42', bright: '#FF6B81', deep: '#140307', glow: 'rgba(255,30,66,0.38)' },
        accent: { blue: '#FF1E42', deep: '#140307', sky: '#FF4D6A', navy: '#420611', ice: '#FF8599' },
        ink: { 950: '#050508', 900: '#08080D', 800: '#0D0D14', 700: '#151520' },
        ice: { light: '#FFE4E8', DEFAULT: '#FF1E42', dark: '#420611' }
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.9s cubic-bezier(0.16,1,0.3,1) forwards',
        'fade-in': 'fadeIn 1s ease forwards',
        'slide-down': 'slideDown 0.5s cubic-bezier(0.16,1,0.3,1) forwards',
        'gradient-x': 'gradientX 6s ease infinite',
        'charge': 'charge 0.6s cubic-bezier(0.4,0,0.2,1) forwards',
        'shine-periodic': 'shinePeriodic 8.5s cubic-bezier(0.4,0,0.2,1) infinite',
        'float': 'floatY 9s ease-in-out infinite',
        'float-soft': 'floatSoft 7s ease-in-out infinite',
        'pulse-ice': 'pulseIce 3.6s ease-in-out infinite',
        'pulse-slow': 'pulse 4.5s cubic-bezier(0.4,0,0.6,1) infinite',
        'marquee': 'marqueeCitadel 55s linear infinite',
        'marquee-rev': 'marqueeRev 60s linear infinite',
        'aurora': 'aurora 24s ease-in-out infinite alternate',
        'glitch': 'glitchFx 0.5s steps(2) infinite',
        'tick': 'tickGlow 2.6s ease-in-out infinite',
        'ring-orbit': 'spin 14s linear infinite',
        'ember-rise': 'emberRise 12s linear infinite',
        'halo-spin': 'spin 30s linear infinite',
      },
      keyframes: {
        fadeInUp: { '0%': { opacity: '0', transform: 'translateY(24px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideDown: { '0%': { opacity: '0', transform: 'translateY(-12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        gradientX: { '0%,100%': { 'background-position': '0% 50%' }, '50%': { 'background-position': '100% 50%' } },
        charge: { '0%': { width: '0%', opacity: '1' }, '100%': { width: '100%', opacity: '0' } },
        shinePeriodic: { '0%': { transform: 'translateX(-170%) skewX(-18deg)', opacity: '0' }, '8%': { opacity: '0.6' }, '24%': { transform: 'translateX(170%) skewX(-18deg)', opacity: '0' }, '100%': { transform: 'translateX(170%) skewX(-18deg)', opacity: '0' } },
        floatY: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        floatSoft: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        pulseIce: { '0%,100%': { opacity: '1', filter: 'drop-shadow(0 0 4px rgba(255,30,66,0.7))' }, '50%': { opacity: '0.8', filter: 'drop-shadow(0 0 14px rgba(255,30,66,0.7))' } },
        marqueeCitadel: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        marqueeRev: { from: { transform: 'translateX(-50%)' }, to: { transform: 'translateX(0)' } },
        aurora: { '0%': { transform: 'translate(-4%, -1%) scale(1)', opacity: '0.6' }, '50%': { transform: 'translate(3%, 2%) scale(1.05)', opacity: '0.9' }, '100%': { transform: 'translate(-2%, 3%) scale(1.02)', opacity: '0.75' } },
        glitchFx: { '0%': { transform: 'translate(0)' }, '25%': { transform: 'translate(-1px,1px)' }, '50%': { transform: 'translate(1px,-1px)' }, '75%': { transform: 'translate(-1px,-1px)' }, '100%': { transform: 'translate(0)' } },
        tickGlow: { '0%,100%': { boxShadow: '0 0 0 0 rgba(255,30,66,0.35)' }, '50%': { boxShadow: '0 0 0 8px rgba(255,30,66,0)' } },
        emberRise: { '0%': { transform: 'translateY(0)', opacity: '0' }, '12%': { opacity: '0.8' }, '100%': { transform: 'translateY(-110vh)', opacity: '0' } },
      }
    }
  },
  plugins: [],
};
