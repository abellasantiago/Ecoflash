import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three.js pesa unos 550 KB (136 KB comprimido) y se carga aparte, después del texto.
    chunkSizeWarningLimit: 600,
  },
});
