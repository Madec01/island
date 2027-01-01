import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    rollupOptions: { input: ['index.html', 'tv.html', 'receiver.html', 'lab.html'] },
  },
})
