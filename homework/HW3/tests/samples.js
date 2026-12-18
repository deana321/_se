// 額外的連線測試。只下載單音樣本到測試程序記憶體，不將音檔加入作品或網站。
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
const page = await browser.newPage()
await page.addInitScript(() => {
  const play = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.lastOffset = args[1]
    return play.apply(this, args)
  }
})
page.on('pageerror', console.error)
page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text()) })
const url = process.env.APP_URL ?? 'http://localhost:5173'
try {
  await page.goto(url)
  await page.waitForSelector('.note-hit')
  for (const mode of ['single', 'chords', 'melody']) {
    const single = mode === 'single'
    const instrument = single ? 'flute' : 'acoustic_grand_piano'
    const names = single ? ['C5', 'D5', 'E5'] : ['C4', 'E4', 'G4']
    const samples = await Promise.all(names.map(async name => {
      const response = await fetch(`https://gleitz.github.io/midi-js-soundfonts/MusyngKite/${instrument}-mp3/${name}.mp3`)
      assert.equal(response.status, 200)
      return Buffer.from(await response.arrayBuffer()).toString('base64')
    }))
    await page.click('#upload')
    await page.selectOption('#mode', mode)
    await page.fill('#recordBpm', '120')
    // 在瀏覽器裡將 MP3 混成帶 0.5 秒前導靜音的 44.1 kHz 雙聲道 WAV。
    await page.evaluate(async ({ samples, single }) => {
      const rate = 44100, count = rate * 2
      const ctx = new OfflineAudioContext(2, count, rate)
      for (const [i, bytes] of samples.entries()) {
        const source = ctx.createBufferSource()
        source.buffer = await ctx.decodeAudioData(Uint8Array.from(atob(bytes), c => c.charCodeAt(0)).buffer)
        source.connect(ctx.destination)
        source.start(0.5 + (single ? i / 2 : 0), 0, single ? 0.5 : 1.4)
      }
      const audio = await ctx.startRendering()
      const data = new DataView(new ArrayBuffer(44 + count * 4))
      function text(offset, str) { [...str].forEach((c, i) => data.setUint8(offset + i, c.charCodeAt(0))) }
      text(0, 'RIFF'); text(8, 'WAVEfmt '); text(36, 'data')
      for (const [offset, value] of [[4, count * 4 + 36], [16, 16], [24, rate], [28, rate * 4], [40, count * 4]]) data.setUint32(offset, value, true)
      for (const [offset, value] of [[20, 1], [22, 2], [32, 4], [34, 16]]) data.setUint16(offset, value, true)
      for (let ch = 0; ch < 2; ch++) {
        audio.getChannelData(ch).forEach((v, i) => data.setInt16(44 + i * 4 + ch * 2, v * 10000, true))
      }
      const transfer = new DataTransfer()
      transfer.items.add(new File([data], 'sample.wav', { type: 'audio/wav' }))
      document.querySelector('#file').files = transfer.files
    }, { samples, single })
    await page.click('#startAnalysis')
    await page.waitForFunction(() => !document.querySelector('#dialog').open || !document.querySelector('#analysisError').hidden, null, { timeout: 90000 })
    assert.equal(await page.evaluate(() => document.querySelector('#analysisError')?.textContent), '')
    const labels = await page.locator('.note-hit').evaluateAll(hits => hits.map(n => n.ariaLabel.split('，').at(-1)))
    console.log(mode, labels)
    if (single) {
      assert.deepEqual(labels, names)
      await page.click('[data-source=audio]')
      await page.click('#play')
      const offset = await page.evaluate(() => window.lastOffset)
      console.log('原音起點', offset)
      assert.ok(Math.abs(offset - 0.5) < 0.1)
      await page.click('[data-source=score]')
      await page.waitForSelector('.note-hit.active')
      await page.click('#play')
      // 確認作品檔內的錄音可以重新解碼，時間偏移也能往返。
      await page.click('#exchange')
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')])
      await page.reload()
      await page.click('#exchange')
      await page.setInputFiles('#importFile', await download.path())
      await page.waitForSelector('#dialog', { state: 'hidden', timeout: 5000 })
      await page.click('[data-source=audio]')
      await page.click('#play')
      assert.equal(await page.evaluate(() => window.lastOffset), offset)
      await page.click('#play')
    } else if (mode === 'chords') assert.ok(labels.includes(names.join('、')))
    else assert.ok(labels.includes('G4') && labels.every(label => !label.includes('、')))
  }
} finally {
  await browser.close()
}
