import { test, expect } from '@playwright/test';

test('E2E-01 建房 + 加成員', async ({ page }) => {
  // 冷啟動時 uvicorn 可能還沒 accept，用 toPass 等它就緒
  await expect(async () => {
    const res = await page.goto('/');
    expect(res?.ok()).toBe(true);
  }).toPass({ timeout: 15000 });
  await page.getByTestId('room-title').fill('E2E 聚會');
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('room-link')).toContainText('房間');
  await page.getByTestId('member-name').fill('阿哲');
  await page.getByTestId('add-member').click();
  await expect(page.getByTestId('member-list')).toContainText('阿哲');
});

test('E2E-02 投票並顯示最佳時段', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('room-title').fill('投票房');
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('room-link')).toContainText('房間');
  await page.getByTestId('member-name').fill('小葵');
  await page.getByTestId('add-member').click();
  await expect(page.getByTestId('member-list')).toContainText('小葵');
  await page.getByRole('tab', { name: '投票' }).click();
  await page.getByTestId('poll-options').fill('週五晚上, 週六下午');
  await page.getByTestId('create-poll').click();
  const yesBtn = page.locator('[data-testid^="vote-yes-"]').nth(1);
  await yesBtn.click();
  await expect(page.getByTestId('poll-result')).toContainText('目前最佳：週六下午');
});

test('E2E-03 記帳均分 + 結算有轉帳', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('room-title').fill('分帳房');
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('room-link')).toContainText('房間');
  for (const n of ['A', 'B', 'C']) {
    await page.getByTestId('member-name').fill(n);
    await page.getByTestId('add-member').click();
    // 像真人一樣等上一個加完再加下一個，避免併發 POST 搶 SQLite 寫鎖
    await expect(page.getByTestId('member-list')).toContainText(n);
  }
  await page.getByRole('tab', { name: '記帳' }).click();
  await expect(page.getByTestId('expense-paidby').locator('option')).toHaveCount(3);
  await page.getByTestId('expense-amount').fill('900');
  await page.getByTestId('add-expense').click();
  await expect(page.getByTestId('expense-list')).toContainText('900');
  await page.getByRole('tab', { name: '結算' }).click();
  await page.getByTestId('calc-settle').click();
  await expect(page.getByTestId('settle-result')).toContainText('B 給 A 300 元');
  await expect(page.getByTestId('settle-result')).toContainText('C 給 A 300 元');
});

test('E2E-04 空房間顯示已結清', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('room-title').fill('空房');
  await page.getByTestId('create-room').click();
  await page.getByTestId('member-name').fill('一人');
  await page.getByTestId('add-member').click();
  await expect(page.getByTestId('member-list')).toContainText('一人');
  await page.getByRole('tab', { name: '結算' }).click();
  await page.getByTestId('calc-settle').click();
  await expect(page.getByTestId('settle-result')).toContainText('已結清');
});
