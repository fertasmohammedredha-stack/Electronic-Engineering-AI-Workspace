/* ElectroRed AI — chat additions (frontend only): Projects sidebar section (opens the Projects Library from
   assets/projects-lib.js; falls back to sending the project's question to the chat if that file is missing),
   /simuler command helper, the real Share dialog (Phase 2.2: creates / copies / re-permissions / revokes a link through assets/firebase.js),
   upload error banner. Nothing here calls the AI API or touches the simulation protocol. */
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
    box.append(sum, list, all, mk('div', 'er-proj-note', L('المشاريع التفاعلية تعمل في المتصفح دون الذكاء الاصطناعي. «—» تعني غير مُحاكى بعد. حفظ المشاريع ومشاركتها لاحقاً.', 'Interactive projects run in your browser without the AI. "—" means not simulated yet. Saving and sharing projects come later.')));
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

  /* ---- Share dialog (real sharing: shares/{id} + members + one shared message stream; see firestore.rules) ---- */
  const FB_URL = (document.currentScript && document.currentScript.src ? new URL('firebase.js', document.currentScript.src) : new URL('assets/firebase.js', location.href)).href;
  const fbp = () => import(FB_URL);                                   // same module instance as chat.html's own import
  const shareLink = (id) => new URL('shared.html?s=' + encodeURIComponent(id), location.href).href;
  const errText = (e) => (e && e.code === 'permission-denied') ? tr('shNoRules') : tr('shErr');

  function openShareDialog(opener){
    const st = window.ERChat || {};                                    // { id, user, title } exposed by chat.html
    const m = mk('div', 'er-modal'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'erShTitle');
    const c = mk('div', 'er-modal-card'); const h = mk('h2', '', tr('shTitle')); h.id = 'erShTitle';
    c.append(h, mk('p', 'sub', tr('shSub'))); m.appendChild(c);
    const done = () => { m.remove(); if(opener && opener.focus) opener.focus(); document.removeEventListener('keydown', esc); };
    const esc = (e) => { if(e.key === 'Escape') done(); };
    m.addEventListener('click', (e) => { if(e.target === m) done(); }); document.addEventListener('keydown', esc);
    const body = mk('div', 'er-share-body'); c.appendChild(body);
    const actions = mk('div', 'er-modal-actions'); c.appendChild(actions);
    const closeBtn = mk('button', 'btn-ghost', tr('shClose')); closeBtn.type = 'button'; closeBtn.id = 'erShClose'; closeBtn.onclick = done;
    document.body.appendChild(m);

    const user = st.user, chatId = st.id;
    if(!user){                                                          // guest: nothing is uploaded, sharing needs an account
      body.append(mk('div', 'er-pending', tr('shSignIn')));
      const go = mk('button', 'btn-primary', tr('shSignInBtn')); go.type = 'button'; go.id = 'erShSignIn'; go.onclick = () => { if(typeof window.doSignIn === 'function') window.doSignIn(); };
      actions.append(closeBtn, go); closeBtn.focus(); return;
    }
    if(!chatId){ body.append(mk('div', 'er-pending', tr('shNeedChat'))); actions.append(closeBtn); closeBtn.focus(); return; }

    // COLLABORATIVE SHARING (View only / Can edit selector) — TEMPORARILY DISABLED — RESERVED FOR FUTURE DEVELOPMENT.
    // The selector below is still built, but stays hidden unless COLLAB_SHARING_ENABLED (assets/firebase.js) is true. While it is false
    // the dialog is a single "Share conversation" read-only link: create, copy, revoke.
    let share = null, busy = false, msgTimer = 0, collab = false;
    const status = mk('div', 'er-share-status'); status.id = 'erShStatus'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    const msg = mk('div', 'er-share-msg'); msg.id = 'erShMsg'; msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    const say = (text, kind) => { clearTimeout(msgTimer); msg.textContent = text || ''; msg.className = 'er-share-msg' + (kind ? ' ' + kind : ''); if(text && kind === 'ok') msgTimer = setTimeout(() => { msg.textContent = ''; }, 4000); };
    const radios = {};
    const permBox = mk('div', 'er-share-perms'); permBox.hidden = true;                // shown only when collaborative sharing is enabled
    const roNote = mk('div', 'er-pending', tr('shViewD')); roNote.id = 'erShReadOnly';  // what the single (read-only) link means
    [['view', tr('shViewT'), tr('shViewD')], ['edit', tr('shEditT'), tr('shEditD')]].forEach(([v, t, d]) => {
      const l = mk('label', 'er-perm'); const r = document.createElement('input'); r.type = 'radio'; r.name = 'erPerm'; r.value = v; r.id = 'erPerm-' + v; radios[v] = r;
      const w = mk('div'); w.append(mk('b', '', t), mk('small', '', d)); l.append(r, w); permBox.appendChild(l);
      r.addEventListener('change', refresh);
    });
    const linkRow = mk('div', 'er-share-link'); linkRow.hidden = true;
    const linkIn = mk('input'); linkIn.type = 'text'; linkIn.readOnly = true; linkIn.id = 'erShLink'; linkIn.setAttribute('aria-label', tr('shLink')); linkIn.dir = 'ltr';
    linkIn.addEventListener('focus', () => linkIn.select());
    const copyBtn = mk('button', 'btn-ghost', tr('shCopy')); copyBtn.type = 'button'; copyBtn.id = 'erShCopy';
    linkRow.append(linkIn, copyBtn);
    const confirmBox = mk('div', 'er-share-confirm'); confirmBox.hidden = true; confirmBox.setAttribute('role', 'alert');
    const createBtn = mk('button', 'btn-primary', tr('shCreate')); createBtn.type = 'button'; createBtn.id = 'erShCreate';
    const updateBtn = mk('button', 'btn-primary', tr('shUpdatePerm')); updateBtn.type = 'button'; updateBtn.id = 'erShUpdate';
    const revokeBtn = mk('button', 'btn-ghost er-danger', tr('shRevoke')); revokeBtn.type = 'button'; revokeBtn.id = 'erShRevoke';
    body.append(status, permBox, roNote, linkRow, confirmBox, mk('div', 'er-pending', tr('shNote')), msg);
    actions.append(closeBtn, revokeBtn, updateBtn, createBtn);

    function selectedPerm(){ return collab && radios.edit.checked ? 'edit' : 'view'; }   // [collaborative sharing disabled: always 'view']
    function refresh(){
      const loaded = share !== undefined;
      status.className = 'er-share-status' + (share ? ' on' : '');
      status.textContent = !loaded ? tr('shWorking') : share ? ((collab && share.perm === 'edit') ? tr('shSharedEdit') : tr('shSharedView')) : tr('shNotShared');
      linkRow.hidden = !share;
      if(share) linkIn.value = shareLink(share.id);
      createBtn.hidden = !!share; revokeBtn.hidden = !share; updateBtn.hidden = !(collab && share && share.perm !== selectedPerm());
      [createBtn, updateBtn, revokeBtn, copyBtn, radios.view, radios.edit].forEach(b => { b.disabled = busy; });
    }
    const run = async (fn, okText) => {
      if(busy) return; busy = true; say(tr('shWorking')); refresh();
      try { await fn(); if(okText) say(okText, 'ok'); else say(''); }
      catch(e){ console.error('Share action failed:', e); say(errText(e), 'err'); }
      busy = false; refresh();
    };
    createBtn.onclick = () => run(async () => {
      const fb = await fbp(); const perm = selectedPerm();
      const id = await fb.createShare(chatId, perm, st.title || '', user.displayName || '');
      share = { id, perm }; confirmBox.hidden = true;
    }, null);
    updateBtn.onclick = () => run(async () => { const fb = await fbp(); const perm = selectedPerm(); await fb.setSharePerm(share.id, perm); share.perm = perm; }, tr('shPermUpdated'));
    revokeBtn.onclick = () => {                                         // two-step: the owner must confirm before the link dies
      confirmBox.textContent = ''; confirmBox.hidden = false;
      const yes = mk('button', 'btn-primary er-danger-solid', tr('shRevoke')); yes.type = 'button'; yes.id = 'erShRevokeYes';
      const no = mk('button', 'btn-ghost', tr('shClose')); no.type = 'button'; no.id = 'erShRevokeNo';
      const row = mk('div', 'er-modal-actions'); row.append(no, yes);
      confirmBox.append(mk('p', '', tr('shRevokeConfirm')), mk('small', '', tr('shRevokeNote')), row); no.focus();
      no.onclick = () => { confirmBox.hidden = true; revokeBtn.focus(); };
      yes.onclick = () => { confirmBox.hidden = true; run(async () => { const fb = await fbp(); await fb.revokeShare(share.id); share = null; radios.view.checked = true; }, tr('shRevoked')); };
    };
    copyBtn.onclick = async () => {
      const text = linkIn.value; let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch(e){ /* fall through to the manual path */ }
      if(!ok){ linkIn.focus(); linkIn.select(); try { ok = document.execCommand('copy'); } catch(e){} }
      if(ok){ copyBtn.textContent = '✓ ' + tr('shCopied'); say(tr('shCopied'), 'ok'); setTimeout(() => { copyBtn.textContent = tr('shCopy'); }, 2500); }
      else say(tr('shCopyFail'), 'err');
    };
    // initial state: load the owner's current link for this chat (and keep its title in step with the chat's title)
    share = undefined; radios.view.checked = true; refresh(); busy = true; refresh();
    (async () => {
      try {
        const fb = await fbp(); const found = await fb.getActiveShare(user.uid, chatId);
        collab = fb.COLLAB_SHARING_ENABLED === true; permBox.hidden = !collab; roNote.hidden = collab;
        share = found || null;
        // A link created earlier as "Can edit" is made read-only now (the owner's own action, by opening this dialog), so nobody can keep writing.
        if(share && !collab && share.perm === 'edit'){ try { await fb.setSharePerm(share.id, 'view'); share.perm = 'view'; say(tr('shCollabOff')); } catch(e){ console.error('Could not make the link read-only:', e); share.perm = 'view'; } }
        if(share){ radios[share.perm === 'edit' ? 'edit' : 'view'].checked = true; if(st.title && share.title !== st.title) fb.syncShareTitle(share.id, st.title).catch(() => {}); }
      } catch(e){ console.error('Loading share state failed:', e); share = null; say(errText(e), 'err'); }
      busy = false; refresh(); radios[share && share.perm === 'edit' ? 'edit' : 'view'].focus();
    })();
  }

  function setupShare(){
    const bar = document.querySelector('.chat-topbar'); if(!bar || $('erShareBtn')) return;
    const b = mk('button', 'er-share-btn'); b.id = 'erShareBtn'; b.type = 'button';
    if(window.ERI) b.insertAdjacentHTML('afterbegin', window.ERI('share')); b.append(mk('span', '', tr('shBtn'))); b.setAttribute('aria-label', tr('shBtnAria')); bar.insertBefore(b, $('guestCountdown'));
    b.addEventListener('click', () => openShareDialog(b));
  }

  function fromLanding(){ try { const id = new URLSearchParams(location.search).get('project'); const p = (window.ER_PROJECTS || []).find(x => x.id === id); if(p){ if(!openLib(p.id)) ask(p.prompt[(typeof getLang === 'function' && getLang()) || 'en']); history.replaceState(null, '', location.pathname); } } catch(e){} }
  function init(){ fromLanding(); renderProjects(); limitNote(); setupSlash(); setupShare(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(() => { renderProjects(); const s = $('erShareBtn'); if(s) s.querySelector('span').textContent = tr('shBtn'); const l = $('erLimit'); if(l) l.remove(); limitNote(); }, 50));
  window.addEventListener('storage', () => setTimeout(() => { renderProjects(); }, 0));
})();
