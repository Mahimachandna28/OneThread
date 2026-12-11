import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:single` produces one self-contained HTML file (dist-single/index.html)
// that runs offline — handy as a backup for the live presentation.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react()],
  build: { chunkSizeWarningLimit: 1500, outDir: mode === 'single' ? 'dist-single' : 'dist' },
  server: { port: 5173, host: true },
}));
