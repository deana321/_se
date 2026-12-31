import type { MonthGrid } from '../src/index';

export const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
export const weekdays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// Use a fixed print layout so a phone exports the same large image as a desktop.
export async function downloadCalendar(grid: MonthGrid, note: (date: string) => string) {
  await document.fonts.ready;
  const style = getComputedStyle(document.documentElement);
  const color = (name: string) => style.getPropertyValue(`--${name}`);
  const canvas = document.createElement('canvas');
  canvas.width = 1800;
  canvas.height = 1360;
  const ctx = canvas.getContext('2d')!;
  const font = style.fontFamily;
  const cellHeight = 1040 / grid.weeks.length;
  const paint = (fill: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  };

  paint(color('paper'), 0, 0, 1800, 1360);
  paint(color('chrome'), 0, 0, 1800, 18);
  ctx.fillStyle = color('ink');
  ctx.font = `600 100px ${color('pixel')}`;
  ctx.fillText(`${monthNames[grid.month - 1]} ${grid.year}`, 60, 144);
  const bunny = document.querySelector<HTMLImageElement>('.illustration img')!;
  await bunny.decode();
  paint(color('end'), 1516, 42, 224, 144);
  ctx.drawImage(bunny, 1516, 42, 224, 144);
  paint(color('chrome'), 57, 183, 1686, 1126);
  const dayColor = (weekday: number) => color(weekday === 0 ? 'pink' : weekday === 6 ? 'sat' : 'ink');
  grid.weeks[0].forEach(({ weekday }, i) => {
    const x = 60 + i * 240;
    paint(color('soft'), x, 186, 238, 78);
    ctx.fillStyle = dayColor(weekday);
    ctx.font = `900 32px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText(weekdays[weekday], x + 119, 237);
  });
  ctx.textAlign = 'left';
  grid.weeks.forEach((week, row) => week.forEach((day, column) => {
    const x = 60 + column * 240;
    const y = 266 + Math.round(row * cellHeight);
    paint(day.isToday ? '#fff0f6' : day.inMonth ? 'white' : color('paper'), x, y, 238, Math.round(cellHeight) - 2);
    ctx.font = `850 38px ${font}`;
    ctx.fillStyle = day.inMonth ? dayColor(day.weekday) : '#afa6bd';
    ctx.fillText(String(day.day), x + 18, y + 52);
    if (day.isToday) {
      ctx.fillStyle = '#ed78a4';
      ctx.fillText('♥', x + 179, y + 52);
    }
    const entry = note(day.date).replace(/\s+/g, ' ');
    if (!entry) return;
    ctx.fillStyle = color('ink');
    ctx.font = `600 26px ${font}`;
    let line = '';
    let lineNumber = 0;
    for (const char of entry) {
      if (ctx.measureText(line + char).width > 202) {
        if (lineNumber === 1) { line = Array.from(line).slice(0, -1).join('') + '…'; break; }
        ctx.fillText(line, x + 18, y + 99);
        line = '';
        lineNumber++;
      }
      line += char;
    }
    ctx.fillText(line, x + 18, y + 99 + lineNumber * 38, 202);
  }));

  const file = document.createElement('a');
  file.href = canvas.toDataURL('image/png');
  file.download = `diary-${grid.year}-${String(grid.month).padStart(2, '0')}.png`;
  file.click();
}
