const fs = require('fs'), path = require('path');
const { test: base, expect } = require('@playwright/test');
const { ROOT, read, full, kitSlot } = require('./source');
const { IPHONE, GALAXY, asIOS } = require('./phones');

const HOST = 'https://mibdar.test';
const fonts = new Map();
const TYPES = { '.js': 'text/javascript', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.html': 'text/html; charset=utf-8' };

/** يفتح صفحة من المستودع بدون إنترنت، ما عدا خطوط قوقل (بدونها المقاسات غلط) */
async function serve(context, pages) {
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === HOST) {
      if (pages[url.pathname] !== undefined) return route.fulfill({ body: pages[url.pathname], contentType: TYPES['.html'] });
      const file = path.join(ROOT, url.pathname);
      if (file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({ path: file, contentType: TYPES[path.extname(file)] });
      return route.fulfill({ status: 404, body: '' });
    }
    if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
      const key = url.href;
      if (!fonts.has(key)) {
        let res;
        for (let i = 0; i < 3 && !(res && res.ok()); i++) res = await route.fetch().catch(() => null);
        if (!res || !res.ok()) return route.abort();
        fonts.set(key, { status: 200, headers: { 'content-type': res.headers()['content-type'], 'access-control-allow-origin': '*' }, body: await res.body() });
      }
      return route.fulfill(fonts.get(key));
    }
    return route.abort();
  });
}

/** أخطاء الصفحة. فشل الشبكة المقصود (إحنا قاطعين الإنترنت) ما ينحسب خطأ. */
function watch(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|access control|Fetch API cannot load|Cancelled load/i.test(m.text())) errors.push(m.text()); });
  return errors;
}

const test = base.extend({
  /** الجوال اللي يمثله المتصفح: سفاري = آيفون، كروم = جالكسي */
  phone: [async ({ browserName }, use) => use(browserName === 'webkit' ? 'iphone' : 'android'), { scope: 'test' }],

  /** open({html, path, device, colorScheme}): يفتح الصفحة ويرجع {page, errors} */
  open: async ({ browser, phone }, use) => {
    const made = [];
    await use(async ({ html, path: at = '/p/', device = phone, colorScheme = 'light', ready = '#tpl', pages = {} }) => {
      const context = await browser.newContext({ ...(device === 'iphone' ? IPHONE : GALAXY), colorScheme, locale: 'ar-SA', timezoneId: 'Asia/Riyadh', acceptDownloads: true });
      made.push(context);
      await serve(context, { [at]: device === 'iphone' ? asIOS(html) : html, ...pages });
      await context.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
      const page = await context.newPage(), errors = watch(page);
      await page.goto(HOST + at);
      if (ready) await page.locator(ready).first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      return { page, errors };
    });
    await Promise.all(made.map(c => c.close()));
  },
});

/** الصفات الأساسية. كل وحدة مع كل تركيبات التذكير والتأنيث (صاحب الخطة × الطلاب) */
const PEOPLE = ['معلم', 'إداري', 'طالب'].flatMap(role => ['m', 'f'].flatMap(gen => ['m', 'f'].map(students => ({ role, gen, students }))));
const FEMALE = { 'معلم': 'معلمة', 'إداري': 'إدارية', 'طالب': 'طالبة' };
const who = p => `${p.gen === 'f' ? FEMALE[p.role] : p.role} مع ${p.students === 'f' ? 'طالبات' : 'طلاب'}`;

/** يعبّي الصفة مثل المستخدم: يختار من القوائم */
async function become(page, p) {
  await page.evaluate(p => {
    const set = (id, v) => { const e = document.getElementById(id); if (e.value === v) return; e.value = v; if (e.value !== v) throw new Error('الخيار مو موجود: ' + v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
    set('f-gen', p.gen); set('f-role', p.gen === 'f' ? p.f : p.role); set('f-sf', p.students); set('f-start', '2027-01-17');
  }, { ...p, f: FEMALE[p.role] });
  // الصفحة تبدّل الأزرار بمؤقّت. ننتظر بمؤقّت من داخلها، لأن وقت الفاحص يسبقها إذا الجهاز مضغوط (آيفون، PR 46)
  await page.evaluate(() => new Promise(r => setTimeout(r, 50)));
}

const visibleKeys = page => page.$$eval('#tpl button:not(.lkt)', b => b.filter(x => !x.hidden).map(x => x.dataset.k));
const allKeys = html => [...html.matchAll(/<button type="button" data-k="([a-z]+)"/g)].map(m => m[1]);

module.exports = { test, expect, HOST, read, full, kitSlot, PEOPLE, who, become, visibleKeys, allKeys };
