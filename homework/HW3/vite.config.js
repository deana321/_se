import { defineConfig } from 'vite'

// 使用相對路徑，dist 可以放在網域下的子目錄。
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  // 預先打包延遲載入的相依套件，避免第一次辨識或匯入樂譜時觸發整頁重載。
  optimizeDeps: { include: ['@tensorflow/tfjs', '@spotify/basic-pitch', 'midi-file', 'fflate'] },
})
