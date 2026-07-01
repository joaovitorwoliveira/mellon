import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const docsDir = fileURLToPath(new URL('../../docs', import.meta.url));

function watchDocs(): Plugin {
  return {
    name: 'watch-docs',
    configureServer(server) {
      server.watcher.add(docsDir);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), watchDocs()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@docs': docsDir,
    },
  },
  server: {
    fs: {
      allow: [repoRoot],
    },
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true,
      },
    },
  },
});
