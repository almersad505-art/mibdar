// كل قالب × كل صفة × كل تذكير وتأنيث، على محرك الآيفون (WebKit) ومحرك السامسونج (Chromium).
const { test, expect, full, PEOPLE, who, become, visibleKeys, allKeys } = require('../lib/site');
const { layoutFaults, textFaults } = require('../lib/screen');

// قوالب بين منسوبي المدرسة، ما فيها طلاب. («رصد دقيق» و«طريقنا آمن» للإداري يذكرون الطلاب، فما هم منها)
const STAFF = ['qiyam', 'zad', 'ready', 'sbuild', 'sfix', 'swater', 'swc', 'sohda', 'newstaff', 'archive', 'waai', 'bareed'];
// مجموعات المبنى مسؤوليتها على الإداري، فما تظهر لغيره (طلب خالد، 1 يناير)
const SAFETY_ADMIN = ['sbuild', 'sfix', 'sevac', 'swater', 'swc', 'sohda'];
const ADMIN = ['attend', 'newstaff', 'archive', 'waai', 'bareed', 'zad', 'warm', 'qiyam', 'ready', 'sbuild', 'sevac', 'sfix', 'swater', 'swc', 'sohda', 'blank'];

for (const p of PEOPLE) {
  test(`${who(p)}: كل القوالب`, async ({ open }) => {
    const { page, errors } = await open({ html: await full() });
    await become(page, p);
    const keys = await visibleKeys(page), faults = [];
    for (const k of keys) {
      const shown = await page.evaluate(k => {
        document.querySelector(`#tpl [data-k="${k}"]`).click();
        const text = o => { document.querySelector(`#out [data-o="${o}"]`).click(); return document.getElementById('paper').textContent; };
        const cover = () => (document.querySelector('#paper .cover.full h1') || {}).textContent;
        const plan = text('plan'), title = cover(), sections = document.querySelectorAll('#paper .pg').length;
        return { plan, title, sections, certs: text('certs'), on: document.querySelector('#tpl [aria-pressed="true"]')?.dataset.k };
      }, k);
      if (shown.on !== k) faults.push(`${k}: ما انفتح`);
      if (shown.sections < 13) faults.push(`${k}: أقسامه ${shown.sections}`);
      if (!shown.title) faults.push(`${k}: بدون اسم على الغلاف`);
      if (k !== 'blank') for (const [part, t] of [['الخطة', shown.plan], ['الشهادات', shown.certs]]) faults.push(...textFaults(t, p, { staff: STAFF.includes(k) }).map(f => `${k} ${part}: ${f}`));
    }
    expect(faults).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('كل قالب يظهر لصفة وحدة على الأقل، والإداري ما يشوف إلا مبادراته', async ({ open }) => {
  const html = await full(), { page } = await open({ html }), seen = new Set();
  for (const p of PEOPLE) {
    await become(page, p);
    const keys = await visibleKeys(page);
    keys.forEach(k => seen.add(k));
    if (p.role === 'إداري') expect(keys.filter(k => !ADMIN.includes(k)), who(p)).toEqual([]);
    expect(SAFETY_ADMIN.filter(k => keys.includes(k)), who(p)).toEqual(p.role === 'إداري' ? SAFETY_ADMIN : []);
  }
  expect(allKeys(html).filter(k => !seen.has(k))).toEqual([]);
  expect(seen.size).toBeGreaterThanOrEqual(60);
});

for (const colorScheme of ['light', 'dark']) {
  test(`لمسة وحدة تفتح القالب، بدون سحب للجنب ولا نص مقصوص (${colorScheme === 'dark' ? 'ليلي' : 'نهاري'})`, async ({ open }) => {
    const { page, errors } = await open({ html: await full(), colorScheme }), faults = [];
    const add = (k, list) => faults.push(...list.map(f => `${k}: ${f}`));
    add('أول فتح', await layoutFaults(page));
    for (const k of await visibleKeys(page)) {
      await page.locator(`#tpl [data-k="${k}"]`).tap();
      if (await page.locator('#tpl [aria-pressed="true"]').getAttribute('data-k') !== k) { faults.push(`${k}: ما انفتح من أول لمسة`); continue; }
      await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); document.querySelector('#out [data-o="plan"]').click(); });
      add(`${k} تعبئة`, await layoutFaults(page));
      await page.evaluate(() => document.querySelector('.tabs [data-t="pv"]').click());
      add(`${k} معاينة`, await layoutFaults(page));
      await page.evaluate(() => document.querySelector('#out [data-o="certs"]').click());
      add(`${k} شهادات`, await layoutFaults(page));
      await page.evaluate(() => document.querySelector('.tabs [data-t="ed"]').click());
    }
    expect([...new Set(faults)]).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('زر «تراجع» يرجّع القالب السابق', async ({ open }) => {
  const { page } = await open({ html: await full() });
  await page.locator('#tpl [data-k="read"]').tap();
  await page.locator('#tpl [data-k="flag"]').tap();
  await page.locator('#undo').tap();
  await expect(page.locator('#tpl [aria-pressed="true"]')).toHaveAttribute('data-k', 'read');
});

// بنود المعلم وتوقيع رائد النشاط كانت تطلع في خطط الإداري (انكشفت من ملف PDF على الآيفون، 29 ديسمبر)
test('الإداري والمساعد والسكرتير: جداراتهم وتوقيعهم وصفتهم على الأزرار', async ({ open }) => {
  const { page, errors } = await open({ html: await full() }), faults = [];
  for (const [m, f] of [['إداري', 'إدارية'], ['مساعد إداري', 'مساعدة إدارية'], ['سكرتير', 'سكرتيرة']]) for (const gen of ['m', 'f']) {
    const role = gen === 'f' ? f : m;
    const bad = await page.evaluate(async ({ role, gen }) => {
      const set = (id, v) => { const e = document.getElementById(id); e.value = v; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); return new Promise(r => setTimeout(r, 30)); };
      await set('f-gen', gen); await set('f-role', role);
      const out = [];
      for (const b of document.querySelectorAll('#tpl button:not([hidden])')) {
        const k = b.dataset.k; b.click();
        const items = [...document.querySelectorAll('#sec-13 tbody tr')].map(r => r.cells[0].textContent);
        if (!items.length || items.some(t => !/^[1-6]\. (حس المسؤولية|التعاون|التواصل|تحقيق النتائج|تطوير الموظفين|الارتباط الوظيفي)$/.test(t))) out.push(`${k}: ${items}`);
        const sig = document.querySelector('#paper .sig').textContent;
        if (!sig.includes(gen === 'f' ? 'وكيلة المدرسة' : 'وكيل المدرسة') || /رائد/.test(sig)) out.push(`${k}: ${sig}`);
        if (['attend', 'newstaff', 'archive', 'waai', 'bareed'].includes(k) && !b.querySelector('small').textContent.startsWith(role + ' · ')) out.push(`${k}: ${b.textContent}`);
      }
      return out;
    }, { role, gen });
    faults.push(...bad.map(x => `${role} ${x}`));
  }
  expect(faults).toEqual([]);
  expect(errors).toEqual([]);
});
