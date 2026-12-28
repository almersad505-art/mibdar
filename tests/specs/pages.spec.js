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

// 28 ديسمبر، سامسونج: شريط «تعبئة الخطة / معاينة المستند» غطى رابط المتجر بعد لمسة القالب المقفول
test('المجانية: رابط المتجر يبان كامل بعد لمسة قالب مقفول', async ({ open }) => {
  const { page, errors } = await open({ html: read('index.html'), path: '/' });
  const locked = page.locator('#tpl button.lkt:visible');
  for (const b of [locked.first(), locked.last()]) {
    await b.evaluate(e => e.scrollIntoView({ block: 'center' }));
    await b.tap();
    const link = page.locator('#rs a[href*="salla.sa/mibdar"]');
    await expect(link).toBeVisible();
    await expect.poll(() => link.evaluate(async a => {
      const y = () => a.getBoundingClientRect().top, y0 = y();
      await new Promise(r => setTimeout(r, 300));
      if (y() !== y0) return 'moving';
      const r = a.getClientRects()[0];
      return [[r.left + 4, r.top + 2], [r.right - 4, r.bottom - 2]].every(([x, z]) => a.contains(document.elementFromPoint(x, z)));
    })).toBe(true);
  }
  await ok(page, errors);
});

// 28 ديسمبر: لمسة والصفحة لسا تفتح، المحتوى يتحرك بعدها ويرجع الشريط يغطي الرابط
test('المجانية: رابط المتجر يبقى ظاهر لو تحرّك المحتوى بعد اللمسة', async ({ open }) => {
  const { page, errors } = await open({ html: read('index.html'), path: '/' });
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'late'; d.style.height = '160px'; document.querySelector('#tpl').before(d) });
  const b = page.locator('#tpl button.lkt:visible').first();
  const top = () => page.evaluate(() => Math.round(document.querySelector('#rs').getBoundingClientRect().top));
  const rest = async () => { let a = await top(); for (;;) { await page.waitForTimeout(300); const n = await top(); if (n === a) return n; a = n } };
  await b.evaluate(e => e.scrollIntoView({ block: 'center' }));
  await b.tap();
  await page.waitForTimeout(120);
  await page.evaluate(() => { document.querySelector('#late').style.height = '0' });
  await page.waitForTimeout(700);
  expect(Math.abs(await rest() - 84)).toBeLessThanOrEqual(2);
  // بعد ما يلمس الزائر الشاشة ما نرجّعه غصب
  await page.evaluate(() => { dispatchEvent(new Event('touchstart')); scrollBy({ top: 300, behavior: 'instant' }); document.querySelector('#late').style.height = '40px' });
  await page.waitForTimeout(700);
  expect(await rest()).toBeLessThan(0);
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

test('رمز التجربة مثل رمز المشترك: ما يظهر في الرابط مع أي قالب ولا داخل الحقيبة', async ({ open }) => {
  test.skip(!code(), 'مسودة محلية بدون رمز');
  const { page, errors } = await open({ html: read('p/index.html'), ready: '#c' }), answer = await wrap();
  await page.context().route('**/rpc/open_code', r => r.fulfill({ json: { ...answer, ends: new Date(Date.now() + 864e5).toISOString() }, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }));
  await page.goto('about:blank');
  await page.goto('https://mibdar.test/p/#k=' + code());
  await expect(page.locator('#tpl')).toBeVisible();
  await expect(page.getByText('نسخة تجربة')).toBeVisible();
  const leaks = await page.evaluate(async c => {
    const bad = [], buttons = [...document.querySelectorAll('#tpl button')];
    for (const b of buttons) { b.click(); await new Promise(r => setTimeout(r, 20)); if ((location.href + document.title).includes(c)) bad.push(b.textContent.slice(0, 30)); }
    return { count: buttons.length, bad };
  }, code());
  expect(leaks.count).toBeGreaterThan(40);
  expect(leaks.bad).toEqual([]);
  await page.waitForTimeout(500); // مؤقتات آخر قالب تخلص قبل ما تتبدل الصفحة
  await page.evaluate(() => document.getElementById('xkitgo').click());
  await page.waitForFunction(() => window.__kit);
  await page.evaluate(() => document.fonts.ready);
  expect(page.url().includes(code()), 'الرمز ظاهر في رابط الحقيبة').toBe(false);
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

// صفحة نتائج قياس الأثر: رابط المعلم السري يفتح الإجابات، فما يصير يطلع مطبوع أسفل ورقة الآيفون
test('قياس الأثر: رابط المعلم السري ما يظهر في الرابط', async ({ open }) => {
  const SECRET = 't.ABC123.QWERTY7890', KEY = 'QWERTY7890';
  const { page, errors } = await open({ html: read('q/index.html'), path: '/q/', ready: '#v-setup:not([hidden])' });
  const reply = body => r => r.fulfill({ json: body, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
  const measure = { tpl: 'found', title: 'رحلة وطن', school: 'الثانوية الأولى', grade: 'الصف الخامس', grp: 'طلاب', phase: 'pre' };
  await page.context().route('**/rpc/create_measure', reply({ code: 'ABC123', key: KEY }));
  await page.context().route('**/rpc/teacher_data', reply({ measure, responses: [] }));
  await page.context().route('**/rpc/get_measure', reply(measure));
  await page.context().route('**/rpc/delete_measure', reply(null));
  await page.evaluate(() => { navigator.clipboard.writeText = async t => { window.__copied = t; }; });
  const board = async why => { await expect(page.locator('#v-board'), why).toBeVisible(); expect(page.url(), why).not.toContain(KEY); };
  // قياس جديد
  await page.locator('#lic').fill('AAAAAAAAAA');
  await page.locator('#consent').check();
  await page.locator('#create').tap();
  await board('بعد الإنشاء');
  // النسخ يعطي الرابط السري كامل، ورابط الطلاب بدون المفتاح
  await page.locator('#copyT').tap();
  await expect.poll(() => page.evaluate(() => window.__copied)).toBe('https://mibdar.test/q/#' + SECRET);
  expect(await page.locator('#lnk').textContent()).toBe('https://mibdar.test/q/#ABC123');
  await page.reload();
  await board('بعد التحديث');
  // الرجوع لصفحة الإنشاء، ثم فتحه من قائمة الجهاز
  await page.goBack();
  await expect(page.locator('#v-setup')).toBeVisible();
  await page.locator('#mine a').tap();
  await board('من قائمة الجهاز');
  // رابط سري محفوظ من قبل، في جهاز جديد: يفتح ويدخل قائمة الجهاز
  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank');
  await page.goto('https://mibdar.test/q/#' + SECRET);
  await board('رابط محفوظ');
  await page.locator('#home').tap();
  await expect(page.locator('#v-setup')).toBeVisible();
  await expect(page.locator('#mine a')).toHaveCount(1);
  // رابط الطالب يبقى مثل ما هو
  await page.goto('https://mibdar.test/q/#ABC123');
  await expect(page.locator('#v-student')).toBeVisible();
  await page.goto('about:blank');
  await page.goto('https://mibdar.test/q/#' + SECRET);
  await board('قبل الحذف');
  await page.locator('#del').tap();
  await page.locator('#delY').tap();
  await expect(page.locator('#v-setup')).toBeVisible();
  await expect(page.locator('#mine a')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#v-setup')).toBeVisible();
  expect(errors).toEqual([]);
});

test('المجانية: كل دعوة للنسخة الكاملة تودّي للمتجر', async ({ open }) => {
  const { page, errors } = await open({ html: read('index.html'), path: '/' });
  const store = 'https://salla.sa/mibdar';
  await expect(page.locator('#wl-btn')).toHaveAttribute('href', store);
  await expect(page.locator('#mbr-ub')).toHaveAttribute('href', store);
  await expect(page.locator('.sec.lockd a')).toHaveAttribute('href', store);
  await page.evaluate(() => [...document.querySelectorAll('#tpl button.lkt')].find(b => !b.hidden).click());
  await expect(page.locator('.lockn a')).toHaveAttribute('href', store);
  expect(await page.locator('body').innerText()).not.toMatch(/اكتب «مبدار»/);
  await ok(page, errors);
});

test('الشات: جواب الأسعار يعطي رابط المتجر بدون مبالغ', async ({ open }) => {
  const { page, errors } = await open({ html: read('index.html'), path: '/' });
  await page.locator('#mbc-btn').tap();
  await page.locator('#mbc .ch').getByText('الأسعار', { exact: true }).tap();
  await expect(page.locator('#mbc .log a').last()).toHaveAttribute('href', 'https://salla.sa/mibdar');
  await expect(page.locator('#mbc .log a').last()).toHaveText('افتح متجر مبدار');
  const text = await page.locator('#mbc .log').innerText();
  expect(text).not.toMatch(/ريال|يفتح قريب/);
  await page.locator('#mbc .ch').getByText('القائمة').tap();
  for (const t of ['رشّح لي الأنسب', 'معلم/معلمة', 'ابتدائي', 'خطة مبادرة وحدة']) await page.locator('#mbc .ch').getByText(t, { exact: true }).tap();
  await expect(page.locator('#mbc .log a').last()).toHaveAttribute('href', 'https://salla.sa/mibdar');
  await ok(page, errors);
});
