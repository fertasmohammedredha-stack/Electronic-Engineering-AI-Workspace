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
      levels:{beginner:'Beginner',intermediate:'Intermediate',advanced:'Advanced'} },
    ar:{ aboutK:'عن المنصة', aboutH:'ما هو ElectroRed AI؟',
      aboutP:'ElectroRed AI مساحة دراسة بالذكاء الاصطناعي مخصّصة للإلكترونيك فقط. أُنشئ لأن المساعدات العامة كثيراً ما تقفز على الخطوات وتخلط الرموز ولا تراعي طريقة المخابر والامتحانات الجامعية.',
      why:[['المشكلة','يضيع الطالب وقتاً في الدارات والمنطق الرقمي وMATLAB وتقارير المخبر دون مدرّس صبور متاح.'],['كيف يساعد','شرح خطوة بخطوة ومعادلات وكود مشروح ومحاكاة دارات تفاعلية داخل المحادثة.'],['لماذا ليس مساعداً عاماً','سلوك موجّه للإلكترونيك، إجابات بالعربية والإنجليزية، ومحاكٍ تعليمي مدمج.']],
      forK:'الجمهور', forH:'لمن هو؟', who:['طلبة الإلكترونيك','طلبة الهندسة الكهربائية','طلبة الجامعة','طلبة المخابر والأعمال التطبيقية','من يعملون مع الدارات والكود والمحاكاة والتقارير التقنية'],
      pK:'المشاريع', pH:'استكشف مشاريع الإلكترونيك', pP:'مكتبة مشاريع تعليمية جاهزة. هذه عيّنات للمعاينة: «استكشف» يفتح المحادثة بسؤال جاهز. حفظ المشاريع ومشاركتها غير متاح بعد.', explore:'استكشف المشروع', prev:'معاينة',
      levels:{beginner:'مبتدئ',intermediate:'متوسط',advanced:'متقدم'} }
  };
  const head = (k, h, p) => { const d = el('div', 'section-head'); d.append(el('div', 'kicker', k), el('h2', '', h)); if(p) d.appendChild(el('p', '', p)); return d; };
  function render(){
    const c = C[lang()], about = document.getElementById('erAbout'), proj = document.getElementById('erProjects'); if(!about || !proj) return; about.textContent = ''; proj.textContent = ''; let host = about;
    /* About + audience */
    let s = el('section', 'block'); s.id = 'about'; let w = el('div', 'wrap'); w.appendChild(head(c.aboutK, c.aboutH, c.aboutP));
    let g = el('div', 'er-grid3'); c.why.forEach(([h, p], i) => { const a = el('article', 'er-card'); a.append(el('span', 'er-num', '0' + (i + 1)), el('h3', '', h), el('p', '', p)); g.appendChild(a); }); w.appendChild(g);
    const aud = el('div', 'er-aud'); aud.append(el('h3', '', c.forH)); const ul = el('ul'); c.who.forEach(x => ul.appendChild(el('li', '', x))); aud.appendChild(ul); w.appendChild(aud); s.appendChild(w); host.appendChild(s);
    host = proj;
    /* Projects */
    s = el('section', 'block'); s.id = 'projects'; w = el('div', 'wrap'); w.appendChild(head(c.pK, c.pH, c.pP)); g = el('div', 'er-grid4');
    (window.ER_PROJECTS || []).forEach(p => {
      const a = el('article', 'er-card er-proj'); const art = el('div', 'er-art'); art.innerHTML = p.art; art.setAttribute('aria-hidden', 'true');
      const top = el('div', 'er-row'); top.append(el('span', 'er-level ' + p.level, c.levels[p.level]), el('span', 'er-badge', c.prev));
      const tags = el('div', 'er-tags'); p.tags.forEach(t => tags.appendChild(el('span', '', t)));
      const go = el('a', 'er-link', c.explore + ' →'); go.href = 'chat.html?project=' + encodeURIComponent(p.id);
      a.append(art, top, el('h3', '', p.title[lang()]), el('p', '', p.desc[lang()]), tags, go); g.appendChild(a);
    }); w.appendChild(g); s.appendChild(w); host.appendChild(s);
    if(location.hash){ const t = document.querySelector(location.hash); if(t && !render.done) t.scrollIntoView(); } render.done = true;
  }

  document.addEventListener('DOMContentLoaded', render);
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(render, 0));
})();
