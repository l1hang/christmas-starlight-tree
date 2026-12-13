import { defineConfig } from 'vite';

// 使用相对路径 './'，同时兼容 EdgeOne Pages、ESA Pages、Cloudflare Pages 与 GitHub Pages 子路径部署
export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173
  },
  build: {
    target: 'es2018',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  }
});
