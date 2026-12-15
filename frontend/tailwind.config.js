export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        page: '#F7F7F8',
        surface: '#FFFFFF',
        border: '#E5E7EB',
        primary: {
          DEFAULT: '#1F2937',
          hover: '#111827',
        },
        secondary: '#5F6673',
        accent: {
          DEFAULT: '#4F46E5',
          hover: '#4338CA',
          soft: '#EEF2FF',
        },
        success: {
          DEFAULT: '#15803D',
          soft: '#ECFDF5',
          border: '#A7F3D0',
        },
        warning: {
          DEFAULT: '#B45309',
          soft: '#FFFBEB',
          border: '#FDE68A',
        },
        danger: {
          DEFAULT: '#B91C1C',
          hover: '#991B1B',
          soft: '#FEF2F2',
          border: '#FECACA',
        },
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(17, 24, 39, 0.04)',
      },
    },
  },
  plugins: [],
};
