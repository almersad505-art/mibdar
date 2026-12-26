const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'specs', fullyParallel: true, forbidOnly: !!process.env.CI, retries: 0, timeout: 120000,
  workers: process.env.CI ? 4 : undefined,
  reporter: process.env.CI ? [['list'], ['./lib/summary.js']] : 'list',
  // لا صور ولا تسجيل ولا ملفات: النسخة الكاملة مدفوعة والمستودع عام
  use: { actionTimeout: 15000, navigationTimeout: 30000, trace: 'off', screenshot: 'off', video: 'off' },
  projects: [
    { name: 'آيفون', use: { browserName: 'webkit' }, testMatch: /(templates|saved-pdf|pages|kit-pdf|known-bugs-safari)\.spec/ },
    { name: 'سامسونج', use: { browserName: 'chromium' }, testMatch: /(templates|saved-pdf|pages)\.spec/ },
    { name: 'ورق', use: { browserName: 'chromium' }, testMatch: /(paper|kit|known-bugs)\.spec/ },
  ],
});
