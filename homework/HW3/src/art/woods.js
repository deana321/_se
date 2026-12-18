// 用固定亂數畫出同一幅晨霧山林，縮放或列印時不需要外部圖片。
export function drawWoods(canvas) {
  const width = 1100, height = 165
  canvas.width = width * 2
  canvas.height = height * 2
  const ctx = canvas.getContext('2d')
  ctx.scale(2, 2)
  let seed = 962
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647

  function pine(x, y, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y - h, h * 0.012, h)
    ctx.beginPath()
    for (let side of [-1, 1]) {
      for (let i = 0; i < 39; i++) {
        const top = y - h + i * h * 0.021
        const w = (0.025 + i * 0.0039) * h * (0.4 + rand() * 0.75) * side
        ctx.moveTo(x, top)
        for (let n = 1; n <= 7; n++) {
          ctx.lineTo(x + w * n / 7, top + h * (0.009 * n + rand() * 0.037))
        }
        ctx.lineTo(x, top + h * 0.117)
      }
    }
    ctx.fill()
  }

  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#f6eedc')
  sky.addColorStop(0.85, '#fffcf3')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#e9be74'
  ctx.beginPath()
  const ratio = (canvas.clientWidth / width) / (canvas.clientHeight / height)
  const radius = 24 / Math.sqrt(ratio)
  ctx.ellipse(895, 54, radius, radius * ratio, 0, 0, Math.PI * 2)
  ctx.fill()

  // 各層山脊從兩側向曲名留白，近景的樹較高、顏色較深。
  const colors = ['#e4dfc7', '#c6cdb7', '#acbca7', '#849d8b', '#567966', '#305644']
  colors.forEach((color, i) => {
    ctx.fillStyle = color
    let rough = 0
    for (let x = 0; x < width; x++) {
      const distance = Math.min(x, width - x)
      rough = rough * 0.94 + rand() * 2 - 1
      const hill = Math.sin(x / 55 + 3 * i) * 14 + Math.cos(x / 19 + i) * 4
      const y = 25 + i * 17 + distance * (0.22 + i * 0.036) + hill + rough
      ctx.fillRect(x, y, 1, height)
      if (i > 1 && y < height + 20 && rand() < 0.42) pine(x, y + 4, 4 + rand() * i ** 2, color)
    }
  })
  for (const [x, h] of [[5,110],[32,134],[55,89],[71,101],[105,72],[134,45],[967,54],[1000,93],[1022,72],[1057,127],[1089,105]]) {
    pine(x, 156, h, '#365946')
  }
  ctx.strokeStyle = '#847352'
  ctx.lineWidth = 1.4
  for (const [x, y, s] of [[736,56,0.75],[768,42,1],[788,50,0.55]]) {
    ctx.beginPath()
    ctx.moveTo(x - 9 * s, y - 4 * s)
    ctx.quadraticCurveTo(x - 3 * s, y - 4 * s, x, y)
    ctx.quadraticCurveTo(x + 4 * s, y - 6 * s, x + 10 * s, y - 6 * s)
    ctx.stroke()
  }
  ctx.globalCompositeOperation = 'destination-out'
  const mist = ctx.createLinearGradient(0, 0, 0, height)
  mist.addColorStop(0, '#0001')
  mist.addColorStop(0.44, '#0001')
  mist.addColorStop(0.8, '#0008')
  mist.addColorStop(1, '#000')
  ctx.fillStyle = mist
  ctx.fillRect(0, 0, width, height)
  const center = ctx.createRadialGradient(550, 110, 42, 550, 110, 370)
  center.addColorStop(0, '#000')
  center.addColorStop(1, '#0000')
  ctx.fillStyle = center
  ctx.fillRect(0, 0, width, height)
}
