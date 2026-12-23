import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const auth = 'http://localhost:3001';

if (process.env.NETLIFY && !(process.env.VITE_AUTH_URL && process.env.VITE_STORE_URL)) {
  throw new Error('VITE_AUTH_URL and VITE_STORE_URL are required');
}

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5175, strictPort: true, proxy: { '/login': auth, '/register': auth, '/password': auth } },
});
