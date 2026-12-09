import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/predict': 'http://127.0.0.1:8000',
      '/generate-vr-world': 'http://127.0.0.1:8000',
      '/voice-transcribe': 'http://127.0.0.1:8000',
      '/patients': 'http://127.0.0.1:8000',
      '/reports': 'http://127.0.0.1:8000',
      '/emergency-exit': 'http://127.0.0.1:8000',
      '/active-environment': 'http://127.0.0.1:8000',
      '/set-environment': 'http://127.0.0.1:8000',
      '/environments': 'http://127.0.0.1:8000',
      '/upload-panorama': 'http://127.0.0.1:8000',
      '/custom-panorama': 'http://127.0.0.1:8000',
      '/upload-custom-photo': 'http://127.0.0.1:8000',
      '/upload-memory-audio': 'http://127.0.0.1:8000',
      '/toggle-memory-audio': 'http://127.0.0.1:8000',
      '/delete-memory-audio': 'http://127.0.0.1:8000',
      '/memory-audio': 'http://127.0.0.1:8000',
      '/session-log': 'http://127.0.0.1:8000',
      '/health': 'http://127.0.0.1:8000',
      '/static': 'http://127.0.0.1:8000',
      '/panoramas': 'http://127.0.0.1:8000',
      '/ws': { target: 'ws://127.0.0.1:8000', ws: true },
    }
  }
});
