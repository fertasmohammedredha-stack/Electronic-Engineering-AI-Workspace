/* ElectroRed AI — chat additions (frontend only): Projects sidebar section (opens the Projects Library from
   assets/projects-lib.js; falls back to sending the project's question to the chat if that file is missing),
   /simuler command helper, share dialog (interface only — no link is created), upload error banner.
   Nothing here touches Firebase, the API, or the simulation protocol. */
(function(){
  const L = (ar, en) => (typeof getLang === 'function' && getLang() === 'ar') ? ar : en;
  const $ = (id) => document.getElementById(id);
  const mk = (tag, cls, txt) => { const n = document.createElement(tag); if(cls) n.className = cls; if(txt != null) n.textContent = txt; return n; };
  const ask = (text) => { const i = $('msgInput'); if(!i) return; i.value = text; i.dispatchEvent(new Event('input', {bubbles:true})); i.focus(); if(window.innerWidth < 860 && typeof setSidebarOpen === 'function') setSidebarOpen(false); };

  /* ---- Projects section (sidebar) ---- */
  const openLib = (id, from) => { if(window.ERLib) { window.ERLib.open(id, from); return true; } return false; };
  const STATE = { preview: ['AI', 'شرح'], unsupported: ['—', '—'] };
  function renderProjects(){
    const top = document.querySelector('.sidebar-top'); if(!top || !window.ER_PROJECTS) return;
    let box = $('erProjects'); if(box) box.remove();
    const lang = (typeof getLang === 'function' && getLang()) || 'en';
    box = mk('details', 'er-projects'); box.id = 'erProjects'; box.open = true;
    const sum = mk('summary'); sum.append(mk('span', '', L('المشاريع', 'Projects')), mk('span', 'er-badge', L('مكتبة', 'Library')), mk('span', 'chev', '›'));
    const list = mk('div', 'er-proj-list');
    ER_PROJECTS.forEach(p => {
      const st = p.status || 'preview', b = mk('button', 'er-proj-item'); b.type = 'button'; b.title = p.desc[lang] + (st === 'interactive' ? '' : ' — ' + (st === 'unsupported' ? L('غير مُحاكى بعد', 'not simulated yet') : L('شرح فقط', 'explanation only')));
      b.append(mk('i', p.level), mk('span', '', p.title[lang]));
      if(st !== 'interactive') b.append(mk('em', 'er-proj-state', STATE[st] ? STATE[st][lang === 'ar' ? 1 : 0] : ''));
      b.addEventListener('click', () => { if(!openLib(p.id, b)) ask(p.prompt[lang]); });
      list.appendChild(b);
    });
    const all = mk('button', 'er-proj-all', L('افتح مكتبة المشاريع', 'Open the Projects Library')); all.type = 'button'; all.addEventListener('click', () => openLib(null, all));
    box.append(sum, list, all, mk('div', 'er-proj-note', L('المشاريع التفاعلية تعمل في المتصفح دون الذكاء الاصطناعي. «—» تعني غير مُحاكى بعد. الحفظ والمشاركة لاحقاً.', 'Interactive projects run in your browser without the AI. "—" means not simulated yet. Saving and sharing come later.')));
    top.after(box);
  }

  /* ---- Upload error banner + size note ---- */
  const fill = (str, o) => str.replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m));
  window.erUploadError = function(file, maxBytes){
    const host = document.querySelector('.composer'); if(!host) return;
    let n = $('erUploadError'); if(n) n.remove();
    n = mk('div', 'er-upload-error'); n.id = 'erUploadError'; n.setAttribute('role', 'alert');
    const body = mk('div'); body.append(mk('b', '', tr('uploadTooBigTitle')),
      mk('span', '', fill(tr('uploadTooBigBody'), { name: file.name, size: (file.size / 1048576).toFixed(1), max: (maxBytes / 1048576).toFixed(1) })));
    const x = mk('button', '', '✕'); x.type = 'button'; x.setAttribute('aria-label', L('إغلاق', 'Dismiss')); x.onclick = () => n.remove();
    n.append(body, x); host.insertBefore(n, host.firstChild); setTimeout(() => n.remove(), 9000);
  };
  function limitNote(){ const h = $('disclaimer'); if(h && !$('erLimit')){ const s = mk('span', 'er-limit'); s.id = 'erLimit'; s.textContent = ' · ' + fill(tr('uploadLimitNote'), { max: '2.5' }); h.appendChild(s); } }

  /* ---- /simuler command: a hint menu that fills the input; the server already detects "simuler" ---- */
  function setupSlash(){
    const input = $('msgInput'), inner = document.querySelector('.composer-inner'); if(!input || !inner) return;
    inner.style.position = inner.style.position || 'relative';
    let menu = null;
    const close = () => { if(menu){ menu.remove(); menu = null; } input.removeAttribute('aria-expanded'); };
    const open = () => {
      if(menu) return;
      menu = mk('div', 'er-cmd'); menu.setAttribute('role', 'listbox'); menu.id = 'erCmd';
      const it = mk('button', 'er-cmd-item'); it.type = 'button'; it.setAttribute('role', 'option'); it.setAttribute('aria-selected', 'true');
      it.append(mk('code', '', '/simuler'), mk('span', '', L('محاكاة تفاعلية لدارة: /simuler مقسّم جهد 12V', 'Interactive circuit simulation, e.g. /simuler RC low-pass filter')));
      it.addEventListener('click', () => { input.value = '/simuler '; close(); input.focus(); });
      menu.appendChild(it); inner.appendChild(menu); input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-controls', 'erCmd');
    };
    input.addEventListener('input', () => { const v = input.value; (/^\/s?i?m?u?l?e?r?$/i.test(v) && v.length) ? open() : close(); });
    input.addEventListener('keydown', (e) => { if(!menu) return; if(e.key === 'Escape'){ close(); e.stopPropagation(); } else if(e.key === 'Tab'){ e.preventDefault(); input.value = '/simuler '; close(); } });
    document.addEventListener('click', (e) => { if(menu && !menu.contains(e.target) && e.target !== input) close(); });
  }

  /* ---- Share dialog (interface only) ---- */
  function setupShare(){
    const bar = document.querySelector('.chat-topbar'); if(!bar || $('erShareBtn')) return;
    const b = mk('button', 'er-share-btn'); b.id = 'erShareBtn'; b.type = 'button';
    if(window.ERI) b.insertAdjacentHTML('afterbegin', window.ERI('share')); b.append(mk('span', '', L('مشاركة', 'Share'))); b.setAttribute('aria-label', L('مشاركة المحادثة', 'Share conversation')); bar.insertBefore(b, $('guestCountdown'));
    b.addEventListener('click', () => {
      const m = mk('div', 'er-modal'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'erShTitle');
      const c = mk('div', 'er-modal-card'); const h = mk('h2', '', L('مشاركة المحادثة', 'Share conversation')); h.id = 'erShTitle';
      c.append(h, mk('p', 'sub', L('اختر من يستطيع الوصول إلى هذه المحادثة.', 'Choose who can access this conversation.')));
      [['view', L('عرض فقط', 'View only'), L('يقرأ أي شخص لديه الرابط المحادثة دون تعديلها.', 'Anyone with the link can read the conversation but not change it.')],
       ['edit', L('تعاون بالتعديل', 'Can edit'), L('للمستخدمين المسجّلين فقط: يضيفون رسائل إلى المحادثة.', 'Signed-in users only: they can add messages to the conversation.')]].forEach(([v, t, d], i) => {
        const l = mk('label', 'er-perm'); const r = document.createElement('input'); r.type = 'radio'; r.name = 'erPerm'; r.value = v; r.checked = i === 0;
        const w = mk('div'); w.append(mk('b', '', t), mk('small', '', d)); l.append(r, w); c.appendChild(l);
      });
      c.appendChild(mk('div', 'er-pending', L('إنشاء الروابط يحتاج خادماً وسيتوفر في المرحلة 2. لا يُنشأ أي رابط الآن.', 'Creating links needs a backend and arrives in Phase 2. No link is created right now.')));
      const act = mk('div', 'er-modal-actions'); const create = mk('button', 'btn-primary', L('إنشاء رابط', 'Create link')); create.disabled = true; create.title = L('قريباً', 'Coming soon'); create.style.opacity = '.55';
      const close = mk('button', 'btn-ghost', L('إغلاق', 'Close')); close.type = 'button';
      const done = () => { m.remove(); b.focus(); document.removeEventListener('keydown', esc); };
      const esc = (e) => { if(e.key === 'Escape') done(); };
      close.onclick = done; m.addEventListener('click', (e) => { if(e.target === m) done(); }); document.addEventListener('keydown', esc);
      act.append(close, create); c.appendChild(act); m.appendChild(c); document.body.appendChild(m); close.focus();
    });
  }

  function fromLanding(){ try { const id = new URLSearchParams(location.search).get('project'); const p = (window.ER_PROJECTS || []).find(x => x.id === id); if(p){ if(!openLib(p.id)) ask(p.prompt[(typeof getLang === 'function' && getLang()) || 'en']); history.replaceState(null, '', location.pathname); } } catch(e){} }
  function init(){ fromLanding(); renderProjects(); limitNote(); setupSlash(); setupShare(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(() => { renderProjects(); const s = $('erShareBtn'); if(s) s.querySelector('span').textContent = L('مشاركة', 'Share'); const l = $('erLimit'); if(l) l.remove(); limitNote(); }, 50));
  window.addEventListener('storage', () => setTimeout(() => { renderProjects(); }, 0));
})();
