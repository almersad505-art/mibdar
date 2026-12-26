// سلوك الجوالات الحقيقية مثل ما انقاس عليها. أي رقم هنا له قياس حقيقي مكتوب جنبه.
const { devices } = require('@playwright/test');
const strip = ({ defaultBrowserType, ...d }) => d;
const IPHONE = strip(devices['iPhone 17']);
const GALAXY = { ...strip(devices['Galaxy S24']) };

/**
 * طباعة سفاري الآيفون (iPhone 17، ورق A4، قياس 26 ديسمبر 2026):
 *  - الصفحة تتكبر 1.179 مرة: شهادة ارتفاعها 230mm طلعت 271mm على الورق، فالمليمتر ما يصدق.
 *  - هامش @page ينحسب (وهو مكبّر معها)، وفوقه 3.6mm يمين ويسار و20mm تحت لرابط الصفحة ورقمها.
 *  - يطبع طولي دائماً ويتجاهل size:landscape: اللوحة العرضية بدون لف تنقص من الجنبين.
 *  - التدرج الشفاف (rgba بشفافية أقل من 1) فوق صورة يطلع أسود. النموذج ما يرسمه أسود، فنمنع التدرج نفسه (kitFaults).
 *  - الأعمدة (columns) ما تشتغل في الطباعة: الفهرس يطلع عمود واحد.
 * المعايرة موجودة في specs/known-bugs.spec.js: النموذج يعطي نفس نتيجة الجوال قبل كل إصلاح وبعده.
 */
const IOS_PRINT = {
  scale: 1.179, side: 3.6, footer: 20,
  /** مساحة الصفحة بوحدة CSS لهامش @page معيّن (مم) */
  area(margin) {
    const [w, h] = [210, 297], px = 96 / 25.4;
    return { width: Math.floor(((w - 2 * this.side) / this.scale - 2 * margin) * px), height: Math.floor(((h - this.footer) / this.scale - 2 * margin) * px) };
  },
};
/** قواعد @supports الخاصة بالآيفون ما تشتغل خارج جهاز أبل، فنشغّلها */
const asIOS = html => html.replace(/@supports\s*\(-webkit-touch-callout:\s*none\)/g, '@supports(display:block)');

module.exports = { IPHONE, GALAXY, IOS_PRINT, asIOS };
