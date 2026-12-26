// بنك الأخطاء: كل عيب مسكه جوال حقيقي نرجّعه متعمدين، ونتأكد إن الفحص يمسكه بنفس النتيجة اللي طلعت على الجوال.
// لو واحد من هذي نجح بدون ما يُكشف، يعني الفحص نفسه خربان وما نثق بأخضره.
// عيب جديد من جوال حقيقي؟ أضفه هنا أول، شوفه يفشل، ثم صلّح.
const { test, expect, full, become } = require('../lib/site');
const { kitSlot } = require('../lib/source');
const { planFaults, certFaults, kitFaults } = require('../lib/print');
const { layoutFaults, textFaults } = require('../lib/screen');

const swap = (s, from, to) => { const n = s.split(from).length - 1; if (n !== 1) throw new Error(`الكود تغيّر (${n}): حدّث بنك الأخطاء «${String(from).slice(0, 60)}»`); return s.replace(from, () => to); };
const css = (s, rule) => s.replace('</head>', () => `<style>${rule}</style></head>`);
const TEACHER = { role: 'معلم', gen: 'f', students: 'f' };
const openWith = async (open, html, device, k = 'attendt') => {
  const r = await open({ html, device });
  await become(r.page, TEACHER);
  await r.page.evaluate(k => document.querySelector(`#tpl [data-k="${k}"]`).click(), k);
  return r.page;
};
const has = (faults, re) => expect(faults.join(' | ')).toMatch(re);

test('26 ديسمبر، آيفون: 3 شهادات طلعت 6 ورقات (الارتفاع بالمليمتر)', async ({ open }) => {
  const html = swap(await full(), 'min-height:auto;aspect-ratio:1/1.34', 'min-height:230mm');
  has(await certFaults(await openWith(open, html, 'iphone'), 'iphone'), /3 شهادات طلعت في 6 ورقات/);
});

test('26 ديسمبر، سامسونج: خط وردي تحت الشهادة', async ({ open }) => {
  const html = swap(await full(), '.paper .cert{margin-top:3px}', '');
  has(await certFaults(await openWith(open, html, 'android'), 'android'), /خط تحت ورقة 1/);
});

test('26 ديسمبر، سامسونج: شرطة أسفل ورقة الخطة', async ({ open }) => {
  const html = swap(await full(), '.pages .pg{break-inside:avoid;border:0;margin:0 0 19px;padding:3px 0 0}', '.pages .pg{break-inside:avoid;border:0;margin:0 0 22px;padding:0}');
  has(await planFaults(await openWith(open, html, 'android'), 'android'), /خط تحت ورقة/);
});

test('26 ديسمبر، سامسونج: خط التواقيع يطلع أسفل الورقة اللي قبلها (مسكه الفحص نفسه)', async ({ open }) => {
  const html = swap(await full(), '.paper .sig{padding-top:3px}', '');
  has(await planFaults(await openWith(open, html, 'android', 'zad'), 'android'), /خط تحت ورقة 6/);
});

test('26 ديسمبر: ألوان الشهادة ما انطبعت', async ({ open }) => {
  const html = swap(await full(), '.paper .cert,.paper .cert *{-webkit-print-color-adjust:exact;print-color-adjust:exact}', '');
  has(await certFaults(await openWith(open, html, 'android'), 'android'), /ألوانها ما انطبعت/);
});

// نفس النسخ اللي طبعها خالد من الآيفون 25 ديسمبر: k=0.84 نزلت على ورقتين، وk=0.78 دخلت في ورقة
for (const [k, sheets] of [['1', 2], ['.84', 2], ['.78', 1]]) test(`25 ديسمبر، آيفون: بطاقات الجلوس بتصغير ${k} تطلع في ${sheets}`, async ({ open }) => {
  const html = swap(kitSlot(await full()).kit, 'k = .78', 'k = ' + k);
  const { page } = await open({ html, device: 'iphone', ready: '#prSeat' }), faults = await kitFaults(page, 'iphone', 'seat');
  if (sheets === 1) expect(faults).toEqual([]); else has(faults, /1 تصميم طلع في 2 ورقات/);
});

// نافذة طباعة الآيفون الحقيقية 26 ديسمبر: لوحة اللجنة نص ورقة ومقصوصة، وطقم السبورة كلماته مقطوعة، والصورة سودا
for (const which of ['sign', 'board']) test(`26 ديسمبر، آيفون: اللوحة العرضية مقصوصة لأنها ما تلف (${which})`, async ({ open }) => {
  const html = swap(kitSlot(await full()).kit, "w.classList.toggle('ir', x.classList.contains('l'));", '')
    .replace("w.style.setProperty('--hw', '-397px')", "w.style.setProperty('--hw', x.classList.contains('l') ? '-561.5px' : '-397px')");
  const { page } = await open({ html, device: 'iphone', ready: '#prSeat' });
  has(await kitFaults(page, 'iphone', which), /مقصوصة من الجنب/);
});

test('26 ديسمبر، آيفون: صورة الجندي تطلع سودا (تدرج شفاف فوقها)', async ({ open }) => {
  const html = swap(kitSlot(await full()).kit, "await bakePhotos(vis);", ";");
  const { page } = await open({ html, device: 'iphone', ready: '#prSeat' });
  await page.evaluate(() => document.querySelector('input[name="skin"][value="j"]').click());
  has(await kitFaults(page, 'iphone', 'sign'), /تدرج شفاف/);
});

test('إطار شهادة مقصوص من الجنب', async ({ open }) => {
  const page = await openWith(open, css(await full(), '@media print{.paper .cert{width:110%!important}}'), 'android');
  has(await certFaults(page, 'android'), /إطار الشهادة ناقص/);
});

test('شاشة: عنصر طالع برا الجوال ونص مقصوص', async ({ open }) => {
  has(await layoutFaults(await openWith(open, css(await full(), '#admhint{width:130vw}'), 'android')), /طالع برا الشاشة/);
  has(await layoutFaults(await openWith(open, css(await full(), '.tpl button small{white-space:nowrap;overflow:hidden;width:40px}'), 'android')), /نص مقصوص/);
});

test('15 ديسمبر: القالب يحتاج لمستين', async ({ open }) => {
  const src = await full(), end = src.lastIndexOf('</body>');
  const html = src.slice(0, end) + '<script>{const once=new Set();document.querySelector("#tpl").addEventListener("click",e=>{const b=e.target.closest("button");if(b&&!once.has(b)){once.add(b);e.stopImmediatePropagation()}},true)}</script>' + src.slice(end);
  const { page } = await open({ html, device: 'android' });
  await page.locator('#tpl [data-k="read"]').tap();
  expect(await page.locator('#tpl [aria-pressed="true"]').getAttribute('data-k')).not.toBe('read');
});

test('الكلام: صيغة غلط، وكلام ناقص، وشرطة', () => {
  const f = { gen: 'f', students: 'f' }, m = { gen: 'm', students: 'm' };
  has(textFaults('توزع المعلم البطاقات', f), /مذكرة/);
  has(textFaults('يوزع البطاقات على الطالبات', m), /مؤنثة/);
  has(textFaults('تُمنح {الطالب} تقديراً', f), /كلام ناقص/);
  has(textFaults('المدة: undefined', m), /كلام ناقص/);
  has(textFaults('اسم المعلم/ة', { gen: 'm', students: 'f' }), /شرطة/);
  expect(textFaults('توزع المعلمة البطاقات على الطالبات، والتعلم مستمر', f)).toEqual([]);
});
