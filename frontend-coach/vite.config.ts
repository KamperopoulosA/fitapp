import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), {
    name: 'offline-shell-manifest',
    generateBundle(_, bundle) {
      this.emitFile({ type: 'asset', fileName: 'shell-assets.json', source: JSON.stringify(Object.keys(bundle).filter(name => /\.(js|css)$/.test(name)).map(name => `/${name}`)) });
    },
  }],
  server: {
    proxy: {
      '/api': 'http://localhost:8081',
    },
  },
});
