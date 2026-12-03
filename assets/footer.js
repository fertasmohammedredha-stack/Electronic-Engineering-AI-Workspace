/* ElectroRed AI — shared footer. Replaces <footer id="erFooter"> on every public page; re-renders on language change. */
(function(){
  const T = {
    en:{ desc:'An AI workspace for electronics students: circuits, logic, MATLAB, simulations and reports.',
      product:'Product', company:'Company', legal:'Legal',
      links:{ product:[['Features','index.html#tools'],["What's new",'index.html#updates'],['Projects','index.html#projects'],['Coming soon','index.html#soon'],['Open the app','auth.html']],
        company:[['About','about.html'],['Contact','contact.html'],['Resources','index.html#resources']],
        legal:[['Privacy Policy','privacy.html'],['Terms of Service','terms.html']] },
      rights:'© 2026 ElectroRed AI. All rights reserved.', dev:'Developed by' },
    ar:{ desc:'مساحة عمل بالذكاء الاصطناعي لطلبة الإلكترونيك: دارات، منطق رقمي، MATLAB، محاكاة وتقارير.',
      product:'المنتج', company:'المشروع', legal:'قانوني',
      links:{ product:[['الميزات','index.html#tools'],['الجديد','index.html#updates'],['المشاريع','index.html#projects'],['قريباً','index.html#soon'],['افتح التطبيق','auth.html']],
        company:[['عن المشروع','about.html'],['اتصل بنا','contact.html'],['الموارد','index.html#resources']],
        legal:[['سياسة الخصوصية','privacy.html'],['شروط الاستخدام','terms.html']] },
      rights:'© 2026 ElectroRed AI. All rights reserved.', dev:'Developed by' }
  };
  const css = '.erf{border-top:1px solid var(--line); background:var(--bg-2); margin-top:40px; padding:44px 0 22px; color:var(--ink-soft); font-size:14px}.erf .wrap{display:grid; align-items:start; grid-template-columns:1.6fr 1fr 1fr 1fr; gap:32px}.erf h2{font:600 12px "JetBrains Mono",monospace; letter-spacing:.08em; text-transform:uppercase; color:var(--ink); margin-bottom:12px}.erf ul{list-style:none; display:grid; gap:8px}.erf a{color:inherit; text-decoration:none}.erf a:hover{color:var(--cyan)}.erf a:focus-visible{outline:2px solid var(--cyan); outline-offset:3px; border-radius:4px}.erf p.d{margin-top:12px; max-width:34ch}.erf .bottom{grid-column:1/-1; border-top:1px solid var(--line); padding-top:18px; display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap; font-size:13px}.erf .bottom b{color:var(--ink)}@media(max-width:820px){.erf .wrap{grid-template-columns:1fr 1fr}.erf .brandcol{grid-column:1/-1}}@media(max-width:480px){.erf .wrap{grid-template-columns:1fr}}';
  function render(){
    const host = document.getElementById('erFooter'); if(!host) return;
    if(!document.getElementById('erfCss')){ const s = document.createElement('style'); s.id = 'erfCss'; s.textContent = css; document.head.appendChild(s); }
    const t = T[(typeof getLang === 'function' && getLang()) === 'ar' ? 'ar' : 'en'];
    host.className = 'erf'; host.textContent = '';
    const wrap = document.createElement('div'); wrap.className = 'wrap';
    const brand = document.createElement('div'); brand.className = 'brandcol';
    const lg = document.createElement('span'); lg.setAttribute('data-er-logo', 'full'); lg.setAttribute('data-size', '28');
    const d = document.createElement('p'); d.className = 'd'; d.textContent = t.desc; brand.append(lg, d); wrap.appendChild(brand);
    [['product', t.product], ['company', t.company], ['legal', t.legal]].forEach(([k, label]) => {
      const col = document.createElement('nav'); col.setAttribute('aria-label', label);
      const h = document.createElement('h2'); h.textContent = label; const ul = document.createElement('ul');
      t.links[k].forEach(([n, href]) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = href; a.textContent = n; li.appendChild(a); ul.appendChild(li); });
      col.append(h, ul); wrap.appendChild(col);
    });
    const bot = document.createElement('div'); bot.className = 'bottom';
    const l = document.createElement('span'); l.textContent = t.rights;
    const r = document.createElement('span'); r.dir = 'ltr'; r.append(t.dev + ' ', Object.assign(document.createElement('b'), { textContent: 'Fertas Mohammed Redha' }));
    bot.append(l, r); wrap.appendChild(bot); host.appendChild(wrap);
    if(window.ElectroRed && ElectroRed.mount) ElectroRed.mount(host);
  }
  document.addEventListener('DOMContentLoaded', render);
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(render, 0));
})();
