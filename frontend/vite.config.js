import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/predict': 'http://127.0.0.1:8000',
      '/active-environment': 'http://127.0.0.1:8000',
      '/set-environment': 'http://127.0.0.1:8000',
      '/environments': 'http://127.0.0.1:8000',
      '/upload-custom-photo': 'http://127.0.0.1:8000',
      '/upload-memory-audio': 'http://127.0.0.1:8000',
      '/toggle-memory-audio': 'http://127.0.0.1:8000',
      '/delete-memory-audio': 'http://127.0.0.1:8000',
      '/memory-audio': 'http://127.0.0.1:8000',
      '/session-log': 'http://127.0.0.1:8000',
      '/health': 'http://127.0.0.1:8000',
      '/static': 'http://127.0.0.1:8000',
    }
  }
});
