// عيوب الشاشة: سحب للجنب، ونص مقصوص، وكلام ناقص أو بصيغة غلط. تشتغل داخل الصفحة.

/** يرجّع عيوب المقاس في الظاهر من الصفحة */
const layoutFaults = page => page.evaluate(() => {
  const faults = new Set(), W = document.documentElement.clientWidth;
  const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : '') + (e.dataset && e.dataset.k ? `[${e.dataset.k}]` : '');
  if (document.documentElement.scrollWidth > W + 1) faults.add('الصفحة تنسحب للجنب');
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('svg') && e.tagName !== 'svg' || /^(SCRIPT|STYLE|OPTION|OPTGROUP|DATALIST)$/.test(e.tagName)) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (r.width < 2 || r.height < 2 || s.visibility === 'hidden' || s.opacity === '0') continue;
    // body فيه overflow-x:clip فالعنصر الطالع برا ما يبان بالسحب، بس ينقص
    if ((r.right > W + 1.5 || r.left < -1.5) && s.position !== 'fixed') {
      let p = e.parentElement, held = false;
      for (; p && p !== document.body; p = p.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) { held = true; break; }
      if (!held) faults.add('طالع برا الشاشة: ' + name(e));
    }
    const text = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!text || /^(TEXTAREA|SELECT)$/.test(e.tagName)) continue;
    if (/(hidden|clip)/.test(s.overflowX + s.overflowY) && s.textOverflow !== 'ellipsis' && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 3)) faults.add('نص مقصوص: ' + name(e));
    // الكلام نفسه: يطلع من صندوق يقصّه؟
    const range = document.createRange(); range.selectNodeContents(e); const t = range.getBoundingClientRect();
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p); if (!/(hidden|clip)/.test(c.overflowX)) continue;
      const b = p.getBoundingClientRect();
      if (t.width && (t.right > b.right + 2 || t.left < b.left - 2)) faults.add(`نص مقصوص: ${name(e)} داخل ${name(p)}`);
      break;
    }
  }
  return [...faults].slice(0, 12);
});

const L = '\\u0621-\\u064A\\u064B-\\u0652';
const word = w => new RegExp(`(?:^|[^${L}])(?:[وف]?(?:[بك]?ال|لل|[بكل])?)(?:${w})(?![${L}])`);
// كلمات ما لها إلا معنى واحد، فوجودها في الصيغة الثانية غلط أكيد
const MALE = 'منفّذ|معلم|معلمون|معلمين|طالب|طلاب|مستفيدون|زميل|زملاء';
const FEMALE = 'منفّذة|معلمة|معلمات|طالبة|طالبات|مستفيدات|زميلة|زميلات';

/** عيوب الكلام في المستند. p = {gen, students} */
function textFaults(text, p, { staff = false } = {}) {
  const faults = [];
  const hole = /undefined|NaN|\[object|\bnull\b|\{[^{}\n]{1,20}\}/.exec(text);
  if (hole) faults.push('كلام ناقص: ' + hole[0]);
  if (new RegExp(`[${L}]\\s?/\\s?ة(?![${L}])|\\(ة\\)|(?:معلم|طالب|إداري|منفّذ)\\s?/\\s?(?:معلمة|طالبة|إدارية|منفّذة)`).test(text)) faults.push('صيغة بشرطة مثل «معلم/ة»');
  const all = staff ? p.gen : p.gen === p.students ? p.gen : null;
  if (all) { const bad = word(all === 'f' ? MALE : FEMALE).exec(text); if (bad) faults.push(`كلمة ${all === 'f' ? 'مذكرة' : 'مؤنثة'} في غير مكانها: ${bad[0].trim()}`); }
  return faults;
}

module.exports = { layoutFaults, textFaults };
