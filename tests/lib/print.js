// يطبع الصفحة PDF بنموذج كل جوال، ويفحص الورق بالبكسل.
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { IOS_PRINT } = require('./phones');
const DPI = 96; // بكسل واحد = وحدة CSS وحدة

/** كل صفحات ملف PDF كصور RGB */
function raster(pdf) {
  const file = path.join(os.tmpdir(), `mibdar-${process.pid}-${Math.random().toString(36).slice(2)}.pdf`);
  fs.writeFileSync(file, pdf);
  try {
    const buf = execFileSync('pdftoppm', ['-r', String(DPI), file], { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] });
    const pages = [];
    for (let i = 0; i < buf.length;) {
      const head = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(buf.toString('latin1', i, i + 40)), width = +head[1], height = +head[2];
      i += head[0].length;
      pages.push({ width, height, data: buf.subarray(i, i + width * height * 3) });
      i += width * height * 3;
    }
    return pages;
  } finally { fs.unlinkSync(file); }
}

const isInk = (p, x, y) => { const i = (y * p.width + x) * 3; return p.data[i] < 243 || p.data[i + 1] < 243 || p.data[i + 2] < 243; };
/** عدد بكسلات الحبر في مستطيل */
function ink(p, x0, y0, x1, y1) {
  let n = 0;
  for (let y = Math.max(0, y0); y < Math.min(p.height, y1); y++) for (let x = Math.max(0, x0); x < Math.min(p.width, x1); x++) if (isInk(p, x, y)) n++;
  return n;
}
/** حدود المطبوع في الورقة، أو null إذا الورقة فاضية */
function box(p) {
  let x0 = p.width, y0 = p.height, x1 = -1, y1 = -1;
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (isInk(p, x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}
/** ألوان واضحة (مو رمادي) كنسبة من الحبر */
function coloured(p, x0, y0, x1, y1) {
  let c = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * p.width + x) * 3, a = p.data[i], b = p.data[i + 1], d = p.data[i + 2]; if (Math.max(a, b, d) - Math.min(a, b, d) > 30) c++; }
  return c;
}

/** ورقة الخطة أو الشهادات. الجوال ما يطبع الخلفيات إلا اللي مكتوب لها print-color-adjust، فنطفيها. */
async function printPage(page, phone) {
  if (phone === 'android') return raster(await page.pdf({ format: 'A4', printBackground: false }));
  await page.evaluate(() => { if (!document.getElementById('t-ios')) document.head.insertAdjacentHTML('beforeend', '<style id="t-ios">@page{size:auto;margin:0}@media print{.toc{columns:auto!important}}</style>'); });
  const { width, height } = IOS_PRINT.area(12);
  return raster(await page.pdf({ width: width + 'px', height: height + 'px', printBackground: false }));
}

/** ورقة من حقيبة الاختبارات بعد زر الطباعة (هامشها صفر) */
async function printKit(page, phone) {
  if (phone === 'android') {
    // نافذة أندرويد تفتح طولي دائماً، والحقيبة هي اللي تلف اللوحة
    return raster(await page.pdf({ format: 'A4', printBackground: false }));
  }
  await page.evaluate(() => { document.getElementById('pagesize').textContent = '@page{margin:0}'; });
  const { width, height } = IOS_PRINT.area(0); // طولي دائماً، حتى للوحات العرضية
  return raster(await page.pdf({ width: width + 'px', height: height + 'px', printBackground: false }));
}

/**
 * عيوب ورقة مطبوعة. top = بداية المحتوى بالبكسل (هامش الصفحة).
 * أندرويد يقرّب الكسور فيطلع أول بكسل من الورقة الجاية تحت الورقة الحالية: هذا سبب الخط الوردي والشرطة.
 * لذلك أول 2px من كل ورقة (بعد الأولى) لازم تكون فاضية.
 */
function paperFaults(pages, { top, android }) {
  const faults = [];
  pages.forEach((p, i) => {
    const b = box(p);
    if (!b || (b.y1 - b.y0) < 12) return faults.push(`ورقة ${i + 1} فاضية`);
    if (android && i && ink(p, 0, Math.ceil(top), p.width, Math.ceil(top) + 2)) faults.push(`ورقة ${i + 1}: أولها ملزوق بالحد، فيطلع خط تحت ورقة ${i}`);
  });
  return faults;
}

/** إطار الشهادة لازم يطلع كامل من الجهات الأربع */
function frameFaults(p) {
  const b = box(p);
  if (!b) return ['الشهادة فاضية'];
  const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1, faults = [];
  const m = 4, sides = { فوق: ink(p, b.x0, b.y0 + m, b.x1 + 1, b.y0 + m + 1) / w, تحت: ink(p, b.x0, b.y1 - m, b.x1 + 1, b.y1 - m + 1) / w, يسار: ink(p, b.x0 + m, b.y0, b.x0 + m + 1, b.y1 + 1) / h, يمين: ink(p, b.x1 - m, b.y0, b.x1 - m + 1, b.y1 + 1) / h };
  for (const [side, v] of Object.entries(sides)) if (v < .97) faults.push(`إطار الشهادة ناقص ${side}`);
  return faults;
}

const TOP = { android: 12 / 25.4 * DPI, iphone: 0 };
const show = (page, out) => page.evaluate(o => document.querySelector(`#out [data-o="${o}"]`).click(), out);

/** يطبع خطة القالب المفتوح ويرجّع عيوبها */
async function planFaults(page, phone) {
  await show(page, 'plan');
  const pages = await printPage(page, phone), faults = paperFaults(pages, { top: TOP[phone], android: phone === 'android' });
  // الغلاف لحاله لازم يطلع في ورقة وحدة
  const only = await page.addStyleTag({ content: '@media print{#paper>:not(.cover){display:none!important}}' });
  const cover = await printPage(page, phone);
  await only.evaluate(e => e.remove());
  if (cover.filter(box).length !== 1) faults.push(`الغلاف طلع في ${cover.length} ورقات`);
  else if (!coloured(cover[0], 60, 60, cover[0].width - 60, 160)) faults.push('ألوان الغلاف ما انطبعت');
  return faults;
}

/** النقطة الخضراء فوق الشهادة خلفية ملونة: أول شي يختفي إذا الجوال ما طبع الخلفيات */
function greenDot(p) {
  let n = 0;
  for (let i = 0; i < p.width * (p.height >> 1) * 3; i += 3) if (p.data[i + 1] > p.data[i] + 5 && p.data[i + 1] > p.data[i + 2] + 35) n++;
  return n;
}

/** يطبع شهادات القالب المفتوح: كل شهادة في ورقة، بإطار كامل وألوانها */
async function certFaults(page, phone) {
  await show(page, 'certs');
  const want = await page.locator('#paper .cert').count(), pages = await printPage(page, phone);
  if (pages.length !== want) return [`${want} شهادات طلعت في ${pages.length} ورقات`];
  const faults = paperFaults(pages, { top: TOP[phone], android: phone === 'android' });
  pages.forEach((p, i) => {
    faults.push(...frameFaults(p).map(f => `شهادة ${i + 1}: ${f}`));
    if (greenDot(p) < 40) faults.push(`شهادة ${i + 1}: ألوانها ما انطبعت`);
  });
  return faults;
}

const KIT = { cover: 'prCover', sign: 'prSign', seat: 'prSeat', stick: 'prStick', board: 'prBoard', pass: 'prPass' };
/** يضغط زر الطباعة في الحقيبة، ويقارن عدد الأوراق المصممة بالمطبوعة */
async function kitFaults(page, phone, which) {
  const want = await page.evaluate(async id => {
    window.__printed = 0; document.getElementById(id).click();
    for (let i = 0; i < 200 && !window.__printed; i++) await new Promise(r => setTimeout(r, 50));
    return window.__printed;
  }, KIT[which]);
  if (!want) return ['زر الطباعة ما فتح نافذة الطباعة'];
  await page.emulateMedia({ media: 'print' });
  const sheets = await page.evaluate(() => [...document.querySelectorAll('.sheet')].filter(x => x.getBoundingClientRect().height > 0).length);
  const fades = phone !== 'iphone' ? 0 : await page.evaluate(() => {
    const clear = (e, pseudo) => { const s = getComputedStyle(e, pseudo); return s.display !== 'none' && s.content !== 'none' && /gradient\(.*rgba\(/.test(s.backgroundImage); };
    return [...document.querySelectorAll('.sheet *')].filter(e => e.getBoundingClientRect().height > 0 && (clear(e) || clear(e, '::before') || clear(e, '::after'))).length;
  });
  await page.emulateMedia({ media: null });
  const pages = await printKit(page, phone), faults = [];
  if (fades) faults.push(`${fades} تدرج شفاف: الآيفون يطبعه أسود`);
  if (pages.length !== sheets) faults.push(`${sheets} تصميم طلع في ${pages.length} ورقات`);
  pages.forEach((p, i) => { if (!box(p)) faults.push(`ورقة ${i + 1} فاضية`); });
  // على الآيفون كل ورقة مصغّرة وحولها فراغ، فالحبر الملزوق بحد الورقة معناه إنها مقصوصة
  if (phone === 'iphone') pages.forEach((p, i) => { if (ink(p, 0, 0, 1, p.height) || ink(p, p.width - 1, 0, p.width, p.height)) faults.push(`ورقة ${i + 1} مقصوصة من الجنب`); });
  return faults;
}

module.exports = { raster, box, ink, coloured, printPage, planFaults, certFaults, kitFaults, KIT };
