import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './specs',
  timeout: 30000,
  retries: 1,
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8000',
    headless: true,
    // 本機已有完整版 chromium-1255，只缺 headless-shell 且下載超時，
    // 改用完整版 Chromium 跑 headless（channel: 'chromium'），免再下載。
    launchOptions: { channel: 'chromium' },
  },
  webServer: {
    command: 'python -m uvicorn app:app --host 127.0.0.1 --port 8000',
    cwd: '../../server',
    reuseExistingServer: true,
    timeout: 30000,
    env: { DATABASE_PATH: '../e2e_test.db' },
  },
});
