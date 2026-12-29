/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#04070D',
          900: '#060A12',
          850: '#0A101C',
          800: '#0E1626',
          750: '#131E33',
          700: '#1A2842',
        },
        hud: {
          border: '#1D2D47',
          cyan: '#22D3EE',
          emerald: '#34D399',
          amber: '#F59E0B',
          rose: '#F43F5E',
          indigo: '#818CF8',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 22s linear infinite',
        'spin-reverse': 'spin 16s linear infinite reverse',
        'scan': 'scan 5s linear infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
      },
      boxShadow: {
        'hud-cyan': '0 0 24px -6px rgba(34, 211, 238, 0.35)',
        'hud-rose': '0 0 28px -6px rgba(244, 63, 94, 0.45)',
        'hud-emerald': '0 0 24px -6px rgba(52, 211, 153, 0.3)',
        'hud-indigo': '0 0 24px -6px rgba(129, 140, 248, 0.35)',
      },
    },
  },
  plugins: [],
};
