import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        legal: { navy: '#12324a', blue: '#1687c5', pale: '#eff9fe', border: '#dceff7' }
      },
      boxShadow: { soft: '0 12px 32px rgba(18, 50, 74, 0.08)' }
    }
  },
  plugins: []
};
export default config;
