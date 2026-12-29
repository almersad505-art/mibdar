// كل قالب × كل صفة × كل تذكير وتأنيث، على محرك الآيفون (WebKit) ومحرك السامسونج (Chromium).
const { test, expect, full, PEOPLE, who, become, visibleKeys, allKeys } = require('../lib/site');
const { layoutFaults, textFaults } = require('../lib/screen');

// قوالب بين منسوبي المدرسة، ما فيها طلاب. («رصد دقيق» للإداري يذكر الطلاب، فما هو منها)
const STAFF = ['qiyam', 'zad', 'newstaff', 'archive', 'waai', 'bareed'];
const ADMIN = ['attend', 'newstaff', 'archive', 'waai', 'bareed', 'zad', 'warm', 'qiyam', 'blank'];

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
  }
  expect(allKeys(html).filter(k => !seen.has(k))).toEqual([]);
  expect(seen.size).toBeGreaterThanOrEqual(51);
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
