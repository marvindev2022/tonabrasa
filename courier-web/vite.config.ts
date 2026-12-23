import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const required = ['VITE_API_URL', 'VITE_AUTH_URL', 'VITE_LOGIN_URL', 'VITE_STORE_ID'];
const missing = required.filter((name) => !process.env[name]);

if (process.env.NETLIFY && missing.length > 0) {
  throw new Error(`Missing environment variables: ${missing.join(', ')}`);
}

export default defineConfig({
  plugins: [react()],
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { host: true, port: 5176, strictPort: true, fs: { allow: ['..'] } },
});
