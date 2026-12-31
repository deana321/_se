import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const errors = []
let browser
async function open(width, height, mobile = false) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
  page.setDefaultTimeout(10000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(url)
  await page.waitForSelector('.hero')
  return page
}
async function capture(page, name) {
  if (!process.env.CAPTURE_DIR) return
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${process.env.CAPTURE_DIR}/${name}.png` })
}
async function fits(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `水平溢出：${page.url()} ${page.viewportSize().width}`)
}
async function speed(page, bpm) {
  const input = page.locator('input[type=number]')
  await input.fill(String(bpm))
  await input.press('Enter')
  await page.waitForFunction(n => document.querySelector('input[type=range]').value === String(n), bpm)
}
async function songs() {
  const page = await open(320, 680, true)
  const searches = []
  await page.route('https://musicbrainz.org/**', route => {
    const query = new URL(route.request().url()).searchParams.get('query')
    searches.push(query)
    const recordings = query.includes('Empty') ? [] : [
      { id: 'unavailable', title: 'No Analysis' },
      { id: 'available', title: 'Spring Song', 'artist-credit': [{ name: '小木' }] },
    ]
    return route.fulfill({ json: { recordings } })
  })
  await page.route('https://acousticbrainz.org/**', route => route.fulfill({ json: {
    available: { 0: { rhythm: { bpm: 119.98 }, tonal: { key_key: 'G', key_scale: 'major' } } },
  } }))
  await page.goto(`${url}#metro`)
  await page.tap('.song-open')
  const title = page.getByPlaceholder('例如：晴天')
  await title.pressSequentially('Spring Song')
  await page.getByPlaceholder('例如：周杰倫').fill('小木')
  await page.tap('.song-dialog form button')
  await page.getByText('G 大調').waitFor()
  assert.deepEqual(searches, ['recording:"Spring Song" AND artist:"小木"'])
  assert.equal(await page.locator('.song-list li').count(), 1)
  assert.ok(await page.locator('.song-dialog').evaluate(el => el.scrollWidth <= el.clientWidth))
  await page.getByRole('button', { name: '套用 Spring Song 120 BPM' }).tap()
  await page.getByRole('button', { name: '半速 60' }).tap()
  assert.equal(await page.locator('input[type=number]').inputValue(), '60')
  await page.tap('.song-open')
  await title.fill('Empty')
  await page.tap('.song-dialog form button')
  await page.getByText(/找不到這首歌/).waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('input[type=number]').inputValue(), '60')
  await page.goto(`${url}#practice/0`)
  await page.tap('.song-open')
  await title.fill('Spring Song')
  await page.getByPlaceholder('例如：周杰倫').fill('小木')
  await page.tap('.song-dialog form button')
  await page.tap('.song-list button')
  assert.equal(await page.locator('input[type=number]').inputValue(), '120')
  assert.equal(searches.length, 2)
  await fits(page)
  await page.close()
  console.log('歌曲：兩個 API 回應配對、半速、空結果、快取與帶入課程通過')
}
async function desktop() {
  const page = await open(1440, 960)
  const button = name => page.getByRole('button', { name, exact: true })
  await capture(page, 'beat-home')
  await button('練習設定').click()
  await page.locator('.name').fill('小木')
  await button('開始校正').click()
  await page.getByText(/跟拍 0 \/ 12/).waitFor()
  const calibrationStart = Date.now() + 140
  for (let i = 0; i < 9; i++) {
    await page.waitForTimeout(Math.max(0, calibrationStart + i * 700 - Date.now()))
    await page.keyboard.press('Space')
  }
  await page.locator('dialog [role=status]').waitFor()
  assert.match(await page.locator('dialog [role=status]').innerText(), /測得偏移/)
  await button('重設為 0').click()
  await button('儲存設定').click()
  await page.click('a[href="#metro"]')
  await button('6/8').click()
  await button('鈴聲').click()
  await speed(page, 240)
  await button('開始播放').click()
  await page.waitForSelector('.dots .on')
  await capture(page, 'beat-metro')
  assert.equal(await page.locator('.dots .strong').count(), 2)
  await button('停止').click()
  for (let i = 0; i < 9; i++) {
    await page.goto(`${url}#practice/${i}`)
    await page.waitForSelector('.score svg .vf-stavenote')
    if (i === 5) await capture(page, 'beat-score')
    assert.equal(await page.locator('.score svg').count(), [0, 8].includes(i) ? 1 : 2)
  }
  await speed(page, 240)
  await button('開始挑戰').click()
  await page.getByText('靜音中，保持拍子').waitFor()
  assert.equal(await page.locator('.dots').count(), 0)
  await page.locator('.score .sounding').waitFor({ state: 'detached' })
  await button('停止練習').click()
  await page.goto(`${url}#practice/0`)
  await speed(page, 240)
  await button('聽示範').click()
  await button('停止示範').waitFor()
  await page.waitForSelector('.score .sounding')
  await button('開始挑戰').click()
  await page.getByText('練習 · 第 1 / 4 小節').waitFor()
  const start = Date.now()
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(Math.max(0, start + i * 250 - Date.now()))
    await page.keyboard.press('Space')
  }
  await page.waitForSelector('.report')
  assert.ok(parseInt(await page.locator('.result-score strong').textContent()) >= 60)
  await page.reload()
  await page.click('nav a[href="#history"]')
  await page.waitForSelector('.entry')
  assert.equal(await page.locator('.entry').count(), 1)
  await page.click('.entry summary')
  assert.equal(await page.locator('.offsets span').count(), 16)
  await page.click('nav a[href="#garden"]')
  await page.waitForSelector('.earned')
  await page.click('nav a[href="#home"]')
  await page.getByText(/小木，/).waitFor()
  await page.close()
  console.log('桌面：設定、節拍器、9 種譜例、靜音、示範、跟拍、紀錄與花園通過')
}
async function mobile() {
  const page = await open(390, 844, true)
  await capture(page, 'beat-phone')
  await page.tap('.hero .primary')
  await page.waitForSelector('.score svg')
  await speed(page, 240)
  await page.getByRole('button', { name: '開始挑戰' }).tap()
  await page.getByText('練習 · 第 1 / 4 小節').waitFor()
  await page.tap('.tap-pad')
  await capture(page, 'beat-tap')
  await page.waitForSelector('.report')
  assert.ok(parseInt(await page.locator('.result-score strong').textContent()) > 0)
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 810 })
    for (const [route, selector] of [['home', '.hero'], ['metro', '.metro'], ['courses', '.course'], ['garden', '.badges'], ['history', '.calendar'], ['practice/7', '.score svg']]) {
      await page.goto(`${url}#${route}`)
      await page.waitForSelector(selector)
      await fits(page)
    }
  }
  await page.close()
  console.log('手機：觸控跟拍及 320、390、768、1024 px 六頁版面通過')
}
try {
  browser = await chromium.launch({ channel: process.env.BROWSER ?? 'msedge' })
  await songs()
  await desktop()
  await mobile()
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.httpServer.close()
}
