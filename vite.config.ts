import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { saathiChat } from './server/chat';

// `npm run build:single` produces one self-contained HTML file (dist-single/index.html)
// that runs offline — handy as a backup for the live presentation. The AI chat needs
// the dev or preview server; without it, Saathi falls back to its built-in answers.
export default defineConfig(({ mode }) => {
  // Make ANTHROPIC_* values from .env / .env.local visible to the chat route (server side only).
  const env = loadEnv(mode, process.cwd(), 'ANTHROPIC_');
  for (const [k, v] of Object.entries(env)) if (!process.env[k]) process.env[k] = v;
  return {
    plugins: mode === 'single' ? [react(), viteSingleFile()] : [react(), saathiChat()],
    build: { chunkSizeWarningLimit: 1500, outDir: mode === 'single' ? 'dist-single' : 'dist' },
    server: { port: 5173, host: true },
  };
});
