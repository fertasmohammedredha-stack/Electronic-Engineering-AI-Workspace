/* ElectroRed AI — scrollspy for Privacy / Terms, "back to top", contact callout. No data is collected or sent. */
(function(){
  const lang = () => (typeof getLang === 'function' && getLang() === 'ar') ? 'ar' : 'en';
  const T = { en:{ q:'Questions about this page?', a:'Write to the developer by email.', btn:'Contact', top:'Back to top' }, ar:{ q:'أسئلة حول هذه الصفحة؟', a:'راسل المطوّر عبر البريد الإلكتروني.', btn:'اتصل بنا', top:'العودة للأعلى' } };
  let io = null;
  function enhance(){
    const main = document.querySelector('main.doc'); if(!main || !document.getElementById('toc')) return;
    main.classList.add('er-doc');
    const t = T[lang()];
    let help = main.querySelector('.er-help'); if(help) help.remove();
    help = document.createElement('div'); help.className = 'er-help';
    const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = t.q; s.textContent = t.a; d.append(b, s);
    const a = document.createElement('a'); a.className = 'btn-primary'; a.href = 'contact.html'; a.textContent = t.btn; help.append(d, a); main.appendChild(help);
    let top = document.getElementById('erTop');
    if(!top){ top = document.createElement('button'); top.id = 'erTop'; top.className = 'er-top'; top.type = 'button'; top.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>'; top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })); document.body.appendChild(top); addEventListener('scroll', () => top.classList.toggle('show', scrollY > 600), { passive: true }); }
    top.setAttribute('aria-label', t.top); top.title = t.top;
    if(io) io.disconnect();
    const links = [...document.querySelectorAll('#toc a')], secs = links.map(l => document.querySelector(l.getAttribute('href'))).filter(Boolean);
    if(!('IntersectionObserver' in window) || !secs.length) return;
    io = new IntersectionObserver(es => { es.forEach(e => { if(e.isIntersecting){ links.forEach(l => { l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id); if(l.classList.contains('active')) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); } }); }, { rootMargin: '-90px 0px -65% 0px' });
    secs.forEach(x => io.observe(x));
  }
  document.addEventListener('DOMContentLoaded', () => setTimeout(enhance, 0));
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(enhance, 30));
})();
