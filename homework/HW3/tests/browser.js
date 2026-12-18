import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { strToU8, zipSync } from 'fflate'
import { newSong } from '../src/music.js'

const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
const url = process.env.APP_URL ?? 'http://localhost:5173'
const errors = []

async function open(mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    isMobile: mobile, hasTouch: mobile,
  })
  page.setDefaultTimeout(20000)
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(url)
  await page.waitForSelector('.note-hit')
  return page
}

async function loadUnison(page) {
  const notes = [78, 76, 74, 73].map(pitch => ({ pitches: [pitch], ticks: 4 }))
  notes.push({ pitches: [74], ticks: 16 })
  const song = newSong('齊奏', notes, 'D')
  await page.click('#upload')
  await page.setInputFiles('#importFile', { name: '齊奏.muyin.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, song })) })
  await page.waitForSelector('#dialog', { state: 'hidden' })
  assert.equal(await page.textContent('#title'), '齊奏')
  return notes.length
}

async function seek(page, tick) {
  await page.locator('#position').evaluate((slider, tick) => {
    slider.valueAsNumber = tick
    slider.dispatchEvent(new Event('input'))
  }, tick)
}

async function desktop(page) {
  await loadUnison(page)
  const first = page.locator('[data-index="0"]')
  const labels = () => first.evaluateAll(hits => hits.map(n => n.ariaLabel.split('，').at(-1)))
  assert.equal(await page.locator('.digit').first().textContent(), '♯4')
  await page.selectOption('#to', 'C')
  assert.equal(await page.locator('.digit').first().textContent(), '3')
  await page.click('[data-view=group]')
  assert.deepEqual(await labels(), ['E5', 'F♯5', 'C♯6'])
  const centers = await first.evaluateAll(hits => hits.map(n => n.getBoundingClientRect().x))
  assert.equal(new Set(centers).size, 1)

  // 從單簧管譜下修一個半音，檢查另外兩個聲部及復原。
  await first.nth(1).click()
  await page.click('[data-step="-1"]')
  await page.selectOption('#duration', '8')
  await page.click('#applyNote')
  assert.deepEqual(await labels(), ['D♯5', 'F5', 'C6'])
  assert.equal(await first.first().getAttribute('data-length'), '8')
  await page.click('#undo')
  assert.deepEqual(await labels(), ['E5', 'F♯5', 'C♯6'])
  await page.click('#play')
  await page.waitForFunction(() => document.querySelector('#position').valueAsNumber > 1)
  await page.click('#play')
  assert.equal(await page.locator('.note-hit.active').count(), 3)
  await page.click('#next')
  assert.equal(await page.inputValue('#position'), '16')

  await page.click('#save')
  await page.fill('#saveTitle', '重開合奏測試')
  await page.click('#saveForm button')
  await page.waitForSelector('#message')
  await page.reload()
  await page.click('#library')
  await page.click('.open-project')
  assert.equal(await page.textContent('#title'), '重開合奏測試')
  assert.deepEqual(await labels(), ['E5', 'F♯5', 'C♯6'])

  await page.click('#library')
  await page.click('#sample')
  assert.equal(await page.textContent('#title'), 'D 大調卡農')
  assert.match(await page.textContent('#bars'), /\/ 57 小節/)
  const firstPage = await page.textContent('#bars')
  const paper = await page.locator('#paper').boundingBox()
  assert.ok(Math.abs(paper.height / paper.width - 297 / 210) < 0.01)
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.textContent('#bars'), firstPage)
  await page.setViewportSize({ width: 1366, height: 768 })
  assert.equal(await page.textContent('#end'), '4:09')
  assert.deepEqual(await labels(), ['休止符', '休止符', '休止符', 'D3'])
  const entrance = page.locator('[data-part="0"][data-tick="32"]')
  assert.match(await entrance.getAttribute('aria-label'), /F♯5/)
  await entrance.click()
  await page.click('[data-step="-1"]')
  await page.click('#applyNote')
  assert.match(await entrance.getAttribute('aria-label'), /F5/)
  assert.match(await page.locator('[data-part="1"][data-tick="64"]').getAttribute('aria-label'), /G♯5/)
  await page.click('#undo')
  const endBar = Number(await page.locator('.bar-num').last().textContent())
  await page.click('#nextPage')
  const boundary = Number(await page.inputValue('#position'))
  assert.equal(boundary, endBar * 16)
  await page.keyboard.press('PageUp')
  assert.equal(await page.inputValue('#position'), '0')
  await seek(page, boundary - 0.5)
  await page.click('#play')
  await page.waitForFunction(() => document.querySelector('#pageNumber').value === '1')
  await page.click('#play')
  assert.equal(await page.locator('.note-hit.active').count(), 4)
  const lastPage = await page.locator('#pageNumber option').count() - 1
  await page.selectOption('#pageNumber', String(lastPage))
  assert.equal(await page.locator('.bar-num').last().textContent(), '57')
  assert.equal(await page.isDisabled('#nextPage'), true)

  for (const view of ['solo', 'group']) {
    await page.click(`[data-view=${view}]`)
    const expected = await page.locator('#pageNumber option').count()
    assert.ok(expected > 1)
    const pdf = await page.pdf({ preferCSSPageSize: true })
    assert.equal(pdf.toString('latin1').match(/\/Type \/Page\b/g).length, expected)
  }
  console.log('桌面：對齊、移調、修譜與復原、播放、存檔重開、兩種 A4 列印通過')
}

async function exchange(page) {
  page.once('dialog', confirm => confirm.accept()) // 放棄剛才的修譜歷史。
  for (const ext of ['wav', 'musicxml', 'mxl', 'mid']) {
    await page.click('#exchange')
    const [file] = await Promise.all([page.waitForEvent('download'), page.click(`[data-format="${ext}"]`)])
    assert.equal(file.suggestedFilename(), `D 大調卡農.${ext}`)
    const chunks = []
    for await (const chunk of await file.createReadStream()) chunks.push(chunk)
    const buffer = Buffer.concat(chunks)
    if (ext === 'wav') {
      assert.equal(buffer.toString('ascii', 0, 4), 'RIFF')
      assert.equal(buffer.readUInt32LE(40), buffer.length - 44)
      assert.equal(Math.round((buffer.length - 44) / buffer.readUInt32LE(28)), 249)
      assert.ok(buffer.subarray(44, 44144).some(n => n !== 0))
      continue
    }
    await page.click('#upload')
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.click(`[data-accept*=".${ext}"]`)])
    await picker.setFiles({ name: `重新匯入.${ext}`, mimeType: 'application/octet-stream', buffer })
    await page.waitForSelector('#dialog', { state: 'hidden' })
    assert.equal(await page.locator('.part').count(), 4)
    assert.match(await page.textContent('#bars'), /\/ 57 小節/)
    assert.equal(await page.textContent('#end'), '4:09')
    await seek(page, 96)
    assert.match(await page.locator('[data-part="2"][data-tick="96"]').getAttribute('aria-label'), /D♯6/)
  }
  console.log('檔案：WAV 音訊、全曲 MusicXML、MXL 與 MIDI 下載和再匯入通過')
}

async function museScore(page) {
  // MuseScore 4 的容器可先列出樣式檔和分譜；主譜的兩行必須分別保留。
  const xml = `<museScore version="4.50"><Score>
    <metaTag name="workTitle">雙手合奏</metaTag>
    <Part id="1"><Staff id="1"/><Staff id="2"><defaultClef>F</defaultClef></Staff>
      <Instrument id="piano"><Channel><program value="0"/></Channel></Instrument></Part>
    <Staff id="1"><Measure><voice>
      <KeySig><concertKey>2</concertKey></KeySig><TimeSig><sigN>3</sigN><sigD>4</sigD></TimeSig>
      <Tempo><tempo>1.5</tempo></Tempo><Rest><durationType>quarter</durationType></Rest>
      <Chord><dots>1</dots><durationType>quarter</durationType><Note><pitch>62</pitch></Note><Note><pitch>66</pitch></Note></Chord>
      <Chord><durationType>eighth</durationType><Note><pitch>69</pitch></Note></Chord>
    </voice></Measure></Staff>
    <Staff id="2"><Measure><voice><Chord><dots>1</dots><durationType>half</durationType><Note><pitch>50</pitch></Note></Chord></voice></Measure></Staff>
  </Score></museScore>`
  const buffer = Buffer.from(zipSync({
    'META-INF/container.xml': strToU8('<container><rootfiles><rootfile full-path="score_style.mss"/><rootfile full-path="score.mscx"/></rootfiles></container>'),
    'Excerpts/Piano/part.mscx': strToU8('<museScore/>'),
    'score.mscx': strToU8(xml),
  }))
  await page.click('#upload')
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /MuseScore/ }).click()])
  await picker.setFiles({ name: 'demo.mscz', mimeType: 'application/zip', buffer })
  await page.waitForSelector('#dialog', { state: 'hidden' })
  assert.equal(await page.textContent('#title'), '雙手合奏')
  assert.equal(await page.inputValue('#bpm'), '90')
  assert.equal(await page.inputValue('#meter'), '3/4')
  assert.equal(await page.inputValue('#from'), 'D')
  assert.equal(await page.textContent('#end'), '0:02')
  const chord = page.locator('[data-part="0"][data-tick="4"]')
  assert.match(await chord.getAttribute('aria-label'), /D4、F♯4/)
  assert.equal(await chord.getAttribute('data-length'), '6')
  assert.match(await page.locator('[data-part="1"]').getAttribute('aria-label'), /鋼琴左手.*D3/)
  console.log('MuseScore：MSCZ 主譜、雙譜表、拍號、調性、速度、休止、附點與和弦通過')
}

async function phone() {
  const page = await open(true)
  const paper = await page.locator('#paper').boundingBox()
  assert.ok(Math.abs(paper.height / paper.width - 297 / 210) < 0.01)
  await page.tap('#nextPage')
  assert.equal(await page.inputValue('#pageNumber'), '1')
  await page.tap('#prevPage')
  const noteCount = await loadUnison(page)
  await page.tap('#openSettings')
  await page.tap('[data-select="1"]')
  await page.tap('#octUp')
  await page.tap('[data-view=group]')
  const hit = page.locator('[data-index="0"]').nth(1)
  assert.match(await hit.getAttribute('aria-label'), /G♯6/)
  await page.waitForFunction(() => [...document.querySelectorAll('.system svg')].every(svg => svg.clientWidth <= svg.parentElement.clientWidth))
  await hit.tap()
  await page.tap('#insertNote')
  // 新增四分音符後，最後一個全音符跨小節；三聲部都應拆成 12 + 4 ticks。
  const finalNotes = page.locator(`[data-index="${noteCount}"]`)
  assert.deepEqual(await finalNotes.evaluateAll(hits => hits.map(n => Number(n.dataset.length))), [12, 12, 12, 4, 4, 4])
  await page.locator('[data-index="1"]').first().tap()
  await page.tap('#deleteNote')
  await seek(page, 16)
  assert.equal(await finalNotes.count(), 0)
  assert.equal(await page.isDisabled('#nextPage'), true)
  await page.tap('#numbers')
  assert.equal(await page.locator('.digit').count(), 0)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  console.log('手機模擬：觸控切換、八度、總譜寬度、新增刪除與簡譜開關通過')
}

try {
  const page = await open()
  await desktop(page)
  await exchange(page)
  await museScore(page)
  await phone()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
