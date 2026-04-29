import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist',
    minify: 'terser',
    sourcemap: false,         // nunca expor sourcemaps em produção
    rollupOptions: {
      output: {
        // Nomes com hash — impossível prever o nome dos chunks
        chunkFileNames:  'assets/[hash].js',
        entryFileNames:  'assets/[hash].js',
        assetFileNames:  'assets/[hash][extname]',
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore']
        }
      }
    },
    terserOptions: {
      compress: {
        drop_console: true,   // remove todos os console.log em produção
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.debug', 'console.info']
      },
      mangle: { toplevel: true }
    }
  },
  envPrefix: 'VITE_'          // apenas variáveis prefixadas com VITE_ são expostas
});
