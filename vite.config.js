import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas: el sitio funciona en la raíz de un dominio o en una carpeta, como en GitHub Pages.
  base: './',
  build: {
    // three.js pesa unos 550 KB (136 KB comprimido) y se carga aparte, después del texto.
    chunkSizeWarningLimit: 600,
  },
});
