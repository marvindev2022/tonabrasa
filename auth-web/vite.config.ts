import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const auth = 'http://localhost:3001';

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5175, strictPort: true, proxy: { '/login': auth, '/register': auth, '/password': auth } },
});
