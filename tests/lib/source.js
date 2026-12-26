// يجيب صفحات الموقع للفحص. النسخة الكاملة مشفّرة في p/index.html، فنفكّها بالرمز في الذاكرة فقط.
// ممنوع تنكتب مفكوكة على القرص أو تنرفع مع نتائج الفحص: المستودع عام.
const fs = require('fs'), path = require('path'), { webcrypto } = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const code = () => (process.env.MIBDAR_TEST_CODE || '').trim().toUpperCase();

let wrapP;
/** رد الخادم على الرمز. MIBDAR_TEST_KEYFILE للتشغيل بدون إنترنت. */
function wrap() {
  return wrapP ||= (async () => {
    if (!code()) throw new Error('MIBDAR_TEST_CODE ناقص: النسخة الكاملة ما تنفحص بدون رمز الفحص (سر في إعدادات GitHub).');
    if (process.env.MIBDAR_TEST_KEYFILE) {
      const e = JSON.parse(fs.readFileSync(process.env.MIBDAR_TEST_KEYFILE)).codes.find(x => x.code === code());
      if (!e) throw new Error('رمز الفحص مو موجود في ملف المفاتيح');
      return { ok: true, s: e.s, i: e.i, w: e.w };
    }
    const src = read('p/index.html');
    const url = /const SB='([^']+)'/.exec(src)[1], key = /SBK='([^']+)'/.exec(src)[1];
    const res = await fetch(url, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code() }) });
    const j = await res.json();
    if (!j.ok) throw new Error('الخادم رفض رمز الفحص: ' + (j.why || res.status));
    return { ok: true, s: j.s, i: j.i, w: j.w };
  })();
}

let fullP;
/** النسخة الكاملة مفكوكة. MIBDAR_FULL_HTML يفحص مسودة محلية قبل بنائها. */
function full() {
  return fullP ||= (async () => {
    if (process.env.MIBDAR_FULL_HTML) return fs.readFileSync(process.env.MIBDAR_FULL_HTML, 'utf8');
    const e = await wrap(), src = read('p/index.html'), u = s => Buffer.from(s, 'base64'), S = webcrypto.subtle;
    const [, iv, data] = /const I='([^']+)',D='([^']+)'/.exec(src), iterations = +/IT=(\d+)/.exec(src)[1];
    const base = await S.importKey('raw', Buffer.from(code()), 'PBKDF2', false, ['deriveKey']);
    const wk = await S.deriveKey({ name: 'PBKDF2', salt: u(e.s), iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const mk = await S.importKey('raw', await S.decrypt({ name: 'AES-GCM', iv: u(e.i) }, wk, u(e.w)), 'AES-GCM', false, ['decrypt']);
    return Buffer.from(await S.decrypt({ name: 'AES-GCM', iv: u(iv) }, mk, u(data))).toString('utf8');
  })();
}

/** مكان حقيبة الاختبارات داخل الصفحة: صفحة كاملة مخزنة base64 */
function kitSlot(html) {
  for (const m of html.matchAll(/[A-Za-z0-9+/=]{40000,}/g)) {
    const kit = Buffer.from(m[0], 'base64').toString('utf8');
    if (kit.includes('function doPrint')) return { b64: m[0], kit };
  }
  throw new Error('حقيبة الاختبارات مو موجودة في الصفحة');
}
const editKit = (html, fn) => { const { b64, kit } = kitSlot(html); return html.replace(b64, () => Buffer.from(fn(kit)).toString('base64')); };

module.exports = { ROOT, read, code, wrap, full, kitSlot, editKit };
