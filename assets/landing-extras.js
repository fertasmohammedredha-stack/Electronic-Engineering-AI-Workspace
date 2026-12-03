/* ElectroRed AI — landing page sections added in Phase 1: About / Audience, Projects showcase (preview data),
   Coming Soon, University resources (empty, database-ready). Everything marked "planned" is NOT implemented. */
(function(){
  const lang = () => (typeof getLang === 'function' && getLang() === 'ar') ? 'ar' : 'en';
  const el = (t, c, x) => { const n = document.createElement(t); if(c) n.className = c; if(x != null) n.textContent = x; return n; };
  const C = {
    en:{ aboutK:'ABOUT', aboutH:'What is ElectroRed AI?',
      aboutP:'ElectroRed AI is an AI study workspace built only for electronics. It was created because general chatbots often skip steps, mix notations and ignore the way university labs and exams work.',
      why:[['The problem','Students lose time on circuits, logic, MATLAB and lab reports without a patient tutor available.'],['How it helps','Step-by-step explanations, equations, annotated code and interactive circuit simulations inside the conversation.'],['Why not a generic chatbot','Electronics-focused behaviour, bilingual Arabic and English answers, and a built-in teaching simulator.']],
      forK:'AUDIENCE', forH:'Who is it for?', who:['Electronics students','Electrical engineering students','University learners','Lab and practical-work students','Students working with circuits, code, simulations and technical reports'],
      pK:'PROJECTS', pH:'Explore Electronics Projects', pP:'A library of ready-made educational projects. Preview samples: Explore opens the chat with a ready question. Saving and sharing projects is not available yet.', explore:'Explore project', prev:'Preview',
      levels:{beginner:'Beginner',intermediate:'Intermediate',advanced:'Advanced'},
      sK:'COMING SOON', sH:'What we are planning', sP:'Planned work, not yet available. Nothing below is released.',
      soon:[['Native Android app','A dedicated app beyond the installable web version.'],['Public electronics project library','Browse projects stored online, instead of today’s static samples.'],['Shareable AI conversations','Links to view a chat, or collaborate when signed in.'],['Community-created projects','Educational projects submitted by users, with moderation.'],['Expanded simulation','More circuit types in the built-in teaching simulator.'],['University resources','Curated universities, digital libraries and study links.']],
      planned:'Planned',
      rK:'RESOURCES', rH:'University resources', rP:'A searchable directory of universities, digital libraries, study resources and useful academic links is being prepared.', search:'Search resources', empty:'No resources published yet. This directory will be filled once the database is connected.',
      cats:['Universities','Digital libraries','Study resources','Useful links'] },
    ar:{ aboutK:'عن المنصة', aboutH:'ما هو ElectroRed AI؟',
      aboutP:'ElectroRed AI مساحة دراسة بالذكاء الاصطناعي مخصّصة للإلكترونيك فقط. أُنشئ لأن المساعدات العامة كثيراً ما تقفز على الخطوات وتخلط الرموز ولا تراعي طريقة المخابر والامتحانات الجامعية.',
      why:[['المشكلة','يضيع الطالب وقتاً في الدارات والمنطق الرقمي وMATLAB وتقارير المخبر دون مدرّس صبور متاح.'],['كيف يساعد','شرح خطوة بخطوة ومعادلات وكود مشروح ومحاكاة دارات تفاعلية داخل المحادثة.'],['لماذا ليس مساعداً عاماً','سلوك موجّه للإلكترونيك، إجابات بالعربية والإنجليزية، ومحاكٍ تعليمي مدمج.']],
      forK:'الجمهور', forH:'لمن هو؟', who:['طلبة الإلكترونيك','طلبة الهندسة الكهربائية','طلبة الجامعة','طلبة المخابر والأعمال التطبيقية','من يعملون مع الدارات والكود والمحاكاة والتقارير التقنية'],
      pK:'المشاريع', pH:'استكشف مشاريع الإلكترونيك', pP:'مكتبة مشاريع تعليمية جاهزة. هذه عيّنات للمعاينة: «استكشف» يفتح المحادثة بسؤال جاهز. حفظ المشاريع ومشاركتها غير متاح بعد.', explore:'استكشف المشروع', prev:'معاينة',
      levels:{beginner:'مبتدئ',intermediate:'متوسط',advanced:'متقدم'},
      sK:'قريباً', sH:'ما نخطّط له', sP:'أعمال مخطَّط لها وغير متاحة بعد. لا شيء مما يلي أُطلق.',
      soon:[['تطبيق أندرويد أصلي','تطبيق مخصّص يتجاوز نسخة الويب القابلة للتثبيت.'],['مكتبة مشاريع إلكترونيك عامة','تصفّح مشاريع محفوظة على الإنترنت بدل العيّنات الثابتة الحالية.'],['مشاركة محادثات الذكاء الاصطناعي','روابط لعرض محادثة أو التعاون عليها عند تسجيل الدخول.'],['مشاريع من إنجاز المجتمع','مشاريع تعليمية يرسلها المستخدمون مع مراجعتها.'],['محاكاة موسّعة','دارات أكثر في المحاكي التعليمي المدمج.'],['موارد جامعية','جامعات ومكتبات رقمية وروابط دراسة منتقاة.']],
      planned:'مخطَّط',
      rK:'الموارد', rH:'موارد جامعية', rP:'يجري تجهيز دليل قابل للبحث للجامعات والمكتبات الرقمية وموارد الدراسة والروابط الأكاديمية المفيدة.', search:'ابحث في الموارد', empty:'لا توجد موارد منشورة بعد. سيمتلئ هذا الدليل عند ربط قاعدة البيانات.',
      cats:['الجامعات','المكتبات الرقمية','موارد الدراسة','روابط مفيدة'] }
  };
  const head = (k, h, p) => { const d = el('div', 'section-head'); d.append(el('div', 'kicker', k), el('h2', '', h)); if(p) d.appendChild(el('p', '', p)); return d; };
  let render = function(){
    const c = C[lang()], top = document.getElementById('erTop'), bot = document.getElementById('erBottom'); if(!top || !bot) return; top.textContent = ''; bot.textContent = ''; let host = top;
    /* About + audience */
    let s = el('section', 'block'); s.id = 'about'; let w = el('div', 'wrap'); w.appendChild(head(c.aboutK, c.aboutH, c.aboutP));
    let g = el('div', 'er-grid3'); c.why.forEach(([h, p], i) => { const a = el('article', 'er-card'); a.append(el('span', 'er-num', '0' + (i + 1)), el('h3', '', h), el('p', '', p)); g.appendChild(a); }); w.appendChild(g);
    const aud = el('div', 'er-aud'); aud.append(el('h3', '', c.forH)); const ul = el('ul'); c.who.forEach(x => ul.appendChild(el('li', '', x))); aud.appendChild(ul); w.appendChild(aud); s.appendChild(w); host.appendChild(s);
    /* Projects */
    s = el('section', 'block'); s.id = 'projects'; w = el('div', 'wrap'); w.appendChild(head(c.pK, c.pH, c.pP)); g = el('div', 'er-grid4');
    (window.ER_PROJECTS || []).forEach(p => {
      const a = el('article', 'er-card er-proj'); const art = el('div', 'er-art'); art.innerHTML = p.art; art.setAttribute('aria-hidden', 'true');
      const top = el('div', 'er-row'); top.append(el('span', 'er-level ' + p.level, c.levels[p.level]), el('span', 'er-badge', c.prev));
      const tags = el('div', 'er-tags'); p.tags.forEach(t => tags.appendChild(el('span', '', t)));
      const go = el('a', 'er-link', c.explore + ' →'); go.href = 'chat.html?project=' + encodeURIComponent(p.id);
      a.append(art, top, el('h3', '', p.title[lang()]), el('p', '', p.desc[lang()]), tags, go); g.appendChild(a);
    }); w.appendChild(g); s.appendChild(w); host.appendChild(s);
    host = bot;
    /* Coming soon */
    s = el('section', 'block'); s.id = 'soon'; w = el('div', 'wrap'); w.appendChild(head(c.sK, c.sH, c.sP)); g = el('div', 'er-grid3');
    c.soon.forEach(([h, p]) => { const a = el('article', 'er-card er-soon'); a.append(el('span', 'tag soon', c.planned), el('h3', '', h), el('p', '', p)); g.appendChild(a); }); w.appendChild(g); s.appendChild(w); host.appendChild(s);
    /* Resources */
    s = el('section', 'block'); s.id = 'resources'; w = el('div', 'wrap'); w.appendChild(head(c.rK, c.rH, c.rP));
    const bar = el('div', 'er-res-bar'); const inp = el('input'); inp.type = 'search'; inp.placeholder = c.search; inp.setAttribute('aria-label', c.search); inp.disabled = true; bar.appendChild(inp);
    const cats = el('div', 'er-tags'); c.cats.forEach(x => cats.appendChild(el('span', '', x))); const em = el('p', 'er-empty', c.empty);
    w.append(bar, cats, em); s.appendChild(w); host.appendChild(s);
    if(location.hash){ const t = document.querySelector(location.hash); if(t && !render.done) t.scrollIntoView(); } render.done = true;
  };

  /* Hero: an illustrative mock of the workspace (static drawing, not a live screenshot) */
  const M = { en:{ q:'Design a 1 kHz RC low-pass filter.', a:'Pick R = 1 kΩ, then C = 1/(2π·R·fc) ≈ 159 nF.', n:'Illustrative preview', r:'R', c:'C' }, ar:{ q:'صمّم مرشح RC تمرير منخفض عند 1 كيلوهرتز.', a:'اختر R = 1 kΩ ثم C = 1/(2π·R·fc) ≈ 159 nF.', n:'صورة توضيحية', r:'R', c:'C' } };
  function mock(){
    const host = document.getElementById('panelMock'); if(!host) return; const m = M[lang()]; host.textContent = '';
    const bar = el('div', 'pm-bar'); ['r', 'y', 'g'].forEach(c => bar.appendChild(el('i', 'pm-' + c))); bar.appendChild(el('span', '', 'ElectroRed AI'));
    const u = el('div', 'pm-user', m.q), a = el('div', 'pm-ai'); a.appendChild(el('p', '', m.a));
    const fig = el('div', 'pm-fig'); fig.innerHTML = '<svg viewBox="0 0 190 60" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="hl" d="M6 22H24l3-6 6 12 6-12 6 12 3-6H62"/><path d="M62 22H92M84 22V30M76 30H92M76 36H92M84 36V47M76 47H92M80 50.5H88"/><path d="M92 22H100" /><circle cx="84" cy="22" r="1.8" fill="currentColor"/><path d="M112 52H186M112 52V6" opacity=".5"/><path class="curve" d="M114 50Q126 12 152 11T186 9"/></svg>';
    const sl = el('div', 'pm-sl'); sl.append(el('span', '', m.r + ' = 1 kΩ'), el('b'), el('span', '', m.c + ' = 159 nF'), el('b'));
    a.append(fig, sl); host.append(bar, u, a, el('div', 'pm-note', m.n));
  }
  const _render = render; render = function(){ _render(); mock(); };
  document.addEventListener('DOMContentLoaded', render);
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(render, 0));
})();
