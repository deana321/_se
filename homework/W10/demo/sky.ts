// Paint at a low resolution so the edges stay pixelated on high-DPI displays.
export function drawSky(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width = Math.round(innerWidth / 3);
  const h = canvas.height = Math.round(innerHeight / 3);
  const style = getComputedStyle(canvas);
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, style.getPropertyValue('--sky'));
  gradient.addColorStop(.55, style.getPropertyValue('--horizon'));
  gradient.addColorStop(1, '#fff1e5');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  // The same stars stay in place when a different palette is selected.
  let seed = 245;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  function sparkle(x: number, y: number, size: number) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - size, y, size * 2 + 1, 1);
    ctx.fillRect(x, y - size - 1, 1, size * 2 + 3);
    if (size >= 3) {
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.fillStyle = '#ffecaf';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < w * h / 430; i++) {
    const x = Math.floor(random() * w);
    const y = Math.floor(random() * h * .8);
    ctx.fillStyle = random() > .6 ? '#fffef8' : '#ffffff88';
    ctx.fillRect(x, y, 1, 1);
    if (random() < .12) sparkle(x, y, 1);
  }
  for (const [x, y] of [[.07, .14], [.95, .28], [.89, .07], [.035, .45], [.15, .06], [.93, .57]]) {
    sparkle(Math.round(w * x), Math.round(h * y), 3);
  }

  // Stack scalloped cloud banks, with separate bands of light and shadow.
  function bank(base: number, radius: number, colors: string[]) {
    const edge = new Array(w).fill(h);
    for (let cx = 0; cx < w + radius; cx += radius * (.6 + random())) {
      const r = radius * (.6 + random() * .65);
      const y = base + Math.sin(cx / w * Math.PI) * h * .36 + (random() - .55) * radius;
      for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(w - 1, cx + r); x++) {
        edge[x] = Math.min(edge[x], y - Math.sqrt(r ** 2 - (x - cx) ** 2));
      }
    }
    colors.forEach((color, layer) => {
      ctx.fillStyle = color;
      for (let x = 0; x < w; x++) {
        const offset = [0, 2, radius * .35, radius * .75][layer];
        const ripple = Math.sin(x * .43) + Math.sin(x * .17 + layer) * (1 + layer);
        const y = Math.round(edge[x] + offset + ripple);
        ctx.fillRect(x, y, 1, h - y);
      }
    });
  }
  bank(h * .67, h * .115, ['#fff8ffba', '#ffeaf9', '#fadaf6', '#efd2fa']);
  bank(h * .91, h * .19, ['#fffefc', '#fff4f5', '#ffe4f5', '#efd8ff']);
  bank(h * 1.09, h * .16, ['#fff', '#fef1ff', '#f4deff', '#e3d8ff']);
}
