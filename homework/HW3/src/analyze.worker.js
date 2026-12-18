import { singleNotes, quantize } from './transcribe.js'

// 在背景執行，主畫面可以顯示進度，也能隨時終止辨識。
self.onmessage = async ({ data: { samples, mode, bpm } }) => {
  try {
    const report = progress => self.postMessage({ progress })
    const events = mode === 'single'
      ? singleNotes(samples, report)
      : await (await import('./polyphonic.js')).polyNotes(samples, report)
    self.postMessage({ result: quantize(events, bpm, mode) })
  } catch (error) {
    console.error(error)
    self.postMessage({ error: error.message.startsWith('沒有辨識到') ? error.message
      : '辨識失敗。請確認模型可載入，或改試較短的單音錄音。' })
  }
}
