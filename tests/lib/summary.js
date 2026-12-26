// ملخص عربي قصير في صفحة الفحص على GitHub. أسماء الفحوص وعيوبها فقط، بدون محتوى القوالب.
const fs = require('fs');
module.exports = class {
  constructor() { this.last = new Map(); }
  onTestEnd(t, r) { this.last.set(t.id, { name: t.titlePath().filter(Boolean).filter(x => !x.endsWith('.js')).join(' › '), r, note: (t.annotations.find(a => a.type === 'fixme') || {}).description }); }
  onEnd() {
    const file = process.env.GITHUB_STEP_SUMMARY;
    if (!file) return;
    const all = [...this.last.values()], bad = all.filter(x => !['passed', 'skipped'].includes(x.r.status)), wait = all.filter(x => x.note);
    const strip = s => (s || '').replace(/\u001b\[[0-9;]*m/g, '');
    const lines = [`## ${bad.length ? '❌ فيه عيوب، لا تنشر' : '✅ سليم'}`, '', `نجح ${all.filter(x => x.r.status === 'passed').length}، وفشل ${bad.length}.`, ''];
    for (const x of bad) {
      const found = [...strip(x.r.error && x.r.error.message).matchAll(/^\+\s+"(.*)",?$/gm)].map(m => m[1]).slice(0, 15);
      lines.push(`- **${x.name}**`, ...(found.length ? found : [strip(x.r.error && x.r.error.message).split('\n')[0]]).map(f => `  - ${f}`));
    }
    if (wait.length) lines.push('', '### ينتظر نظرة على جوال حقيقي', ...wait.map(x => `- ${x.name}: ${x.note}`));
    fs.appendFileSync(file, lines.join('\n') + '\n');
  }
};
