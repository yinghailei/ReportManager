import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    // TODO(后端接入 Step1)：联调后端时取消注释，避免跨域（CORS）
    // proxy: {
    //   '/api': {
    //     target: 'http://127.0.0.1:8080', // 改为后端实际地址
    //     changeOrigin: true,
    //     // 若后端接口路径本身不含 /api 前缀，取消下一行注释
    //     // rewrite: (path) => path.replace(/^\/api/, ''),
    //   },
    // },
  },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/echarts') || id.includes('node_modules/zrender')) {
            return 'echarts'
          }
          if (id.includes('node_modules/element-plus')) {
            return 'element-plus'
          }
          if (id.includes('node_modules/xlsx') || id.includes('node_modules/exceljs')) {
            return 'excel'
          }
          return undefined
        },
      },
    },
  },
})
