// الطباعة من الجوال مباشرة: كل قالب، خطة وشهادات، بنموذج الآيفون ونموذج السامسونج.
const { test, expect, full, become, visibleKeys, who } = require('../lib/site');
const { planFaults, certFaults } = require('../lib/print');

const PHONES = { iphone: 'آيفون', android: 'سامسونج' }, PARTS = 4;
const RUNS = [{ role: 'معلم', gen: 'f', students: 'f' }, { role: 'معلم', gen: 'm', students: 'm' }].flatMap(p => [0, 1, 2, 3].map(part => ({ p, part })));
RUNS.push({ p: { role: 'إداري', gen: 'f', students: 'f' }, part: null }, { p: { role: 'إداري', gen: 'm', students: 'm' }, part: null });

for (const phone of Object.keys(PHONES)) for (const { p, part } of RUNS) {
  test(`${PHONES[phone]}: ورق ${who(p)}${part === null ? '' : ` (${part + 1} من ${PARTS})`}`, async ({ open }) => {
    const { page, errors } = await open({ html: await full(), device: phone });
    await become(page, p);
    const keys = (await visibleKeys(page)).filter((_, i) => part === null || i % PARTS === part), faults = [];
    for (const k of keys) {
      await page.evaluate(k => document.querySelector(`#tpl [data-k="${k}"]`).click(), k);
      faults.push(...(await planFaults(page, phone)).map(f => `${k} خطة: ${f}`), ...(await certFaults(page, phone)).map(f => `${k} شهادات: ${f}`));
    }
    expect(faults).toEqual([]);
    expect(errors).toEqual([]);
  });
}
