// 只有選擇鋼琴、吉他或混音時才下載模型，權重也跟網頁一起部署。
import * as tf from '@tensorflow/tfjs'
import { BasicPitch, outputToNotesPoly, noteFramesToTime } from '@spotify/basic-pitch'
import modelURL from '@spotify/basic-pitch/model/model.json?url'
import weightsURL from '@spotify/basic-pitch/model/group1-shard1of1.bin?url'

export async function polyNotes(samples, progress) {
  // TF.js 3 的 WebGL 輪詢會呼叫 window.setTimeout，Worker 沒有 window。
  // 指定 CPU 讓桌面、手機與無 GPU 的瀏覽器都能在背景完成推論。
  await tf.setBackend('cpu')
  await tf.ready()
  const [config, weightData] = await Promise.all([
    fetch(modelURL).then(r => r.json()), fetch(weightsURL).then(r => r.arrayBuffer()),
  ])
  const model = await tf.loadGraphModel(tf.io.fromMemory({
    modelTopology: config.modelTopology, weightSpecs: config.weightsManifest[0].weights, weightData,
  }))
  const detector = new BasicPitch(Promise.resolve(model))
  // 分段釋放模型產生的中間張量，避免長音檔佔用過多手機記憶體。
  const chunkSize = 22050 * 20
  const events = []
  for (let start = 0; start < samples.length; start += chunkSize) {
    const chunk = samples.subarray(start, start + chunkSize)
    const frames = [], onsets = []
    tf.engine().startScope()
    try {
      await detector.evaluateModel(chunk, (f, o) => {
        frames.push(...f)
        onsets.push(...o)
      }, ratio => progress((start + ratio * chunk.length) / samples.length))
    } finally {
      tf.engine().endScope()
    }
    if (frames.length < 8) continue
    // 避免把鋼琴起音後短暫、較弱的泛音當成額外的高八度。
    const detected = outputToNotesPoly(frames, onsets, 0.5, 0.35, 8)
    for (const note of noteFramesToTime(detected)) {
      const time = start / 22050 + note.startTimeSeconds
      events.push({ start: time, end: time + note.durationSeconds, pitch: note.pitchMidi, weight: note.amplitude })
    }
  }
  model.dispose()
  return events
}
