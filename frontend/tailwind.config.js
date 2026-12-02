export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { 50: '#eff6ff', 100: '#dbeafe', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8', 900: '#1e3a8a' },
        courier: { 50: '#fdf4ff', 100: '#fae8ff', 500: '#a855f7', 600: '#9333ea' }
      }
    }
  },
  plugins: []
}
