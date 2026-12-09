/* ElectroRed AI — shared conversation page (shared.html?s=<shareId>). Phase 2.2.
   What it does:   validates the link, joins the shared conversation, shows the messages live, lets "Can edit" visitors add new
                   plain-text messages. Nothing private is drawn before access is confirmed by Firestore.
   What it never does: edit/delete a message, rename/delete the chat, touch the owner's other chats or profile, call the AI API.
   Authorization is NOT decided here: every read/write below is re-checked by firestore.rules (see that file). The checks in this
   file only decide what to SHOW. */
import { getShare, watchShare, signInViewer, watchAuthRaw, joinShare, watchSharedMessages, addSharedMessage, signInWithGoogle, auth, COLLAB_SHARING_ENABLED } from './firebase.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const n = document.createElement(tag); if(cls) n.className = cls; if(txt != null) n.textContent = txt; return n; };
const fill = (str, o) => str.replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m));
const MAX_LEN = 8000;                                        // must match firestore.rules (validEditorMessage)
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let share = null, user = null, owner = false;
let unsubShare = null, unsubMsgs = null, lastIds = [], lastMsgs = [], started = false, rendered = false;

/* ---------------- states (loading / invalid / revoked / denied / error) ---------------- */
let lastState = null;                                        // remembered so a language switch can redraw it
function showState(kind, icon, titleKey, descKey, makeActions) {
  lastState = [kind, icon, titleKey, descKey, makeActions];
  const s = $('shState'); s.textContent = '';
  $('chatInner').hidden = true; $('shComposer').hidden = true; $('shBanner').hidden = true; $('shHead').hidden = true;
  if(kind === 'loading') s.append(el('div', 'sh-spin'));
  else s.append(el('div', 'sh-ic', icon));
  s.dataset.state = kind;
  s.append(el('h1', '', tr(titleKey)));
  if(descKey) s.append(el('p', '', tr(descKey)));
  (makeActions ? makeActions() : []).forEach(a => s.append(a));
}
const retryBtn = () => { const b = el('button', 'primary', tr('shpRetry')); b.type = 'button'; b.id = 'shRetry'; b.onclick = () => location.reload(); return b; };
const homeLink = () => { const a = el('a', '', tr('shpHome')); a.href = 'chat.html'; return a; };

function teardown() {
  if(unsubShare) { unsubShare(); unsubShare = null; }
  if(unsubMsgs) { unsubMsgs(); unsubMsgs = null; }
  $('chatInner').textContent = ''; lastIds = [];            // drop everything that was drawn: a revoked link must not leave content on screen
}
const showRevoked = () => { teardown(); showState('revoked', '🚫', 'shpRevokedT', 'shpRevokedD', () => [homeLink()]); };
const showDenied = () => { teardown(); showState('denied', '🔒', 'shpDeniedT', 'shpDeniedD', () => [homeLink()]); };
const showInvalid = () => { teardown(); showState('invalid', '❓', 'shpInvalidT', 'shpInvalidD', () => [homeLink()]); };
const showError = () => { teardown(); showState('error', '⚠️', 'shpErrT', 'shpErrD', () => [retryBtn()]); };

/* ---------------- rendering ---------------- */
// The AI's text is Markdown that may contain raw HTML. In the owner's own chat that is the owner's risk; here OTHER people open it,
// so the HTML produced by marked is run through an allow-list sanitizer before it touches the page.
const ALLOWED_TAGS = new Set(['P', 'BR', 'HR', 'STRONG', 'B', 'EM', 'I', 'DEL', 'S', 'CODE', 'PRE', 'BLOCKQUOTE', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'A', 'SPAN', 'DIV', 'SUP', 'SUB']);
const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'MATH', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT', 'OPTION', 'LINK', 'META', 'BASE', 'IMG', 'VIDEO', 'AUDIO', 'SOURCE', 'CANVAS', 'FRAME', 'FRAMESET', 'APPLET']);
function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString('<!doctype html><body>' + html, 'text/html');   // inert document: nothing runs or loads
  const walk = (node) => {
    [...node.children].forEach(child => {
      const tag = child.tagName;
      if(DROP_TAGS.has(tag)) { child.remove(); return; }
      if(!ALLOWED_TAGS.has(tag)) { walk(child); child.replaceWith(...child.childNodes); return; }   // unknown tag: keep its text, drop the tag
      [...child.attributes].forEach(a => {
        const n = a.name.toLowerCase(), v = a.value;
        const ok = (tag === 'A' && n === 'href' && /^(https?:|mailto:)/i.test(v.replace(/[\u0000-\u0020\u00A0]+/g, ''))) ||
                   (tag === 'A' && n === 'title') ||
                   (n === 'class' && (tag === 'CODE' || tag === 'PRE' || tag === 'SPAN') && /^(language-[\w+#.-]+|hljs[\w -]*)$/.test(v)) ||
                   ((tag === 'TH' || tag === 'TD') && n === 'align' && /^(left|right|center)$/.test(v));
        if(!ok) child.removeAttribute(a.name);
      });
      if(tag === 'A') { child.setAttribute('rel', 'noopener noreferrer nofollow'); child.setAttribute('target', '_blank'); if(!child.hasAttribute('href')) child.removeAttribute('target'); }
      walk(child);
    });
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

function renderBot(box, text) {
  const math = [], sims = [];
  const stash = (tex, display) => { math.push({ tex, display }); return '@@MATH' + (math.length - 1) + '@@'; };
  let src = String(text || '');
  src = src.replace(/(^|\n)~~~(?:electrored|dara)-file[^\n]*\n[\s\S]*?\n~~~[ \t]*(?=\n|$)/g, '$1\n@@FILE@@\n').replace(/(^|\n)~~~(?:electrored|dara)-file[\s\S]*$/, '$1\n@@FILE@@\n');
  src = src.replace(/(^|\n)~~~electrored-sim[^\n]*\n([\s\S]*?)\n~~~[ \t]*(?=\n|$)/g, (m, lead, body) => { sims.push(body); return lead + '\n@@SIM' + (sims.length - 1) + '@@\n'; });
  src = src.replace(/(^|\n)~~~electrored-sim[\s\S]*$/, '$1\n');
  src = src.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => stash(m, true));
  src = src.replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => stash(m, true));
  src = src.replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => stash(m, false));
  src = src.replace(/\$([^\s$](?:[^\n$]*?[^\s$])?)\$/g, (_, m) => stash(m, false));
  let html = window.marked ? window.marked.parse(src, { breaks: true }) : escapeHtml(src).replace(/\n/g, '<br>');
  html = sanitizeHtml(html);                                                    // <- sanitize BEFORE adding the trusted KaTeX / widget markup
  html = html.replace(/@@MATH(\d+)@@/g, (_, i) => {
    const { tex, display } = math[+i];
    if(!window.katex) return escapeHtml(tex);
    try { return window.katex.renderToString(tex.trim(), { displayMode: display, throwOnError: false, trust: false }); } catch(e) { return escapeHtml(tex); }
  });
  html = html.replace(/<p>\s*(@@(?:SIM\d+|FILE)@@)\s*<\/p>/g, '$1')
             .replace(/@@FILE@@/g, '<div class="file-card pending">' + escapeHtml(tr('shpFileNote')) + '</div>')
             .replace(/@@SIM(\d+)@@/g, '<span class="sim-slot" data-i="$1"></span>');
  box.innerHTML = html;
  if(window.hljs) box.querySelectorAll('pre code').forEach(b => { try { window.hljs.highlightElement(b); } catch(e) {} });
  box.querySelectorAll('.sim-slot').forEach(slot => {                           // interactive simulations: validated JSON drawn by the existing simulator
    const card = el('div');
    try { if(!window.ERSimUI) throw new Error('no simulator'); window.ERSimUI.mount(card, window.ERSimUI.parseBlock(sims[+slot.dataset.i]), {}); }
    catch(e) { card.textContent = tr('shpSimNote'); card.className = 'sh-note'; }
    slot.replaceWith(card);
  });
}

const IMG_OK = /^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/;     // no SVG, no external URLs
function bubbleFor(m) {
  const b = el('div', 'bubble ' + (m.role === 'bot' ? 'bot' : 'user')); b.dataset.id = m.id;
  if(m.role === 'bot') { renderBot(b, m.text); return b; }
  // who wrote it (text only, never HTML)
  const mine = user && m.authorUid && m.authorUid === user.uid;
  if(m.authorUid) {
    const l = el('div', 'bubble-author'); l.style.color = colorFor(m.authorUid);
    l.append(el('i'), el('span', '', mine ? tr('shpYou') : (m.authorName || '?')), el('small', '', tr('shCollab')));
    b.append(l);
  } else if(share && share.ownerName) {
    const l = el('div', 'bubble-author'); l.style.color = 'var(--cyan)';
    l.append(el('i'), el('span', '', share.ownerName), el('small', '', tr('shpOwner')));
    b.append(l);
  }
  const att = m.attachment || (m.image ? { kind: 'image', dataUrl: m.image } : null);
  if(att) {
    if(att.kind === 'image' && typeof att.dataUrl === 'string' && att.dataUrl.length <= 800000 && IMG_OK.test(att.dataUrl)) { const img = el('img', 'msg-img'); img.src = att.dataUrl; img.alt = ''; b.append(img); }
    else { const chip = el('div', 'file-chip', '📎 ' + String(att.name || att.kind || '').slice(0, 120)); b.append(chip); }
  }
  if(m.text) { const t = el('div', 'msg-text', m.text); t.dir = 'auto'; b.append(t); }
  return b;
}
function colorFor(uid) { let h = 0; for(const ch of String(uid)) h = (h * 31 + ch.charCodeAt(0)) % 360; return 'hsl(' + h + ' 70% 62%)'; }

function renderMessages(msgs) {
  lastMsgs = msgs;
  const inner = $('chatInner'), scroller = $('chatScroll');
  const ids = msgs.map(m => m.id);
  const nearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 140;
  const prefixSame = lastIds.length <= ids.length && lastIds.every((id, i) => id === ids[i]);
  if(!prefixSame) { inner.textContent = ''; lastIds = []; }           // something was removed/reordered: redraw everything in the stored order
  msgs.slice(lastIds.length).forEach(m => inner.append(bubbleFor(m)));
  lastIds = ids;
  if(!msgs.length && !inner.querySelector('.sh-empty')) inner.append(el('div', 'sh-empty', tr('shpEmpty')));
  else if(msgs.length) inner.querySelectorAll('.sh-empty').forEach(n => n.remove());
  if(!rendered || nearBottom) scroller.scrollTop = scroller.scrollHeight;
  rendered = true;
}

/* ---------------- header / banner / composer ---------------- */
// COLLABORATIVE SHARING (composer for "Can edit" links) — TEMPORARILY DISABLED — RESERVED FOR FUTURE DEVELOPMENT.
// permOf() is the only place that decides what a link allows: while COLLAB_SHARING_ENABLED (assets/firebase.js) is false every link is
// shown as read-only, even if its record still says "edit". All the collaborative code below (sign-in banner, composer, send()) is kept as is.
const permOf = (sh) => (COLLAB_SHARING_ENABLED && sh && sh.perm === 'edit') ? 'edit' : 'view';
const canWrite = () => !!(user && !user.isAnonymous && !owner && share && permOf(share) === 'edit');
function paintChrome() {
  $('shHead').hidden = false;
  $('shName').textContent = share.title || tr('shpTitle');
  const badge = $('shBadge'); badge.textContent = owner ? tr('shpOwner') : permOf(share) === 'edit' ? tr('shpEditBadge') : tr('shpViewBadge'); badge.className = 'sh-badge' + (permOf(share) === 'edit' ? ' edit' : '');
  document.title = (share.title || tr('shpTitle')) + ' · ElectroRed AI';
  const bn = $('shBanner'); bn.textContent = ''; bn.hidden = false;
  if(owner) {
    bn.append(el('span', '', tr('shpOwnerNote')));
    const a = el('a', '', tr('shpOpenChat')); a.href = 'chat.html'; a.id = 'shOpenChat'; a.onclick = () => { try { localStorage.setItem('lastOpenChat', share.chatId); } catch(e) {} };
    bn.append(el('div', 'sh-actions')); bn.lastChild.append(a);
  } else if(permOf(share) === 'edit' && !canWrite()) {                  // "Can edit" needs a real account (reliable identity)
    bn.append(el('span', '', tr('shpSignInEdit')));
    const act = el('div', 'sh-actions');
    const g = el('button', 'primary', tr('shpGoogle')); g.type = 'button'; g.id = 'shGoogle';
    g.onclick = async () => { try { await signInWithGoogle(); } catch(e) { console.error('Sign-in failed:', e); } };
    const l = el('a', '', tr('shpLogin')); l.href = 'login.html'; l.id = 'shLogin';
    act.append(g, l); bn.append(act);
  } else if(permOf(share) !== 'edit') {
    bn.append(el('span', '', tr('shpViewNote')));
  } else {
    bn.hidden = true;
  }
  $('shComposer').hidden = !canWrite();
}

/* ---------------- start ---------------- */
async function start() {
  if(started) return; started = true;
  const id = new URLSearchParams(location.search).get('s') || '';
  if(!/^[A-Za-z0-9_-]{20,128}$/.test(id)) { showInvalid(); return; }          // malformed: do not even ask the database
  showState('loading', '', 'shpLoading', null);

  let first;
  try { first = await getShare(id); } catch(e) { console.error('Reading the share failed:', e); e && e.code === 'permission-denied' ? showDenied() : showError(); return; }
  if(!first) { showInvalid(); return; }
  if(first.active !== true) { showRevoked(); return; }
  share = first;

  // who is looking? Visitors who are not signed in get an anonymous account (no registration needed for "View only").
  user = auth.currentUser;
  if(!user) { try { user = await signInViewer(); } catch(e) { console.error('Anonymous sign-in unavailable:', e); showState('signin', '🔑', 'shpNeedSignIn', null, () => [signInButton(), homeLink()]); return; } }
  owner = !!(user && user.uid === share.ownerUid && !user.isAnonymous);

  if(!owner) {
    try { await joinShare(share.chatId, share.id); }
    catch(e) {
      console.error('Joining failed:', e);
      try { const again = await getShare(id); if(!again) return showInvalid(); if(again.active !== true) return showRevoked(); } catch(_) { return showError(); }
      return showDenied();
    }
  }

  $('shState').textContent = ''; $('shState').removeAttribute('data-state'); lastState = null; $('chatInner').hidden = false;
  paintChrome();
  // live: the share record (revocation / permission change) and the message stream
  unsubShare = watchShare(share.id, (s) => {
    if(!s) return showInvalid();
    if(s.active !== true) return showRevoked();
    if(permOf(s) !== permOf(share)) { share = s; paintChrome(); }
    else share = s;
  }, () => { /* a network blip: the message listener reports real failures */ });
  unsubMsgs = watchSharedMessages(share.chatId, renderMessages, async (err) => {
    console.error('Message stream error:', err);
    try { const s = await getShare(share.id); if(!s) return showInvalid(); if(s.active !== true) return showRevoked(); } catch(_) { return showError(); }
    if(err && err.code === 'permission-denied') showDenied(); else showError();
  });
}
function signInButton() { const g = el('button', 'primary', tr('shpGoogle')); g.type = 'button'; g.id = 'shGoogle'; g.onclick = async () => { try { await signInWithGoogle(); } catch(e) { console.error(e); } }; return g; }

/* ---------------- sending (editors only; the rules enforce the same limits) ---------------- */
async function send() {
  if(!canWrite()) return;
  const input = $('shInput'), btn = $('shSend'), errBox = $('shSendErr');
  const text = input.value.trim(); errBox.hidden = true;
  if(!text) return;
  if(text.length > MAX_LEN) { errBox.textContent = fill(tr('shpTooLong'), { max: MAX_LEN }); errBox.hidden = false; return; }
  input.disabled = true; btn.disabled = true;
  try { await addSharedMessage(share.chatId, text, user.displayName || tr('shCollab')); input.value = ''; input.style.height = ''; }
  catch(e) {
    console.error('Sending failed:', e);
    errBox.textContent = e && e.code === 'permission-denied' ? tr('shpPermChanged') : tr('shpSendFail'); errBox.hidden = false;
  }
  input.disabled = false; btn.disabled = false; input.focus();
}
$('shSend').addEventListener('click', send);
$('shInput').addEventListener('keydown', (e) => { if(e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
$('shInput').addEventListener('input', (e) => { const t = e.target; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; });

/* An account change after the first load (e.g. Google sign-in from the banner) simply reloads: the whole join/permission flow then
   runs again for the new identity. */
let firstAuth = true, knownUid;
watchAuthRaw((u) => {
  const uid = u ? u.uid : null;
  if(firstAuth) { firstAuth = false; knownUid = uid; start(); return; }
  if(uid && uid !== knownUid && started && !(u.isAnonymous)) location.reload();
  knownUid = uid;
});
window.addEventListener('pagehide', () => teardown());

/* Language switch (lang.js flips the page language and the static texts; this redraws what the script builds). */
$('langToggle') && $('langToggle').addEventListener('click', () => setTimeout(() => {
  if(lastState) { const [k, i, t, d, m] = lastState; showState(k, i, t, d, m); return; }
  if(!share) return;
  paintChrome(); lastIds = []; $('chatInner').textContent = ''; renderMessages(lastMsgs);
}, 0));
