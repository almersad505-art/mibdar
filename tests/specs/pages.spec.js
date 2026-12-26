// باقي صفحات الموقع: المجانية، وقفل النسخة الكاملة، وقياس الأثر، والتقييمات.
const { test, expect, read, full, kitSlot } = require('../lib/site');
const { code, wrap } = require('../lib/source');
const { layoutFaults, textFaults } = require('../lib/screen');

const ok = async (page, errors) => { expect(await layoutFaults(page)).toEqual([]); expect(errors).toEqual([]); };

test('المجانية: القوالب المفتوحة تشتغل بلمسة، والمقفولة تبقى مقفولة', async ({ open }) => {
  const { page, errors } = await open({ html: read('index.html'), path: '/' });
  await ok(page, errors);
  const pressed = page.locator('#tpl [aria-pressed="true"]');
  const free = await page.$$eval('#tpl button:not(.lkt)', b => b.filter(x => !x.hidden).map(x => x.dataset.k));
  expect(free.sort()).toEqual(['arabic', 'south', 'winter']);
  for (const k of free) {
    await page.locator(`#tpl [data-k="${k}"]`).tap();
    await expect(pressed).toHaveAttribute('data-k', k);
    expect(textFaults(await page.locator('#paper').textContent(), {})).toEqual([]);
    await ok(page, errors);
  }
  const last = await pressed.getAttribute('data-k');
  for (const k of await page.$$eval('#tpl button.lkt', b => b.filter(x => !x.hidden).map(x => x.dataset.k))) {
    await page.evaluate(k => document.querySelector(`#tpl [data-k="${k}"]`).click(), k);
    expect(await pressed.getAttribute('data-k'), k + ' لازم يبقى مقفول').toBe(last);
  }
  await expect(page.locator('#paper .wm')).toHaveCount(1);
  await ok(page, errors);
});

test('المجانية: حفظ PDF ينزّل ملف', async ({ open }) => {
  const { page, errors } = await open({ html: read('index.html'), path: '/' });
  await page.locator('#tpl [data-k="winter"]').tap();
  await page.locator('#pdf').tap();
  await expect(page.locator('#pdf')).toHaveClass(/ready/, { timeout: 60000 });
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#pdf').tap({ force: true })]);
  expect(d.suggestedFilename()).toBe('Mibdar-Plan-winter.pdf');
  expect(errors).toEqual([]);
});

test('الكاملة المنشورة تنفتح بالرمز، وتبقى مفتوحة بعد التحديث', async ({ open }) => {
  test.skip(!code(), 'مسودة محلية بدون رمز');
  const { page, errors } = await open({ html: read('p/index.html'), ready: '#c' });
  await ok(page, errors);
  const answer = await wrap();
  await page.context().route('**/rpc/open_code', r => r.fulfill({ json: answer, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }));
  await page.locator('#c').fill(code());
  await page.locator('#f button').tap();
  await expect(page.locator('#tpl')).toBeVisible();
  await page.reload();
  await expect(page.locator('#tpl')).toBeVisible();
  expect(errors).toEqual([]);
});

// سفاري الآيفون يطبع رابط الصفحة أسفل كل ورقة، وما فيه خيار يخفيه (ورقة حقيقية 26 ديسمبر طلع فيها رمز الزبون)
test('رمز الزبون ما يظهر في الرابط بعد الفتح، والتبويب يتذكره', async ({ open }) => {
  test.skip(!code(), 'مسودة محلية بدون رمز');
  const { page, errors } = await open({ html: read('p/index.html'), ready: '#c' }), answer = await wrap();
  await page.context().route('**/rpc/open_code', r => r.fulfill({ json: answer, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }));
  // بالمقارنة نرجّع صح أو غلط بس، عشان الرمز ما ينكتب في سجل الفحص لو فشل
  const shown = async () => { await expect(page.locator('#tpl')).toBeVisible(); return page.url().includes(code()) || (await page.title()).includes(code()); };
  // رابط قديم محفوظ وفيه الرمز: يفتح، ثم يختفي منه الرمز
  await page.goto('about:blank');
  await page.goto('https://mibdar.test/p/#k=' + code());
  expect(await shown(), 'الرمز ظاهر في الرابط').toBe(false);
  // سفاري يمسح التخزين والكوكي بعد 7 أيام بدون زيارة: التبويب المفتوح يبقى يفتح
  await page.evaluate(() => { localStorage.clear(); document.cookie = 'mc=;max-age=0;path=/'; });
  await page.reload();
  expect(await shown(), 'الرمز ظاهر في الرابط بعد التحديث').toBe(false);
  expect(errors).toEqual([]);
});

test('الكاملة ما تنفتح برمز غلط', async ({ open }) => {
  const { page } = await open({ html: read('p/index.html'), ready: '#c' });
  await page.context().route('**/rpc/open_code', r => r.fulfill({ json: { ok: false, why: 'unknown' }, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }));
  await page.locator('#c').fill('AAAAAAAAAA');
  await page.locator('#f button').tap();
  await expect(page.locator('#m')).toContainText('غير صحيح');
  await expect(page.locator('#tpl')).toHaveCount(0);
});

for (const [file, name] of [['q', 'قياس الأثر'], ['r', 'التقييمات']]) test(`صفحة ${name} تفتح سليمة`, async ({ open }) => {
  const { page, errors } = await open({ html: read(file + '/index.html'), path: `/${file}/`, ready: 'body' });
  await page.waitForTimeout(300);
  expect((await page.locator('body').innerText()).length).toBeGreaterThan(20);
  await ok(page, errors);
});

test('كل الصفحات فيها text-size-adjust (بدونه سفاري يكبّر الخط لحاله ويخرب PDF)', async () => {
  const html = await full();
  const pages = { المجانية: read('index.html'), القياس: read('q/index.html'), التقييمات: read('r/index.html'), الكاملة: html, الحقيبة: kitSlot(html).kit };
  expect(Object.keys(pages).filter(k => !/-webkit-text-size-adjust:\s*100%/.test(pages[k]))).toEqual([]);
});
