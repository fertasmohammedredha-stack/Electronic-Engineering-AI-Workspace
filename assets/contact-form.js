/* ElectroRed AI — contact form (frontend only).
   There is NO server-side email sending yet. "Send" validates the fields and opens the visitor's own email app with a
   pre-filled draft (mailto:). The page never says "sent": only "draft opened". Phase 2: set ER_CONTACT_ENDPOINT to a real
   backend route and implement submitViaApi(); until then it stays null and the mailto path is used. */
(function(){
  const EMAIL = 'fertasmohammedredha@gmail.com';
  const ER_CONTACT_ENDPOINT = null;           // Phase 2 hook — not connected
  const L = {
    en:{ title:'Send a message', sub:'Fill in the form and we will open an email draft for you to send.', name:'Your name', email:'Your email', topic:'Topic', message:'Message',
      topics:['Question','Bug report','Suggestion','Account or data request','Other'],
      note:'This form does not send anything by itself yet. “Open email draft” opens your email app with your message ready; you press Send there. Direct sending from this page arrives with the backend (Phase 2).',
      send:'Open email draft', copy:'Copy message',
      eName:'Please enter your name.', eEmail:'Please enter a valid email address.', eEmpty:'Please enter your email address.', eMsg:'Please write at least 10 characters.',
      okDraft:'Your email app should now open with the draft. If nothing opened, use “Copy message” and send it to ' + EMAIL + '.', okCopy:'Message copied. Paste it into an email to ' + EMAIL + '.', errCopy:'Could not copy automatically. Select the text and copy it manually.', fix:'Please fix the highlighted fields.' },
    ar:{ title:'أرسل رسالة', sub:'املأ النموذج وسنفتح لك مسودة بريد لترسلها.', name:'اسمك', email:'بريدك الإلكتروني', topic:'الموضوع', message:'الرسالة',
      topics:['سؤال','إبلاغ عن خطأ','اقتراح','طلب متعلق بالحساب أو البيانات','آخر'],
      note:'هذا النموذج لا يرسل شيئاً بنفسه حالياً. زر «افتح مسودة البريد» يفتح تطبيق البريد لديك ومعه رسالتك جاهزة، وتضغط أنت «إرسال» هناك. الإرسال المباشر من هذه الصفحة سيأتي مع الخادم (المرحلة 2).',
      send:'افتح مسودة البريد', copy:'انسخ الرسالة',
      eName:'من فضلك اكتب اسمك.', eEmail:'من فضلك أدخل بريداً إلكترونياً صحيحاً.', eEmpty:'من فضلك أدخل بريدك الإلكتروني.', eMsg:'من فضلك اكتب 10 أحرف على الأقل.',
      okDraft:'يفترض أن يفتح تطبيق البريد بالمسودة. إن لم يحدث شيء فاستعمل «انسخ الرسالة» وأرسلها إلى ' + EMAIL + '.', okCopy:'تم نسخ الرسالة. ألصقها في بريد إلى ' + EMAIL + '.', errCopy:'تعذّر النسخ تلقائياً. حدّد النص وانسخه يدوياً.', fix:'من فضلك صحّح الحقول المظلّلة.' }
  };
  const $ = id => document.getElementById(id), lang = () => (typeof getLang === 'function' && getLang() === 'ar') ? 'ar' : 'en';
  function fill(){
    const form = $('cForm'); if(!form) return; const t = L[lang()];
    $('fTitle').textContent = t.title; $('fSub').textContent = t.sub; $('fNote').textContent = t.note; $('fSend').textContent = t.send; $('fCopy').textContent = t.copy;
    form.querySelectorAll('[data-t]').forEach(n => n.textContent = t[n.dataset.t]);
    const sel = $('cTopic'), cur = sel.selectedIndex; sel.textContent = ''; t.topics.forEach((x, i) => { const o = document.createElement('option'); o.value = i; o.textContent = x; sel.appendChild(o); }); sel.selectedIndex = Math.max(cur, 0);
  }
  function setState(field, msg){ const box = document.querySelector('[data-f="' + field + '"]'); box.classList.toggle('invalid', !!msg); box.classList.toggle('valid', !msg); const m = box.querySelector('.msg'); if(m) m.textContent = msg || ''; const inp = box.querySelector('input,textarea'); if(inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
  function validate(){
    const t = L[lang()], v = { name: $('cName').value.trim(), email: $('cEmail').value.trim(), message: $('cMsg').value.trim() };
    const bad = { name: v.name.length < 2 ? t.eName : '', email: !v.email ? t.eEmpty : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) ? '' : t.eEmail), message: v.message.length < 10 ? t.eMsg : '' };
    Object.keys(bad).forEach(k => setState(k, bad[k])); return { ok: !bad.name && !bad.email && !bad.message, v };
  }
  const body = v => { const t = L[lang()]; return v.message + '\n\n— ' + v.name + ' <' + v.email + '>\n(' + t.topics[$('cTopic').selectedIndex] + ')'; };
  function status(kind, text){ const s = $('fStatus'); s.hidden = false; s.className = 'er-status ' + kind; s.textContent = text; }
  function submitViaMailto(v){ const subj = '[ElectroRed AI] ' + L[lang()].topics[$('cTopic').selectedIndex]; location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body(v)); }
  function init(){
    const form = $('cForm'); if(!form) return; fill();
    form.addEventListener('submit', e => { e.preventDefault(); const r = validate(), t = L[lang()]; if(!r.ok){ status('err', t.fix); form.querySelector('.invalid input, .invalid textarea')?.focus(); return; } if(ER_CONTACT_ENDPOINT){ /* Phase 2: submitViaApi(r.v) */ } submitViaMailto(r.v); status('ok', t.okDraft); });
    $('fCopy').addEventListener('click', async () => { const r = validate(), t = L[lang()]; if(!r.ok){ status('err', t.fix); return; } try { await navigator.clipboard.writeText('To: ' + EMAIL + '\n\n' + body(r.v)); status('ok', t.okCopy); } catch(_){ status('err', t.errCopy); } });
    ['cName', 'cEmail', 'cMsg'].forEach(id => $(id).addEventListener('blur', () => { if($(id).value || $(id).closest('.invalid')) validate(); }));
    $('cMsg').addEventListener('input', () => { $('cCount').textContent = $('cMsg').value.length + ' / 2000'; });
  }
  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
  document.getElementById('langToggle')?.addEventListener('click', () => setTimeout(() => { fill(); $('fStatus').hidden = true; ['name','email','message'].forEach(k => { const b = document.querySelector('[data-f="'+k+'"]'); b.classList.remove('invalid','valid'); b.querySelector('.msg').textContent=''; }); }, 30));
})();
