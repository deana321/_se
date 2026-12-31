import { test, expect } from '@playwright/test';

test('upload, edit, style, schedule and count a worn look', async ({ page, request }) => {
  const name = `試搭-${Date.now()}`;
  const read = async () => (await request.get('/api/wardrobe')).json();
  const initial = await read();
  const before = await (await request.get('/py/stats')).json();
  const day = Array.from({ length: 28 }, (_, n) => `2002-03-${String(n + 1).padStart(2, '0')}`)
    .find(d => initial.calendar.every(p => p.day !== d));
  test.skip(!day, 'Calendar test dates in use');
  const button = (label: string) => page.getByRole('button', { name: label, exact: true });
  try {
    await page.goto('/wardrobe');
    await button('新增單品').click();
    await page.getByLabel('單品照片', { exact: true }).setInputFiles('../../client/public/catalog/tee.webp');
    await page.getByLabel('單品名稱').fill(name);
    await button('加入衣櫃').click();
    await page.getByText(name, { exact: true }).click();
    await page.getByLabel('單品名稱').fill(`${name} 白`);
    await page.getByRole('dialog').getByRole('button', { name: '白', exact: true }).click();
    await button('儲存變更').click();
    await expect(page.getByText(`${name} 白`, { exact: true })).toBeVisible();
    await page.goto('/');
    await button(`${name} 白`).click();
    await expect(page.locator('.slot.top img')).toHaveAttribute('src', /\/api\/items\/\d+\/photo/);
    await expect.poll(() => page.locator('.slot.top img').evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await page.getByLabel('造型名稱').fill(name);
    await button('儲存造型').click();
    await page.getByText('已儲存，查看造型').click();
    await page.locator('article').filter({ hasText: name }).getByText('加入日曆').click();
    await page.getByLabel('穿搭日期').fill(day!);
    await button('已穿').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('link', { name: '穿搭統計' }).click();
    await expect(page.locator('.metrics strong').first()).toHaveText(String(before.days + 1));
    await page.reload();
    await expect(page.locator('.metrics strong').first()).toHaveText(String(before.days + 1));
  } finally {
    const data = await read();
    const look = data.looks.find(l => l.name === name);
    if (look) {
      if (data.calendar.some(p => p.day === day && p.look_id === look.id)) await request.delete(`/api/calendar/${day}`);
      await request.delete(`/api/looks/${look.id}`);
    }
    const item = data.items.find(i => i.name === name || i.name === `${name} 白`);
    if (item) await request.delete(`/api/items/${item.id}`);
  }
});

test('phone layout, fixed slots, and probes for all services', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: '挑選下身' }).click();
  await page.getByRole('button', { name: '打褶寬褲', exact: true }).click();
  await expect(page.locator('.bottom img')).toHaveAttribute('alt', '打褶寬褲');
  await expect(page.locator('.top img')).toHaveCount(1);
  for (const path of ['/', '/wardrobe', '/looks', '/calendar', '/stats', '/docker']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
  await expect(page.getByText('5 / 5 服務可連線')).toBeVisible();
});
