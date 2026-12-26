// بنك أخطاء سفاري: عيوب ما تطلع إلا على محرك الآيفون.
const { test, expect, full, kitSlot } = require('../lib/site');

test('25 ديسمبر، آيفون: خلفية الشهادة تخرّب ملف PDF', async ({ open }) => {
  const src = await full(), call = '\n await bgPng();\n';
  expect(src.split(call).length - 1, 'الكود تغيّر: حدّث بنك الأخطاء').toBe(1);
  const { page } = await open({ html: src.replace(call, '\n') });
  await page.evaluate(() => { document.querySelector('#bgp [data-bg="isl"]').click(); document.querySelector('#out [data-o="certs"]').click(); document.getElementById('pdf').click(); });
  // الدالة تفشل فتفتح نافذة الطباعة بدل الملف
  await page.waitForFunction(() => window.__printed || document.getElementById('pdf').classList.contains('ready'), null, { timeout: 60000 });
  expect(await page.evaluate(() => window.__printed || 0)).toBe(1);
});

test('26 ديسمبر، آيفون: صورة الجندي تندمج مع تدرجها قبل الطباعة، وتبقى نفس الصورة', async ({ open }) => {
  const { page, errors } = await open({ html: kitSlot(await full()).kit, ready: '#prSign' });
  await page.evaluate(() => { document.querySelector('input[name="skin"][value="j"]').click(); document.getElementById('prSign').click(); });
  await page.waitForFunction(() => window.__printed, null, { timeout: 20000 });
  const got = await page.evaluate(async () => {
    const img = document.querySelector('.sheet.l .ph.bk img'); if (!img) return null;
    const c = document.createElement('canvas'); c.width = 100; c.height = 10;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 100, 10);
    const at = p => [...x.getImageData(p, 5, 1, 1).data].slice(0, 3);
    return { width: img.naturalWidth, photo: at(3), paper: at(90) };
  });
  expect(got && got.width).toBeGreaterThan(2000);
  expect(Math.max(...got.photo)).toBeGreaterThan(60); // مو سودا
  expect(Math.min(...got.photo)).toBeLessThan(235); // ومو ورقة فاضية
  expect(Math.min(...got.paper)).toBeGreaterThan(240);
  expect(errors).toEqual([]);
});
