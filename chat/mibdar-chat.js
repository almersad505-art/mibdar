/* مبدار · مساعد الأسئلة (المرحلة أ: أزرار بدون ذكاء اصطناعي)
   كل الأجوبة من قاعدة الأسئلة المعتمدة فقط. ما فيه أي نص مولّد. */
(function () {
  if (window.__mibdarChat) return; window.__mibdarChat = 1;
  var CFG = Object.assign({
    storeOpen: true,               // المبالغ ما تنكتب في الشات، رابط المتجر بس
    storeUrl: 'https://salla.sa/mibdar',
    freeUrl: 'https://almersad505-art.github.io/mibdar/',
    sbUrl: 'https://cobszyxjjezhdgczosqw.supabase.co',
    sbKey: 'sb_publishable_Xa2oiHI00y_2k4bpHY3jSw_3_31O2F2',
    demo: false                    // true = معاينة: ما يرسل شي للسيرفر
  }, window.MIBDAR_CHAT || {});

  var C = { pink: '#B4786C', beige: '#F9F4EC', yel: '#F6B941', brown: '#4A2F28' };
  var css = '' +
  '#mbc-btn{position:fixed;left:16px;bottom:16px;z-index:9990;display:flex;align-items:center;gap:8px;background:' + C.brown + ';color:#fff;border:0;border-radius:999px;padding:12px 16px;font:600 15px "IBM Plex Sans Arabic",system-ui,sans-serif;box-shadow:0 6px 20px #4a2f2840;cursor:pointer}' +
  '#mbc-btn .d{width:10px;height:10px;border-radius:50%;background:' + C.yel + '}' +
  '#mbc{position:fixed;left:12px;bottom:12px;z-index:9991;width:min(380px,calc(100vw - 24px));height:min(600px,calc(100dvh - 24px));background:' + C.beige + ';border-radius:20px;box-shadow:0 12px 40px #4a2f2850;display:none;flex-direction:column;overflow:hidden;direction:rtl;font:15px/1.7 "IBM Plex Sans Arabic",system-ui,sans-serif;color:' + C.brown + '}' +
  '#mbc.o{display:flex}' +
  '#mbc header{background:' + C.pink + ';color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between}' +
  '#mbc header b{font-size:16px}#mbc header small{display:block;opacity:.9;font-size:12px}' +
  '#mbc header button{background:#ffffff30;border:0;color:#fff;width:34px;height:34px;border-radius:50%;font-size:18px;cursor:pointer}' +
  '#mbc .log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}' +
  '#mbc .m{max-width:88%;padding:9px 13px;border-radius:16px;white-space:pre-line;word-wrap:break-word}' +
  '#mbc .b{background:#fff;align-self:flex-start;border-top-right-radius:4px}' +
  '#mbc .u{background:' + C.yel + ';align-self:flex-end;border-top-left-radius:4px}' +
  '#mbc .m a{color:' + C.pink + ';font-weight:600}' +
  '#mbc .ch{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px;border-top:1px solid #4a2f2815;background:#fffaf3}' +
  '#mbc .ch button{background:#fff;border:1.5px solid ' + C.pink + ';color:' + C.brown + ';border-radius:999px;padding:7px 12px;font:600 14px inherit;font-family:inherit;cursor:pointer}' +
  '#mbc .ch button.p{background:' + C.pink + ';color:#fff}' +
  '#mbc form{display:flex;flex-direction:column;gap:8px;padding:10px 14px;border-top:1px solid #4a2f2815;background:#fffaf3}' +
  '#mbc input,#mbc textarea,#mbc select{font:15px inherit;font-family:inherit;padding:9px 11px;border:1.5px solid #4a2f2830;border-radius:12px;background:#fff;color:' + C.brown + ';width:100%;box-sizing:border-box}' +
  '#mbc label.c{display:flex;gap:8px;align-items:flex-start;font-size:13px}#mbc label.c input{width:auto;margin-top:5px}' +
  '#mbc form .r{display:flex;gap:6px}#mbc form .r button{flex:1;border:0;border-radius:12px;padding:10px;font:600 15px inherit;font-family:inherit;cursor:pointer}' +
  '#mbc .ok{background:' + C.pink + ';color:#fff}#mbc .no{background:#4a2f2815;color:' + C.brown + '}' +
  '#mbc .ft{font-size:11px;text-align:center;opacity:.6;padding:4px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var btn = document.createElement('button'); btn.id = 'mbc-btn'; btn.type = 'button';
  btn.setAttribute('aria-label', 'افتح مساعد مبدار');
  btn.innerHTML = '<span class="d"></span>عندك سؤال؟';
  var box = document.createElement('div'); box.id = 'mbc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'مساعد مبدار');
  box.innerHTML = '<header><div><b>مساعد مبدار</b><small>أجوبة سريعة عن المنصة</small></div><button type="button" aria-label="إغلاق">✕</button></header><div class="log" aria-live="polite"></div><div class="ch"></div><div class="ft">الأجوبة من معلومات مبدار فقط</div>';
  document.body.appendChild(btn); document.body.appendChild(box);
  var log = box.querySelector('.log'), ch = box.querySelector('.ch');

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function linkify(s) { return esc(s).replace(/(https:\/\/[^\s]+)/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + (u === CFG.storeUrl ? 'افتح متجر مبدار' : 'رابط المولّد') + '</a>'; }); }
  function say(t, who) { var d = document.createElement('div'); d.className = 'm ' + (who || 'b'); d.innerHTML = who === 'u' ? esc(t) : linkify(t); log.appendChild(d); log.scrollTop = log.scrollHeight; }
  function opts(list) {
    ch.innerHTML = ''; ch.style.display = 'flex'; var f = box.querySelector('form'); if (f) f.remove();
    list.forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.textContent = o[0]; if (o[2]) b.className = 'p'; b.onclick = function () { say(o[0], 'u'); o[1](); }; ch.appendChild(b); });
  }
  function back(extra) { opts((extra || []).concat([['القائمة', menu]])); }

  /* ===== قاعدة الأسئلة (من وكيل-مبدار-خطة-وأسئلة-v1.md) ===== */
  var FREE = 'جرّب المولّد المجاني الحين:\n' + CFG.freeUrl;
  var A = {
    what: 'مبدار منصة تساعدك تسوي خطة مبادرة مدرسية كاملة بدقايق: تختار قالب، تعدّل باسمك ومدرستك، وتحفظها PDF جاهزة للطباعة.\n\nوالنسخة الكاملة فيها الأقسام الـ12 كلها، وقياس أثر قبلي وبعدي يحسب الفرق تلقائياً، وشهادات، وجملة شاهد للأداء الوظيفي.',
    who: 'للمعلم والمعلمة، والإداري والإدارية، والطالب والطالبة، ولكل المراحل. تختار صفتك وجنسك والخطة كلها تنكتب بصيغتك.',
    ministry: 'لا، مبدار منصة مستقلة، وما نستخدم شعار الوزارة.',
    free: 'إيه، المولّد المجاني فيه 3 قوالب (اللغة العربية، الشتاء، الحد الجنوبي)، وتجهّز فيه أول 3 أقسام: بطاقة المبادرة، والمشكلة، والأهداف. وتعاينها وتحفظها PDF بعلامة مائية.\n\nباقي الأقسام من 4 إلى 12 (مثل الأنشطة والجدول الزمني والتكلفة) في النسخة الكاملة.\n\n' + FREE,
    diff: 'النسخة الكاملة:\n• الخطة بأقسامها الـ12\n• بدون علامة مائية\n• كل القوالب\n• قياس الأثر ونسبة التحسن\n• جملة الشاهد\n• الشهادات\n• الصفحة التفاعلية برمز QR',
    prices: CFG.storeOpen
      ? 'الأسعار وتفاصيل كل منتج تلقاها في المتجر:\n' + CFG.storeUrl
      : 'المتجر يفتح قريب إن شاء الله. سجّل اهتمامك ونبلغك أول ما يفتح.\n\nوإلى ذاك الوقت ' + FREE,
    monthly: 'ما فيه اشتراك شهري. الاشتراك سنوي (12 شهر)، والباقي دفعة وحدة.',
    delivery: 'بعد الدفع يوصلك رابط ورمز تفعيل من 10 خانات. تفتح الرابط وتكتب الرمز ويفتح لك كل شي، والجهاز يتذكر الرمز بعد أول مرة.',
    how: 'كذا تسوي خطتك:\n1. افتح المولّد\n2. اختر صفتك وجنسك\n3. اختر قالب (ضغطة وحدة، ولو غيّرت رأيك فيه زر «تراجع»)\n4. عدّل الأقسام\n5. اضغط «حفظ PDF»\n\n' + CFG.freeUrl,
    mobile: 'إيه، مبدار مصمم للجوال أولاً، ويشتغل على أندرويد وآيفون.',
    tpl: 'فيه قوالب مناسبات (مثل الشتاء والحد الجنوبي)، واللغة العربية، وقوالب للدراسات الإسلامية، ومبادرات للاختبارات، وتقدر تبدأ مبادرة جديدة من الصفر.\n\nبعضها مفتوح في المجاني، والباقي في النسخة الكاملة.',
    stick: 'الطريقة سهلة:\n1. للأكواب: اطبع العبارة والباركود على ورق ستيكر A4 كامل، وقصها دائرة، والصقها على الكوب من برّا.\n2. للأكياس: اطبعها على ورق مقوّى (200 جرام تقريباً)، واخرمها، واربطها بشريطة.\n3. وقت الطباعة اختر «المقاس الفعلي» أو 100%.\n4. اطبع ورقة وحدة أول، وامسح الباركود بجوالك قبل ما تطبع الباقي.\n\nوفي النسخة الكاملة تلقاها جاهزة: تكتب عباراتك وتلصق رابط استبيانك، ويطلع لك ملف الطباعة باسم مدرستك.',
    exam: 'ست مبادرات لأيام الاختبارات:\n• رسالة على طاولتي: كلمة تشجيع لكل طالب على طاولته\n• ركن الهدوء: مكان يهدّي الطلاب قبل الاختبار\n• رفيق المراجعة: مراجعة مع زميل\n• زاد اللجان: سؤال ديني كل يوم لمنسوبي المدرسة\n• يا مرحبا بأهلنا: ضيافة أولياء الأمور عند الباب\n• اختباري بهدوء: تخفيف قلق الاختبار\n\nكلها في النسخة الكاملة.',
    kit: 'فيه «حقيبة مطبوعات الاختبارات»: أغلفة أوراق الاختبار بجدول الدرجات، ولوحات اللجان (المبنى، الدور، الصف، العدد). تعبيها مرة وحدة وتحفظها PDF. موجودة في النسخة الكاملة.',
    invite: 'إيه، قالب «أهلاً بضيوفنا» يجهّز لك نص دعوة رسمي لقيادة المدرسة أو الزملاء أو أولياء الأمور، تنسخه أو ترسله واتساب. موجود في النسخة الكاملة.',
    quran: 'الآيات منقولة بنص مصحف المدينة مع اسم السورة ورقم الآية، والأحاديث من مصادر موثوقة (الصحيحين أولاً) مع المرجع.',
    impact: 'قياس الأثر: اختبار قصير للطلاب قبل المبادرة وبعدها، والمنصة تحسب الفرق تلقائياً وتعطيك جملة شاهد جاهزة. موجود في النسخة الكاملة.\n\nالطلاب ما يحتاجون حساب: يمسحون رمز QR ويكتبون الاسم الأول والصف بس.',
    privacy: 'ما نطلب من الطلاب إلا الاسم الأول والصف، وبياناتهم تنحذف تلقائياً بعد 30 يوم من القياس البعدي.'
  };

  function menu() {
    say('وش تبي تعرف؟');
    opts([
      ['رشّح لي الأنسب', rec, 1],
      ['وش هو مبدار؟', function () { say(A.what); back([['لمين مبدار؟', function () { say(A.who); back(); }], ['تابع للوزارة؟', function () { say(A.ministry); back(); }]]); }],
      ['المجاني والكامل', function () { say(A.free); say(A.diff); back([['الأسعار', function () { say(A.prices); back(CFG.storeOpen ? [] : [['سجّل اهتمامي', lead]]); }]]); }],
      ['الأسعار', function () { say(A.prices); back(CFG.storeOpen ? [['شهري؟', function () { say(A.monthly); back(); }]] : [['سجّل اهتمامي', lead, 1]]); }],
      ['كيف أستخدمه؟', function () { say(A.how); back([['يشتغل على الجوال؟', function () { say(A.mobile); back(); }], ['وش القوالب؟', function () { say(A.tpl); back([['الآيات والأحاديث', function () { say(A.quran); back(); }]]); }]]); }],
      ['الملصقات والمطبوعات', function () { say('وش تبي تطبع؟'); back([['ملصقات الأكواب والأكياس', function () { say(A.stick); back(); }, 1], ['أغلفة ولوحات الاختبارات', function () { say(A.kit); back(); }], ['دعوات الضيوف', function () { say(A.invite); back(); }]]); }],
      ['مبادرات الاختبارات', function () { say(A.exam); back([['ملصقات الأكواب والأكياس', function () { say(A.stick); back(); }]]); }],
      ['قياس الأثر', function () { say(A.impact); back([['بيانات الطلاب', function () { say(A.privacy); back(); }]]); }],
      ['بعد الشراء', function () { say(A.delivery); back([['الرمز ما وصل / ما يشتغل', human]]); }],
      ['سؤال ثاني', human]
    ]);
  }

  /* ===== الترشيح ===== */
  var R = {};
  function rec() {
    R = {};
    say('ثلاث أسئلة سريعة. وش صفتك؟');
    opts([['معلم/معلمة', function () { R.role = 'معلم'; stage(); }], ['إداري/إدارية', function () { R.role = 'إداري'; stage(); }], ['طالب/طالبة', function () { R.role = 'طالب'; stage(); }]]);
  }
  function stage() {
    say('أي مرحلة؟');
    opts(['ابتدائي', 'متوسط', 'ثانوي', 'أكثر من مرحلة'].map(function (s) { return [s, function () { R.stage = s; need(); }]; }));
  }
  function need() {
    say('وش تحتاج أكثر؟');
    opts([
      ['خطة مبادرة وحدة', function () { R.need = 'خطة'; result(); }],
      ['أثبت أثر مبادرتي بالأرقام', function () { R.need = 'قياس أثر'; result(); }],
      ['ملف شواهد للأداء', function () { R.need = 'شواهد'; result(); }],
      ['أكثر من مبادرة بالسنة', function () { R.need = 'أكثر من مبادرة'; result(); }]
    ]);
  }
  function result() {
    var p = {
      'خطة': ['قالب مبادرة جاهز', 'خطة كاملة بالأقسام الـ12 وغلاف مزخرف، تتعدّل باسمك ومدرستك وتنحفظ PDF.'],
      'قياس أثر': ['المبادرة الكاملة', 'خطة + صفحة تفاعلية برمز QR + قياس قبلي وبعدي يحسب الفرق تلقائياً + شهادات + تقرير PDF يصلح شاهد.'],
      'شواهد': ['ملف الشواهد', 'مقسم على بنود الأداء الوظيفي، مع جملة شاهد جاهزة لكل بند ونسخة PDF برمز QR.'],
      'أكثر من مبادرة': ['الاشتراك السنوي', 'مبادرات بلا حدود طول السنة بكل القوالب وبدون علامة مائية.']
    }[R.need];
    if (R.role === 'طالب' && R.need === 'شواهد') p = ['المولّد المجاني', 'ملف الشواهد مصمم للمعلم والإداري. للطالب أنسب شي تبدأ بخطة مبادرة من المولّد.'];
    say('الأنسب لك: «' + p[0] + '»\n' + p[1]);
    if (!CFG.storeOpen) say('المتجر يفتح قريب. ' + FREE);
    else if (p[0] !== 'المولّد المجاني') say('تلقاه في المتجر:\n' + CFG.storeUrl);
    else say(FREE);
    back(CFG.storeOpen ? [] : [['سجّل اهتمامي', lead, 1]]);
  }

  /* ===== تسجيل الاهتمام / التحويل لفريق مبدار ===== */
  function form(title, withQ, kind) {
    ch.style.display = 'none'; var old = box.querySelector('form'); if (old) old.remove();
    var f = document.createElement('form');
    f.innerHTML =
      (withQ ? '<textarea name="q" rows="2" maxlength="500" placeholder="اكتب سؤالك" required></textarea>' : '') +
      '<input name="n" maxlength="30" placeholder="اسمك الأول" required autocomplete="given-name">' +
      '<input name="s" maxlength="40" placeholder="المادة أو العمل (مثل: لغتي، نشاط، وكالة)">' +
      '<select name="g"><option value="">المرحلة</option><option>ابتدائي</option><option>متوسط</option><option>ثانوي</option><option>أكثر من مرحلة</option></select>' +
      '<input name="e" type="email" inputmode="email" maxlength="100" dir="ltr" placeholder="إيميلك ' + (withQ ? '(نرد عليك عليه)' : '(اختياري)') + '"' + (withQ ? ' required' : '') + ' autocomplete="email">' +
      '<input name="p" inputmode="tel" maxlength="16" placeholder="رقم الواتساب (اختياري)">' +
      '<label class="c"><input type="checkbox" name="ok" required><span>أوافق إن مبدار يتواصل معي بخصوص طلبي على الإيميل أو الواتساب، وأقدر أطلب حذف بياناتي بأي وقت.</span></label>' +
      '<div class="r"><button class="ok" type="submit">إرسال</button><button class="no" type="button">رجوع</button></div>';
    if (R.stage) f.g.value = R.stage;
    f.querySelector('.no').onclick = function () { f.remove(); menu(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var d = { p_kind: kind, p_name: f.n.value.trim(), p_subject: f.s.value.trim(), p_stage: f.g.value, p_role: R.role || '', p_need: R.need || '', p_phone: f.p.value.trim(), p_email: f.e.value.trim(), p_question: withQ ? f.q.value.trim() : '' };
      var sb = f.querySelector('.ok'); sb.disabled = true; sb.textContent = 'لحظة...';
      send(d).then(function () {
        f.remove(); say(title, 'b'); back();
      }).catch(function (err) {
        sb.disabled = false; sb.textContent = 'إرسال';
        var em = String(err && err.message || ''); say(em.indexOf('bad_phone') > -1 ? 'رقم الجوال غير صحيح. اكتبه مثل 05xxxxxxxx' : em.indexOf('bad_email') > -1 ? 'الإيميل غير صحيح، تأكد منه.' : 'ما انرسل، جرّب بعد شوي.');
      });
    };
    box.insertBefore(f, box.querySelector('.ft')); f.n.focus();
  }
  function send(d) {
    if (CFG.demo) { (window.__mbcDemo = window.__mbcDemo || []).push(d); return Promise.resolve(true); }
    return fetch(CFG.sbUrl + '/rest/v1/rpc/submit_interest', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.sbKey, Authorization: 'Bearer ' + CFG.sbKey }, body: JSON.stringify(d)
    }).then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return true; });
  }
  function lead() { say('سجّل بياناتك ونبلغك أول ما يفتح المتجر:'); form('وصلنا، شكراً لك. نبلغك أول ما يفتح المتجر إن شاء الله.', false, 'interest'); }
  function human() { say('سؤالك يستاهل جواب دقيق من فريق مبدار. اكتبه هنا ونرد عليك على إيميلك بأقرب وقت:'); form('وصل سؤالك لفريق مبدار، ونرد عليك على إيميلك بأقرب وقت إن شاء الله.', true, 'question'); }

  var started = 0;
  function open() { box.classList.add('o'); btn.style.display = 'none'; if (!started) { started = 1; say('هلا! أنا مساعد مبدار. أجاوبك عن المنصة وأرشّح لك الأنسب.'); menu(); } }
  btn.onclick = open;
  box.querySelector('header button').onclick = function () { box.classList.remove('o'); btn.style.display = 'flex'; };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('o')) box.querySelector('header button').click(); });
})();
