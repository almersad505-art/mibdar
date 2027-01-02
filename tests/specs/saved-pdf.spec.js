// زر «حفظ PDF»: عدد الصفحات ومقاسها لكل القوالب، وملفات حقيقية تنزل وتنفتح لعينة منها.
const fs = require('fs');
const { test, expect, full, become, visibleKeys, who } = require('../lib/site');
const { raster, box, coloured } = require('../lib/print');

const PAGE = 1123;
/** يبني كل ملف بدون رسم الصور، ويرجّع ارتفاع كل صفحة: سريع لكل القوالب */
const measure = (page, keys, layout) => page.evaluate(async ({ keys, layout }) => {
  let pages = [];
  window.html2canvas = async g => { pages.push({ h: Math.round(g.getBoundingClientRect().height), text: g.textContent.length, secs: [...g.querySelectorAll('section.pg')].map(e => e.id + ':' + Math.round(e.getBoundingClientRect().height)).join(' '), acts: [...g.querySelectorAll('thead tr')].filter(t => t.cells.length === 3 && t.cells[0].textContent === 'النشاط').map(t => Math.round(t.cells[0].getBoundingClientRect().width)), toc: !!g.querySelector('.toc') && ![...g.querySelectorAll('.toc a')].every(a => /ص \d/.test(a.textContent)) }); const c = document.createElement('canvas'); c.width = c.height = 8; return c; };
  HTMLAnchorElement.prototype.click = () => {}; window.mbRate = null;
  const out = {};
  for (const k of keys) for (const o of ['plan', 'certs']) {
    document.querySelector(`#tpl [data-k="${k}"]`).click();
    const l = document.getElementById('f-layout'); if (l.value !== layout) { l.value = layout; l.dispatchEvent(new Event('input', { bubbles: true })); }
    document.querySelector(`#out [data-o="${o}"]`).click();
    pages = [];
    const b = document.getElementById('pdf'); b.click();
    for (let i = 0; i < 400 && !b.classList.contains('ready'); i++) await new Promise(r => setTimeout(r, 5));
    out[k + ' ' + o] = { pages, ready: b.classList.contains('ready'), certs: document.querySelectorAll('#paper .cert').length };
    b.click(); // «نزّل الملف»: ينهي الملف الحالي قبل القالب الجاي (التنزيل نفسه موقوف فوق)
    for (let i = 0; i < 400 && b.classList.contains('ready'); i++) await new Promise(r => setTimeout(r, 5));
  }
  return out;
}, { keys, layout });

for (const p of [{ role: 'معلم', gen: 'f', students: 'f' }, { role: 'معلم', gen: 'm', students: 'm' }, { role: 'إداري', gen: 'f', students: 'f' }, { role: 'طالب', gen: 'm', students: 'm' }]) for (const layout of ['pages', 'compact']) {
  test(`صفحات ملف ${who(p)} (${layout === 'pages' ? 'بغلاف' : 'مختصر'})`, async ({ open }) => {
    const { page, errors } = await open({ html: await full() });
    await become(page, p);
    const faults = [];
    for (const [k, r] of Object.entries(await measure(page, await visibleKeys(page), layout))) {
      if (!r.ready) { faults.push(`${k}: الملف ما انتهى`); continue; }
      r.pages.forEach((x, i) => { if (x.h > PAGE) faults.push(`${k} صفحة ${i + 1}: أطول من الورقة بـ${x.h - PAGE}px`); if (x.text < 20) faults.push(`${k} صفحة ${i + 1} فاضية`); if (x.toc) faults.push(`${k}: الفهرس ناقص أرقام صفحات`); });
      if (k.endsWith('certs') && r.pages.length !== r.certs) faults.push(`${k}: ${r.certs} شهادات في ${r.pages.length} صفحات`);
      if (k.endsWith('plan') && (r.pages.length < 2 || r.pages.length > 9)) faults.push(`${k}: ${r.pages.length} صفحات`);
    }
    expect(faults).toEqual([]);
    expect(errors).toEqual([]);
  });
}

// آيفون حقيقي (2 يناير 2027): سفاري ضيّق عمود «النشاط»، فطال الجدول وطلعت خطة الإخلاء 7 صفحات بدل 6
test('جدول الأنشطة: عمود النشاط ما يضيق، وخطة الإخلاء 6 صفحات', async ({ open }) => {
  const { page, errors } = await open({ html: await full() });
  await become(page, { role: 'إداري', gen: 'f', students: 'f' });
  const keys = ['sevac', 'sbuild', 'sfix', 'swater', 'warm'];
  // الاسم مع العائلة يضيّق الجداول أكثر، فنفحص به كذلك
  await page.evaluate(() => { const i = document.getElementById('f-teacher'); i.value = 'عبدالرحمن القحطاني'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  const long = await measure(page, ['sevac'], 'pages');
  expect(long['sevac plan'].pages.length, long['sevac plan'].pages.map(p => p.secs).join(' | ')).toBe(6);
  await page.evaluate(() => { const i = document.getElementById('f-teacher'); i.value = 'نورة'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  const r = await measure(page, keys, 'pages');
  const tall = r['sevac plan'].pages.map(p => p.secs).join(' | '); // طول كل قسم، ليبان وين الزيادة إذا فشل
  expect(r['sevac plan'].pages.length, tall).toBe(6);
  for (const k of keys) {
    const w = r[k + ' plan'].pages.flatMap(p => p.acts);
    expect(w.length, k).toBeGreaterThan(0);
    for (const x of w) expect(x, k).toBeGreaterThanOrEqual(80);
  }
  expect(errors).toEqual([]);
});

/** يحفظ مثل المستخدم: لمسة تجهّز ولمسة تنزّل */
async function save(page) {
  await page.locator('#pdf').tap();
  await expect(page.locator('#pdf')).toHaveClass(/ready/, { timeout: 60000 });
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#pdf').tap({ force: true })]); // الزر ينبض، فما نستنى يوقف
  const file = fs.readFileSync(await d.path());
  expect(file.subarray(0, 5).toString()).toBe('%PDF-');
  return raster(file);
}

for (const k of ['found', 'attendt', 'qiyam']) test(`ملف حقيقي: ${k}`, async ({ open }) => {
  const { page, errors } = await open({ html: await full() });
  await page.locator(`#tpl [data-k="${k}"]`).tap();
  const pages = await save(page);
  expect(pages.length).toBeGreaterThan(4);
  expect(pages.map((p, i) => box(p) ? '' : `صفحة ${i + 1} فاضية`).filter(Boolean)).toEqual([]);
  expect(coloured(pages[0], 0, 0, pages[0].width, 300), 'نقش الغلاف').toBeGreaterThan(50000);
  expect(errors).toEqual([]);
});

test('ملف الشهادات بكل الخلفيات (سفاري كان يفشل فيها)', async ({ open }) => {
  const { page, errors } = await open({ html: await full() });
  await page.evaluate(() => { const n = document.querySelector('#cbox [data-c="names"]'); n.value = n.value.split('\n')[0]; n.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.evaluate(() => { window.mbRate = null; }); // نافذة التقييم تطلع بعد أول ملف وتغطي الزر
  const inkOf = {};
  for (const bg of ['none', 'isl', 'najd', 'sun']) {
    await page.evaluate(bg => { document.querySelector('#cbox').open = true; document.querySelector(`#bgp [data-bg="${bg}"]`).click(); document.querySelector('#out [data-o="certs"]').click(); }, bg);
    const pages = await save(page);
    expect(pages.length).toBe(1);
    const p = pages[0];
    inkOf[bg] = coloured(p, 80, 80, p.width - 80, p.height - 80);
    await page.evaluate(() => document.querySelector('.tabs [data-t="ed"]').click());
  }
  // كل خلفية لازم تبان في الملف فعلاً، مو بس على الشاشة
  for (const bg of ['isl', 'najd', 'sun']) expect(inkOf[bg], bg).toBeGreaterThan(inkOf.none * 1.02 + 200);
  expect(errors).toEqual([]);
});
