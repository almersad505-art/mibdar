// الحقيبة على الآيفون: كل زر يجهز ملف PDF، لأن سفاري يطبع رابط الصفحة أسفل كل ورقة وما فيه خيار يخفيه.
// نقارن كل ورقة في الملف بنفس الورقة على الشاشة، قطعة قطعة: أي رسمة أو خط أو كلمة ضاعت تنكشف.
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { test, expect, full } = require('../lib/site');
const { KIT } = require('../lib/print');
const LIMIT = 35; // السليم أقصاه 28 (تنعيم الحروف)، والعيوب اللي جربناها فوق 45
const TONE = 17; // متوسط لون المربع: السليم أقصاه 15 (خطوط الجدول)، وحلقة ذهبية رفيعة ناقصة 19
const NAMES = { cover: 'الأغلفة', sign: 'لوحات اللجان', seat: 'بطاقات الجلوس', stick: 'ملصقات الطاولات', board: 'طقم السبورة', pass: 'التصاريح' };

async function openKit(open, soldiers, saved) {
  // الحقيبة تنفتح من الصفحة الكاملة مثل الجوال، لأن محوّل الـPDF يجي منها
  const r = await open({ html: await full(), device: 'iphone' });
  if (saved) await r.page.evaluate(s => localStorage.setItem('mibdar-exam-kit-v1', JSON.stringify(s)), saved);
  await r.page.evaluate(() => {
    navigator.canShare = () => true;
    navigator.share = async ({ files: [f] }) => { window.__shared = { name: f.name, type: f.type, data: await new Promise(ok => { const x = new FileReader(); x.onload = () => ok(x.result.split(',')[1]); x.readAsDataURL(f); }) }; };
    document.getElementById('xkitgo').click();
  });
  await r.page.waitForFunction(() => window.__kit); // آخر سطر في سكربت الحقيبة
  if (soldiers) await r.page.evaluate(() => document.querySelector('input[name="skin"][value="j"]').click());
  await r.page.evaluate(() => document.fonts.ready);
  return r;
}
async function savePdf(page, which) {
  const btn = page.locator('#' + KIT[which]);
  await btn.tap();
  await expect(btn).toHaveClass(/ready/, { timeout: 90000 });
  expect(await page.evaluate(() => window.__printed || 0), 'فتح نافذة الطباعة بدل الملف').toBe(0);
  await btn.tap();
  await page.waitForFunction(() => window.__shared);
  const f = await page.evaluate(() => { const s = window.__shared; window.__shared = null; return s; });
  expect(f.type).toBe('application/pdf');
  return { name: f.name, pdf: Buffer.from(f.data, 'base64') };
}
/** يحول الملف صور PNG بمقاس الشاشة */
function pages(pdf) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mibdar-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.pdf'), pdf);
    execFileSync('pdftoppm', ['-r', '96', '-png', path.join(dir, 'a.pdf'), path.join(dir, 'p')]);
    return fs.readdirSync(dir).filter(f => f.endsWith('.png')).sort().map(f => fs.readFileSync(path.join(dir, f)).toString('base64'));
  } finally { fs.rmSync(dir, { recursive: true }); }
}
/**
 * أكبر فرق بين الورقتين في أي مربع 32 بكسل (0 = متطابقين، 255 = أبيض وأسود).
 * نسمح بزحزحة بكسلين فقط، إلا شريط المثلثات (strips): سفاري يقرّب عرض المثلث، فنسمح له بنص مثلث.
 */
const worstTile = (page, a, b, strips) => page.evaluate(async ([a, b, strips]) => {
  const load = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; };
  const [x, y] = [await load(a), await load(b)], T = 16;
  // نصغّر الاثنين للنص: يختفي فرق تنعيم الحروف، ويبقى الشي الناقص
  const half = i => { const c = document.createElement('canvas'); c.width = y.width >> 1; c.height = y.height >> 1; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height); };
  const A = half(x), B = half(y), W = A.width, H = A.height; let worst = { diff: 0, tone: 0 };
  for (let ty = 2; ty + T + 2 <= H; ty += T / 2) for (let tx = 6; tx + T + 6 <= W; tx += T / 2) {
    const strip = strips.some(r => tx * 2 < r.right && (tx + T) * 2 > r.left && ty * 2 < r.bottom && (ty + T) * 2 > r.top);
    let best = Infinity, tone = Infinity;
    for (let dy = -1; dy <= 1; dy++) for (let dx = strip ? -6 : -1; dx <= (strip ? 6 : 1); dx++) {
      let s = 0; const sum = [0, 0, 0];
      for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const k = ((ty + j) * W + tx + i) * 4, m = ((ty + j + dy) * W + tx + i + dx) * 4; for (let c = 0; c < 3; c++) { const d = A.data[k + c] - B.data[m + c]; s += Math.abs(d); sum[c] += d; } }
      best = Math.min(best, s); tone = Math.min(tone, Math.max(...sum.map(Math.abs)));
    }
    const diff = Math.round(best / T / T / 0.3) / 10;
    if (diff > worst.diff) worst = { ...worst, diff, x: tx * 2, y: ty * 2 };
    const avg = Math.round(tone / T / T * 10) / 10;
    if (avg > worst.tone) worst = { ...worst, tone: avg, tx: tx * 2, ty: ty * 2 };
  }
  return worst;
}, [a, b, strips]);

/** يضغط الزر ويقارن كل ورقة في الملف بنفس الورقة على الشاشة */
async function sameAsScreen(page, which, name) {
  const { pdf } = await savePdf(page, which), out = pages(pdf);
  await page.setViewportSize({ width: 1400, height: 1200 });
  const sheets = await page.evaluate(() => { window.__s = [...document.querySelectorAll('.sheet')].filter(x => x.getBoundingClientRect().height > 0); return window.__s.length; });
  expect(out.length).toBe(sheets);
  for (let i = 0; i < sheets; i++) {
    const strips = await page.evaluate(async i => {
      document.getElementById('t-ref')?.remove();
      const h = document.createElement('div'); h.id = 't-ref'; h.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99999;direction:rtl';
      const s = window.__s[i].cloneNode(true); s.style.cssText = 'transform:none;margin:0;box-shadow:none;position:absolute;left:0;top:0'; h.append(s); document.body.append(h);
      await Promise.all([...s.querySelectorAll('img')].map(x => x.decode()));
      return [...s.querySelectorAll('.band,.sg .pat')].map(x => { const { left, right, top, bottom } = x.getBoundingClientRect(); return { left, right, top, bottom }; });
    }, i);
    const ref = (await page.locator('#t-ref .sheet').screenshot({ scale: 'css' })).toString('base64');
    const worst = await worstTile(page, ref, out[i], strips);
    expect(worst.diff, `ورقة ${i + 1}: فرق عند ${worst.x}،${worst.y}`).toBeLessThan(LIMIT);
    expect(worst.tone, `ورقة ${i + 1}: لون ناقص عند ${worst.tx}،${worst.ty}`).toBeLessThan(TONE);
  }
  return sheets;
}

for (const soldiers of [false, true]) for (const which of Object.keys(KIT)) {
  if (which === 'pass' && !soldiers) continue;
  test(`ملف ${NAMES[which]}${soldiers ? ' بتصميم جنودنا' : ''}: نفس الشاشة بالضبط`, async ({ open }) => {
    const { page, errors } = await openKit(open, soldiers);
    await sameAsScreen(page, which, `${which}-${soldiers}`);
    expect(errors).toEqual([]);
  });
}

const SOME = ['سعد القحطاني', 'عبدالرحمن بن عبدالعزيز بن محمد الشهراني', 'نورة العتيبي', 'Adam Smith', 'فهد بن خالد الدوسري'];
const list = n => Array.from({ length: n }, (_, i) => `${SOME[i % 5]}، ${1201 + i}`).join('\n');
const FILLED = {
  dept: 'الإدارة العامة للتعليم بمنطقة الرياض', office: 'مكتب التعليم بشمال الرياض', school: 'الثانوية الأولى',
  comms: [{ no: '3', name: 'لجنة الفيزياء', bld: 'المبنى الشرقي', floor: 'الثاني', cls: 'الثالث ثانوي', count: '9', names: list(9) }, { no: '12', name: '', bld: '', floor: 'الأرضي', cls: 'الأول ثانوي', count: '5', names: list(5) }],
};
// حقيبة معبّاة: لجنتين، أسماء قصيرة وطويلة، وأرقام جلوس
for (const soldiers of [false, true]) for (const which of ['seat', 'stick', 'sign', soldiers ? 'pass' : 'cover']) test(`ملف ${NAMES[which]}${soldiers ? ' بتصميم جنودنا' : ''} معبّى بالبيانات: نفس الشاشة بالضبط`, async ({ open }) => {
  const { page, errors } = await openKit(open, soldiers, FILLED);
  if (which !== 'cover') expect(await sameAsScreen(page, which, `full-${which}-${soldiers}`)).toBeGreaterThan(1);
  else await sameAsScreen(page, which, 'full-cover');
  expect(errors).toEqual([]);
});

test('تعديل بعد تجهيز الملف يلغي الملف القديم', async ({ open }) => {
  const { page } = await openKit(open, true);
  await page.locator('#prSign').tap();
  await expect(page.locator('#prSign')).toHaveClass(/ready/, { timeout: 90000 });
  await page.evaluate(() => { const i = document.querySelector('#comms input'); i.value = '7'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('#prSign')).not.toHaveClass(/ready/);
  await expect(page.locator('#prSign')).toContainText('اطبع لوحات اللجان');
});

test('لو تعطل محوّل الـPDF تفتح نافذة الطباعة', async ({ open }) => {
  const { page } = await openKit(open, false);
  await page.evaluate(() => { window.html2canvas = () => Promise.reject(new Error('تجربة')); });
  await page.locator('#prSign').tap();
  await page.waitForFunction(() => window.__printed, null, { timeout: 20000 });
  await expect(page.locator('#prSign')).toContainText('اطبع لوحات اللجان');
});
