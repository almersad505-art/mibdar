// حقيبة الاختبارات: كل مطبوع يطلع بعدد أوراقه بالضبط.
const { test, expect, full, kitSlot } = require('../lib/site');
const { kitFaults, KIT } = require('../lib/print');
const { layoutFaults } = require('../lib/screen');

const open1 = async (open, device) => open({ html: kitSlot(await full()).kit, device, ready: '#prSeat' });
const NAMES = { cover: 'غلاف الاختبار', sign: 'لوحة اللجنة', seat: 'بطاقات الجلوس', stick: 'ملصقات الطاولات', board: 'طقم السبورة', pass: 'التصاريح' };

for (const soldiers of [false, true]) for (const which of Object.keys(KIT)) for (const [device, name] of [['iphone', 'آيفون'], ['android', 'سامسونج']]) {
  if (which === 'pass' && !soldiers) continue; // التصاريح لتصميم جنودنا فقط
  test(`${name}: ${NAMES[which]}${soldiers ? ' بتصميم جنودنا' : ''}`, async ({ open }) => {
    const { page, errors } = await open1(open, device);
    if (soldiers) await page.evaluate(() => document.querySelector('input[name="skin"][value="j"]').click());
    expect(await kitFaults(page, device, which)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

// لجنة وحدة ممكن تطلع سليمة والأربع لا: الورقة العرضية كانت تصغّر الصفحة كلها إذا فيه أكثر من ورقة
for (const which of ['sign', 'board']) for (const [device, name] of [['iphone', 'آيفون'], ['android', 'سامسونج']]) test(`${name}: ${NAMES[which]} لأربع لجان`, async ({ open }) => {
  const { page, errors } = await open1(open, device);
  await page.evaluate(() => { document.querySelector('input[name="skin"][value="j"]').click(); for (let i = 0; i < 3; i++) document.getElementById('addCom').click(); });
  expect(await kitFaults(page, device, which)).toEqual([]);
  expect(errors).toEqual([]);
});

test('خانات الحقيبة 16px على الجوال (وإلا الآيفون يكبّر الشاشة عند الكتابة)، بدون سحب للجنب', async ({ open }) => {
  const { page, errors } = await open1(open, 'iphone');
  const small = await page.$$eval('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea', a => a.filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.name || e.className));
  expect(small).toEqual([]);
  expect((await layoutFaults(page)).filter(f => /سحب|تنسحب/.test(f))).toEqual([]);
  expect(errors).toEqual([]);
});
