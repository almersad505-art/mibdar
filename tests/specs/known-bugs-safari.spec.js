// بنك أخطاء سفاري: عيوب ما تطلع إلا على محرك الآيفون.
const { test, expect, full } = require('../lib/site');

test('25 ديسمبر، آيفون: خلفية الشهادة تخرّب ملف PDF', async ({ open }) => {
  const src = await full(), call = '\n await bgPng();\n';
  expect(src.split(call).length - 1, 'الكود تغيّر: حدّث بنك الأخطاء').toBe(1);
  const { page } = await open({ html: src.replace(call, '\n') });
  await page.evaluate(() => { document.querySelector('#bgp [data-bg="isl"]').click(); document.querySelector('#out [data-o="certs"]').click(); document.getElementById('pdf').click(); });
  // الدالة تفشل فتفتح نافذة الطباعة بدل الملف
  await page.waitForFunction(() => window.__printed || document.getElementById('pdf').classList.contains('ready'), null, { timeout: 60000 });
  expect(await page.evaluate(() => window.__printed || 0)).toBe(1);
});
