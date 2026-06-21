/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        sk: {
          shu: '#E74C3C',
          wei: '#2C3E50',
          wu: '#27AE60',
          qunxiong: '#8E44AD',
          yuanshao: '#F39C12',
          gongsun: '#16A085',
          liuzhang: '#D35400',
          bg: '#1B1B1F',
          panel: '#26262D',
          card: '#2F2F38',
          border: '#3A3A45',
          text: '#E6E6EA',
          muted: '#9A9AA8',
          gold: '#F1C40F',
        },
      },
      fontFamily: {
        kai: ['"STKaiti"', '"KaiTi"', '"STZhongsong"', 'serif'],
        sans: ['"PingFang SC"', '"Source Han Sans CN"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
