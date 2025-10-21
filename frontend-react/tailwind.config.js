/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          blue: '#3b82f6',
          dark: '#1e40af',
        },
        accent: {
          green: '#10b981',
          purple: '#8b5cf6',
        },
        danger: {
          red: '#ef4444',
        },
        warning: {
          amber: '#f59e0b',
        },
        status: {
          normal: '#10b981',
          warning: '#f59e0b',
          critical: '#ef4444',
        },
        gray: {
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
          500: '#6b7280',
          600: '#4b5563',
          700: '#374151',
          800: '#1f2937',
          900: '#111827',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
