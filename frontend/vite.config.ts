import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// 開発サーバーは自分のPC（127.0.0.1）だけで待ち受け、/api を Spring Boot へ中継する。
// 中継するので、バックエンド側の CORS 設定は要らない（N-10）。
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
  preview: {
    host: '127.0.0.1',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
})
