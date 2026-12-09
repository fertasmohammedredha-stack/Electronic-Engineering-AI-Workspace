/* ElectroRed AI — Electronics Projects Library (Phase 2.1). Presentation + interaction only.
   - Catalogue data (titles, status, explanations, the simulation binding) lives in assets/projects-data.js.
   - Simulation is done by the EXISTING engine: assets/sim.js (solver) + assets/simui.js (templates, schematics, plots).
     This file calls ERSimUI.templates[...] / resolveParams / runTemplate / svgWrap. It adds no solver code.
   - Nothing here talks to the AI, Firebase or the network: opening, editing and running a project never sends a request.
   Public API: window.ERLib = { open(id?), close(), isOpen(), parseValue(text), askAI(id) } */
(function () {
  'use strict';
  const doc = document;
  const lang = () => ((typeof getLang === 'function' && getLang() === 'ar') ? 'ar' : 'en');
  const L = (ar, en) => (lang() === 'ar' ? ar : en);
  const pick = o => (o && (o[lang()] || o.en)) || '';
  const isNum = x => typeof x === 'number' && isFinite(x);
  const mk = (tag, cls, txt) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const UI = () => window.ERSimUI;

  const STATUS = {
    interactive: { en: 'Interactive', ar: 'تفاعلي' },
    preview: { en: 'AI explanation only', ar: 'شرح بالذكاء الاصطناعي فقط' },
    unsupported: { en: 'Not simulated yet', ar: 'غير مُحاكى بعد' }
  };
  const LEVEL = { beginner: { en: 'Beginner', ar: 'مبتدئ' }, intermediate: { en: 'Intermediate', ar: 'متوسط' }, advanced: { en: 'Advanced', ar: 'متقدم' } };

  /* ---------- reading a typed value: "4.7k", "100n", "10 kΩ", "1e-6", "2.2µF" ---------- */
  const PREFIX = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
  const VALUE_RE = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(meg|MEG|Meg|[pnuµμmkKMG])?(?:Ω|[Oo]hms?|Hz|hz|HZ|[FHVAs])?$/;
  function parseValue(text) {
    const s = String(text == null ? '' : text).replace(/[\s\u00A0]+/g, '').replace(/[,،]/g, '.');
    if (!s) return NaN;
    const m = VALUE_RE.exec(s);
    if (!m) return NaN;
    const mult = m[2] ? (m[2].toLowerCase() === 'meg' ? 1e6 : PREFIX[m[2]]) : 1;
    const v = parseFloat(m[1]) * mult;
    return isFinite(v) ? v : NaN;
  }
  const posToVal = (q, pos) => (q.log ? q.min * Math.pow(q.max / q.min, pos / 1000) : q.min + (q.max - q.min) * pos / 1000);
  const valToPos = (q, v) => Math.min(1000, Math.max(0, Math.round(1000 * (q.log ? Math.log(v / q.min) / Math.log(q.max / q.min) : (v - q.min) / (q.max - q.min || 1)))));
  const fmt = q => UI().eng(q.val, q.u).replace(/\s+/g, '');
  const fmtRange = q => UI().eng(q.min, q.u).replace(/\s+/g, '') + ' – ' + UI().eng(q.max, q.u).replace(/\s+/g, '');

  /* ---------- styles (injected once; the simulator's own CSS is injected by ERSimUI the first time it mounts) ---------- */
  const CSS = `
.erl-overlay{position:fixed;inset:0;z-index:130;display:grid;place-items:center;background:rgba(3,8,16,.66);padding:14px}
.erl-panel{width:min(1120px,100%);height:min(94vh,100%);display:flex;flex-direction:column;background:var(--bg);color:var(--ink);border:1px solid var(--line-strong);border-radius:16px;box-shadow:var(--shadow);overflow:hidden}
.erl-bar{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line);background:var(--surface)}
.erl-bar h2{font-size:17px;margin:0;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.erl-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line-strong);background:transparent;color:var(--ink);border-radius:9px;padding:8px 14px;font-weight:600;font-size:13.5px;font-family:inherit;cursor:pointer;line-height:1.2}
.erl-btn:hover{border-color:var(--blue)} .erl-btn:focus-visible,.erl-card:focus-visible,.erl-row input:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
.erl-btn.primary{background:var(--red-solid,#E01F3D);border-color:transparent;color:#fff}
.erl-btn.primary:hover{filter:brightness(1.08)}
.erl-btn[disabled]{opacity:.5;cursor:not-allowed}
.erl-body{flex:1;overflow:auto;padding:16px;min-height:0}
.erl-intro{color:var(--ink-soft);font-size:14px;margin:0 0 14px;max-width:760px}
.erl-sec{font:600 12px 'JetBrains Mono',monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-soft);margin:18px 0 10px}
.erl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.erl-card{display:flex;flex-direction:column;gap:8px;text-align:start;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:14px;font:inherit;cursor:pointer}
.erl-card:hover{border-color:var(--blue)}
.erl-card h3{font-size:15.5px;margin:0} .erl-card p{margin:0;font-size:13.5px;color:var(--ink-soft)}
.erl-card.off{opacity:.9}
.erl-art{height:112px;border-radius:10px;background:linear-gradient(135deg,color-mix(in srgb,var(--blue) 12%,var(--bg-2)),color-mix(in srgb,var(--red) 8%,var(--bg-2)));color:var(--cyan);display:grid;place-items:center;border:1px solid var(--line)}
.erl-art svg{width:94%;height:104px}
.erl-art.big{height:150px;max-width:420px} .erl-art.big svg{height:140px}
.erl-art .lb{fill:currentColor;stroke:none;font:600 8.5px 'JetBrains Mono',monospace;opacity:.85} .erl-art .dot{fill:currentColor;stroke:none}
.erl-art .hl,.erl-art .sw{stroke:var(--red)} .erl-art .src{stroke:var(--blue-solid,#3b82f6)} .erl-art .arw{stroke:var(--ink-soft);stroke-width:1.4} .erl-art .gate{stroke:var(--cyan)}
.erl-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.erl-lvl{font:600 11px 'JetBrains Mono',monospace;text-transform:uppercase;letter-spacing:.05em;color:var(--blue)} .erl-lvl.intermediate{color:var(--cyan)} .erl-lvl.advanced{color:var(--red)}
.erl-tag{font:600 10.5px 'JetBrains Mono',monospace;padding:1px 8px;border-radius:999px;border:1px solid var(--line-strong);color:var(--ink-soft)}
.erl-tag.interactive{color:var(--ok);border-color:var(--ok)} .erl-tag.unsupported{color:var(--red);border-color:var(--red)}
.erl-tags{display:flex;flex-wrap:wrap;gap:6px} .erl-tags span{font:500 11.5px 'JetBrains Mono',monospace;color:var(--ink-soft);border:1px solid var(--line);border-radius:999px;padding:1px 8px}
.erl-head h3{font-size:20px;margin:6px 0 4px} .erl-head p{margin:6px 0 0;color:var(--ink-soft);font-size:14.5px;max-width:820px}
.erl-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:14px}
.erl-box{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;min-width:0}
.erl-box h4{margin:0 0 8px;font:600 12px 'JetBrains Mono',monospace;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-soft)}
.erl-panel .sim-card.erl-plain{max-width:none;margin:0;border:0;background:transparent;border-radius:0;overflow:visible}
.erl-panel .sim-sch{max-height:260px}
.erl-row{display:grid;grid-template-columns:minmax(92px,.9fr) minmax(0,1.6fr) minmax(92px,.8fr);align-items:center;gap:8px;padding:6px 0;font-size:13px}
.erl-lab{display:flex;flex-direction:column;min-width:0} .erl-lab b{font-weight:600;font-size:12.5px;overflow:hidden;text-overflow:ellipsis} .erl-lab code{font:600 11px 'JetBrains Mono',monospace;color:var(--ink-soft)}
.erl-row input[type=range]{width:100%;min-width:0;accent-color:var(--red-solid,#E01F3D)}
.erl-row input[type=text]{width:100%;min-width:0;box-sizing:border-box;background:var(--bg);color:var(--ink);border:1px solid var(--line-strong);border-radius:8px;padding:6px 8px;font:600 13px 'JetBrains Mono',monospace;direction:ltr;text-align:end}
.erl-row input[aria-invalid=true]{border-color:var(--danger,#ff5a6e)}
.erl-err{grid-column:1/-1;color:var(--danger,#ff5a6e);font-size:12.5px}
.erl-actions{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 4px}
.erl-status{min-height:20px;margin:6px 0 8px;font-size:12.5px;color:var(--ink-soft)} .erl-status.err{color:var(--danger,#ff5a6e)} .erl-status.ok{color:var(--ok)}
.erl-results.stale .sim-reads,.erl-results.stale .sim-plots{opacity:.45}
.erl-steps{margin-top:8px} .erl-steps h4{margin:0 0 6px}
.erl-steps ol{margin:0; padding-inline-start:20px; display:grid; gap:5px; font:500 12px 'JetBrains Mono',monospace; color:var(--ink); direction:ltr; text-align:left; overflow-wrap:anywhere}
.erl-ex{border:1px solid var(--line); border-radius:12px; padding:10px; margin-top:8px; background:var(--bg)}
.erl-ex p{margin:0 0 8px; font-size:13.5px}
.erl-ex-row{display:flex; flex-wrap:wrap; gap:8px; align-items:center}
.erl-ex-row input{flex:1; min-width:120px; box-sizing:border-box; background:var(--surface); color:var(--ink); border:1px solid var(--line-strong); border-radius:8px; padding:7px 9px; font:600 13px 'JetBrains Mono',monospace; direction:ltr; text-align:end}
.erl-ex-row input:focus-visible{outline:2px solid var(--cyan); outline-offset:2px}
.erl-ex-msg{min-height:18px; margin-top:6px; font-size:13px; color:var(--ink-soft)} .erl-ex-msg.ok{color:var(--ok)} .erl-ex-msg.err{color:var(--danger,#ff5a6e)}
.erl-note{border:1px dashed var(--line-strong);border-radius:10px;padding:10px 12px;font-size:13.5px;color:var(--ink-soft);margin-top:12px}
.erl-note.warn{border-color:var(--red);color:var(--ink)}
.erl-theory{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:16px}
.erl-theory p,.erl-theory li{font-size:13.5px;color:var(--ink-soft);margin:0 0 8px} .erl-theory ul{margin:0;padding-inline-start:18px}
.erl-eq{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;margin-bottom:8px;background:var(--bg)}
.erl-eq code{font:600 13.5px 'JetBrains Mono',monospace;color:var(--cyan);direction:ltr;text-align:start;overflow-wrap:anywhere} .erl-eq span{font-size:12.5px;color:var(--ink-soft)}
.erl-foot{font-size:12px;color:var(--ink-soft);margin-top:18px}
@media (max-width:900px){.erl-cols,.erl-theory{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){.erl-overlay{padding:0}.erl-panel{height:100%;border-radius:0;border-width:0}.erl-body{padding:12px}.erl-row{grid-template-columns:minmax(80px,.8fr) minmax(0,1.5fr) minmax(84px,.8fr)}}
`;
  let cssDone = false;
  function ensureCss() {
    if (cssDone) return; cssDone = true;
    const st = mk('style'); st.id = 'erlStyles'; st.textContent = CSS; doc.head.appendChild(st);
    // The simulator injects its own CSS (.sim-card, .sim-chip, .sim-plots …) the first time it draws something.
    try { UI().mount(mk('div'), { ok: false }); } catch (e) { /* the schematic/plots would just be unstyled */ }
  }

  /* ---------- state ---------- */
  let overlay = null, opener = null, view = { name: 'catalog', id: null }, cur = null, keyHandler = null;
  const saved = {};            // project id -> { paramKey: value } (kept in memory for this page only)
  const projects = () => window.ER_PROJECTS || [];
  const byId = id => projects().find(p => p.id === id);

  /* ---------- shell ---------- */
  function open(id, from) {
    if (!projects().length) return;
    ensureCss();
    if (!overlay) {
      opener = from || doc.activeElement;
      overlay = mk('div', 'erl-overlay');
      overlay.addEventListener('mousedown', e => { if (e.target === overlay) close(); });
      keyHandler = e => {
        if (!overlay) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
        if (e.key === 'Tab') {
          const f = [...overlay.querySelectorAll('button,input,[href],[tabindex]:not([tabindex="-1"])')].filter(n => !n.disabled && n.offsetParent !== null);
          if (!f.length) return;
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      };
      doc.addEventListener('keydown', keyHandler, true);
      doc.body.appendChild(overlay);
      doc.body.style.overflow = 'hidden';
      if (typeof window.setSidebarOpen === 'function' && window.innerWidth < 860) { try { window.setSidebarOpen(false); } catch (e) { } }
    }
    if (id && byId(id)) openProject(id); else showCatalog();
  }
  function close() {
    if (!overlay) return;
    doc.removeEventListener('keydown', keyHandler, true);
    overlay.remove(); overlay = null; cur = null; doc.body.style.overflow = '';
    if (opener && opener.focus && doc.contains(opener)) { try { opener.focus(); } catch (e) { } }
    opener = null;
  }
  function shell() {
    overlay.textContent = '';
    const panel = mk('div', 'erl-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'erlTitle');
    panel.dir = lang() === 'ar' ? 'rtl' : 'ltr';
    const bar = mk('div', 'erl-bar');
    if (view.name === 'project') {
      const back = mk('button', 'erl-btn'); back.type = 'button'; back.id = 'erlBack';
      const arrow = mk('span', '', lang() === 'ar' ? '→' : '←'); arrow.setAttribute('aria-hidden', 'true'); back.append(arrow, mk('span', '', L('كل المشاريع', 'All projects')));
      back.addEventListener('click', () => showCatalog()); bar.appendChild(back);
    }
    const h = mk('h2', '', L('مكتبة مشاريع الإلكترونيك', 'Electronics Projects Library')); h.id = 'erlTitle'; h.tabIndex = -1;
    const x = mk('button', 'erl-btn', '✕'); x.type = 'button'; x.id = 'erlClose'; x.setAttribute('aria-label', L('إغلاق', 'Close')); x.addEventListener('click', close);
    bar.append(h, x);
    const body = mk('div', 'erl-body'); body.id = 'erlBody';
    panel.append(bar, body); overlay.appendChild(panel);
    return body;
  }

  /* ---------- catalogue ---------- */
  function showCatalog() {
    view = { name: 'catalog', id: null }; cur = null;
    const body = shell();
    body.appendChild(mk('p', 'erl-intro', L('مشاريع إلكترونيك جاهزة: افتح مشروعاً، غيّر قيم العناصر، شغّل المحاكاة، وراجع النتائج والمعادلات. تعمل المحاكاة داخل المتصفح ولا تحتاج إلى الذكاء الاصطناعي.', 'Ready-made electronics projects: open one, change the component values, run the simulation and read the results and equations. Simulations run in your browser and do not need the AI.')));
    const groups = [['interactive', L('مشاريع تفاعلية', 'Interactive projects')], ['other', L('شروحات بلا محاكاة', 'Explanations without simulation')]];
    groups.forEach(([g, title]) => {
      const list = projects().filter(p => (g === 'interactive') === (p.status === 'interactive'));
      if (!list.length) return;
      body.appendChild(mk('div', 'erl-sec', title));
      const grid = mk('div', 'erl-grid'); grid.setAttribute('data-group', g);
      list.forEach(p => {
        const c = mk('button', 'erl-card' + (p.status === 'interactive' ? '' : ' off')); c.type = 'button'; c.setAttribute('data-id', p.id);
        const art = mk('div', 'erl-art'); art.innerHTML = p.art; art.setAttribute('aria-hidden', 'true');
        const meta = mk('div', 'erl-meta'); meta.append(mk('span', 'erl-lvl ' + p.level, pick(LEVEL[p.level])), mk('span', 'erl-tag ' + p.status, pick(STATUS[p.status])));
        const tags = mk('div', 'erl-tags'); (p.tags || []).forEach(t => tags.appendChild(mk('span', '', t)));
        c.append(art, meta, mk('h3', '', pick(p.title)), mk('p', '', pick(p.desc)), tags);
        c.addEventListener('click', () => openProject(p.id)); grid.appendChild(c);
      });
      body.appendChild(grid);
    });
    body.appendChild(mk('p', 'erl-foot', L('محاكٍ تعليمي مبسّط وليس SPICE: نماذج مثالية تقريباً، دون تأثير الحرارة أو الضجيج. القيم تقريبية.', 'Simplified teaching simulator, not SPICE: ideal-ish models, no temperature or noise. Values are approximate.')));
    const first = body.querySelector('.erl-card'); (first || overlay.querySelector('#erlClose')).focus();
  }

  /* ---------- one project ---------- */
  function openProject(id) {
    const p = byId(id); if (!p) { showCatalog(); return; }
    view = { name: 'project', id }; cur = null;
    const body = shell();
    const head = mk('div', 'erl-head');
    const meta = mk('div', 'erl-meta'); meta.append(mk('span', 'erl-lvl ' + p.level, pick(LEVEL[p.level])), mk('span', 'erl-tag ' + p.status, pick(STATUS[p.status])));
    const tags = mk('div', 'erl-tags'); (p.tags || []).forEach(t => tags.appendChild(mk('span', '', t)));
    const h3 = mk('h3', '', pick(p.title)); h3.id = 'erlProjTitle'; h3.tabIndex = -1;
    head.append(meta, h3, tags, mk('p', '', pick(p.info && p.info.about) || pick(p.desc)));
    body.appendChild(head);

    if (p.status === 'interactive') buildSimulator(body, p);
    else buildStatic(body, p);
    buildTheory(body, p);
    body.appendChild(mk('p', 'erl-foot', L('محاكٍ تعليمي مبسّط وليس SPICE. تُجرى المحاكاة في متصفحك دون أي طلب إلى الذكاء الاصطناعي.', 'Simplified teaching simulator, not SPICE. The simulation runs in your browser with no AI request.')));
    h3.focus();
  }

  function askBtn(p) {
    const b = mk('button', 'erl-btn', L('اطلب شرحاً من الذكاء الاصطناعي (اختياري)', 'Ask the AI to explain (optional)')); b.type = 'button'; b.id = 'erlAsk';
    b.addEventListener('click', () => askAI(p.id)); return b;
  }

  function buildStatic(body, p) {
    const wrap = mk('div', 'erl-box'); wrap.style.marginTop = '14px';
    const art = mk('div', 'erl-art big'); art.innerHTML = p.art; art.setAttribute('role', 'img'); art.setAttribute('aria-label', L('رسم توضيحي فقط', 'Illustration only'));
    wrap.appendChild(art);
    const miss = pick(p.info && p.info.missing);
    if (miss) { const n = mk('div', 'erl-note' + (p.status === 'unsupported' ? ' warn' : ''), miss); n.id = 'erlMissing'; wrap.appendChild(n); }
    const act = mk('div', 'erl-actions'); act.style.marginTop = '12px';
    if (p.info && p.info.see && byId(p.info.see)) { const go = mk('button', 'erl-btn primary', L('افتح: ', 'Open: ') + pick(byId(p.info.see).title)); go.type = 'button'; go.addEventListener('click', () => openProject(p.info.see)); act.appendChild(go); }
    act.appendChild(askBtn(p)); wrap.appendChild(act); body.appendChild(wrap);
  }

  function buildSimulator(body, p) {
    const ui = UI(), def = ui && ui.templates && ui.templates[p.sim && p.sim.template];
    if (!def || typeof ui.runTemplate !== 'function') {
      const n = mk('div', 'erl-note warn', L('تعذّر تحميل المحاكي. أعد تحميل الصفحة.', 'The simulator could not be loaded. Reload the page.')); n.id = 'erlMissing'; body.appendChild(n); return;
    }
    const params = ui.resolveParams(def, p.sim.params || {}, false).map(q => Object.assign({}, q));
    const defaults = params.map(q => q.val);
    const sv = saved[p.id]; if (sv) params.forEach(q => { if (isNum(sv[q.k])) q.val = Math.min(Math.max(sv[q.k], q.min), q.max); });
    cur = { p, def, params, defaults, dirty: false, invalid: {} };

    const cols = mk('div', 'erl-cols'); body.appendChild(cols);
    const left = mk('div'), right = mk('div'); cols.append(left, right);

    // schematic
    const schBox = mk('div', 'erl-box'); schBox.appendChild(mk('h4', '', L('مخطط الدارة', 'Circuit schematic')));
    const schHost = mk('div', 'sim-card erl-plain'); schHost.dir = 'ltr'; schHost.id = 'erlSchematic'; schBox.appendChild(schHost); left.appendChild(schBox);
    const drawSchematic = () => { try { schHost.innerHTML = ui.svgWrap(def.svg(ui.valuesOf(params)), def.h); } catch (e) { schHost.textContent = '—'; } };

    // parameters
    const parBox = mk('div', 'erl-box'); parBox.style.marginTop = '14px'; parBox.appendChild(mk('h4', '', L('قيم العناصر', 'Component values')));
    const rows = [];
    const status = mk('div', 'erl-status'); status.id = 'erlStatus'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    const act = mk('div', 'erl-actions');            // Run / Reset sit ABOVE the value rows so they are always reachable
    const run = mk('button', 'erl-btn primary', L('▶ شغّل المحاكاة', '▶ Run simulation')); run.type = 'button'; run.id = 'erlRun';
    const reset = mk('button', 'erl-btn', L('↺ إعادة القيم الافتراضية', '↺ Reset to defaults')); reset.type = 'button'; reset.id = 'erlReset';
    act.append(run, reset, askBtn(p)); parBox.append(act, status);
    const setStatus = (kind, text) => { status.className = 'erl-status' + (kind ? ' ' + kind : ''); status.textContent = text || ''; };
    const results = mk('div', 'erl-results'); results.id = 'erlResults';
    const markDirty = () => { cur.dirty = true; results.classList.add('stale'); setStatus('', L('تغيّرت القيم — اضغط «شغّل المحاكاة» لتحديث النتائج.', 'Values changed — press "Run simulation" to update the results.')); };
    const names = window.ER_PARAM_NAMES || {};

    params.forEach((q, i) => {
      const row = mk('div', 'erl-row'); row.setAttribute('data-k', q.k);
      const lab = mk('label', 'erl-lab'); lab.htmlFor = 'erl-n-' + q.k; lab.append(mk('b', '', pick(names[q.k]) || q.k), mk('code', '', q.k));
      const rng = mk('input'); rng.type = 'range'; rng.min = 0; rng.max = 1000; rng.step = 1; rng.value = valToPos(q, q.val); rng.setAttribute('aria-label', (pick(names[q.k]) || q.k) + ' (' + q.k + ')');
      const num = mk('input'); num.type = 'text'; num.inputMode = 'decimal'; num.id = 'erl-n-' + q.k; num.autocomplete = 'off'; num.spellcheck = false;
      num.setAttribute('aria-describedby', 'erl-e-' + q.k); num.title = L('المجال: ', 'Range: ') + fmtRange(q);
      const err = mk('div', 'erl-err'); err.id = 'erl-e-' + q.k; err.hidden = true;
      let shown = fmt(q); num.value = shown;
      const clearErr = () => { err.hidden = true; err.textContent = ''; num.removeAttribute('aria-invalid'); delete cur.invalid[q.k]; };
      const setErr = msg => { err.hidden = false; err.textContent = msg; num.setAttribute('aria-invalid', 'true'); cur.invalid[q.k] = true; };
      const sync = () => { rng.value = valToPos(q, q.val); shown = fmt(q); num.value = shown; };
      rng.addEventListener('input', () => { q.val = posToVal(q, +rng.value); shown = fmt(q); num.value = shown; clearErr(); remember(); drawSchematic(); markDirty(); });
      const commit = () => {
        if (num.value === shown) { clearErr(); return true; }
        const v = parseValue(num.value);
        if (!isNum(v)) { setErr(L('أدخل رقماً، مثل 4.7k أو 100n.', 'Enter a number, for example 4.7k or 100n.')); return false; }
        if (v < q.min * (1 - 1e-9) || v > q.max * (1 + 1e-9)) { setErr(L('القيمة خارج المجال المسموح: ', 'Value out of range: ') + fmtRange(q)); return false; }
        q.val = Math.min(Math.max(v, q.min), q.max); clearErr(); sync(); remember(); drawSchematic(); markDirty(); return true;
      };
      num.addEventListener('change', commit);
      num.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runNow(); } });
      row.append(lab, rng, num, err); parBox.appendChild(row); rows.push({ q, rng, num, sync, clearErr, commit });
    });
    const remember = () => { saved[p.id] = {}; params.forEach(q => { saved[p.id][q.k] = q.val; }); };

    left.appendChild(parBox);

    // results
    const resBox = mk('div', 'erl-box'); resBox.appendChild(mk('h4', '', L('النتائج', 'Results')));
    const chips = mk('div', 'sim-reads'), notes = mk('div', 'sim-notes'), plotsWrap = mk('div', 'sim-card erl-plain'); plotsWrap.dir = 'ltr';
    const plots = mk('div', 'sim-plots'); plotsWrap.appendChild(plots);
    chips.id = 'erlReads'; notes.id = 'erlNotes'; plots.id = 'erlPlots';
    const stepsBox = mk('div', 'erl-steps'); stepsBox.id = 'erlSteps'; stepsBox.hidden = true;
    const stepsOl = mk('ol'); stepsBox.append(mk('h4', '', L('الحساب خطوة بخطوة', 'Step-by-step calculation')), stepsOl);
    results.append(chips, notes, stepsBox, plotsWrap); resBox.appendChild(results); right.appendChild(resBox);

    function runNow() {
      let allOk = true; rows.forEach(r => { if (!r.commit()) allOk = false; });   // also validates a value typed but not yet committed
      if (!allOk) { setStatus('err', L('صحّح القيم المحدَّدة أولاً؛ لم تُشغَّل المحاكاة.', 'Fix the highlighted values first; the simulation was not run.')); const bad = rows.find(r => cur.invalid[r.q.k]); if (bad) bad.num.focus(); return false; }
      let r; try { r = ui.runTemplate(def, params); } catch (e) { r = { ok: false, readouts: [], plots: [], notes: [String(e && e.message || e)] }; }
      chips.textContent = ''; (r.readouts || []).forEach(x => { const c = mk('div', 'sim-chip'); c.append(mk('b', '', x.l), mk('span', '', x.v)); chips.appendChild(c); });
      plots.innerHTML = (r.plots || []).join('');                 // SVG text produced by the engine from numbers only
      notes.textContent = ''; const ns = (r.notes || []).slice(); if (!r.ok && !r.err && !r.invalid) ns.unshift(L('⚠️ لم يتقارب الحل لهذه القيم. جرّب قيماً أخرى.', '⚠️ The solver did not converge for these values. Try other values.'));
      ns.forEach(t => notes.appendChild(mk('div', '', String(t))));
      stepsOl.textContent = ''; (r.steps || []).forEach(t => stepsOl.appendChild(mk('li', '', String(t)))); stepsBox.hidden = !(r.steps && r.steps.length);
      if (r.svg) schHost.innerHTML = r.svg;
      cur.dirty = false; results.classList.remove('stale');
      setStatus(r.ok ? 'ok' : 'err', r.ok ? L('اكتملت المحاكاة.', 'Simulation complete.') : L('انتهت المحاكاة مع تحذير.', 'Simulation finished with a warning.'));
      return true;
    }
    run.addEventListener('click', runNow);
    reset.addEventListener('click', () => {
      params.forEach((q, i) => { q.val = defaults[i]; }); rows.forEach(r => { r.clearErr(); r.sync(); }); delete saved[p.id];
      drawSchematic(); runNow(); setStatus('ok', L('أُعيدت القيم الافتراضية وشُغّلت المحاكاة.', 'Default values restored and the simulation re-run.'));
    });
    // ---- exercises (data: info.exercises; the right answer is computed by the template's own calc(), never typed in by hand) ----
    function buildExercises() {
      const box = mk('div', 'erl-box'); box.id = 'erlExercises'; box.style.marginTop = '14px'; box.appendChild(mk('h4', '', L('تمارين', 'Exercises')));
      const baseVals = () => { const o = {}; params.forEach((q, i) => { o[q.k] = defaults[i]; }); return o; };
      const loadSet = (set) => {
        params.forEach(q => { if (isNum(set[q.k])) q.val = Math.min(Math.max(set[q.k], q.min), q.max); });
        rows.forEach(r => { r.clearErr(); r.sync(); }); remember(); drawSchematic(); runNow();
      };
      p.info.exercises.forEach((ex, n) => {
        const w = mk('div', 'erl-ex'); w.setAttribute('data-ex', ex.id);
        const qn = mk('p', '', (n + 1) + '. ' + pick(ex.q));
        const inp = mk('input'); inp.type = 'text'; inp.inputMode = 'decimal'; inp.autocomplete = 'off'; inp.placeholder = L('مثال: 6m أو 0.006', 'e.g. 6m or 0.006'); inp.setAttribute('aria-label', L('إجابتك', 'Your answer') + ' ' + (n + 1));
        const load = mk('button', 'erl-btn', L('حمّل هذه القيم', 'Load these values')); load.type = 'button';
        const chk = mk('button', 'erl-btn primary', L('تحقق', 'Check')); chk.type = 'button';
        const sol = mk('button', 'erl-btn', L('أظهر الحل', 'Show solution')); sol.type = 'button';
        const msg = mk('div', 'erl-ex-msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
        const say = (t, k) => { msg.textContent = t; msg.className = 'erl-ex-msg' + (k ? ' ' + k : ''); };
        const expected = () => def.calc(Object.assign(baseVals(), ex.set))[ex.ask];
        const nm = ex.ask === 'Ptot' ? 'P' : ex.ask;
        load.addEventListener('click', () => { loadSet(ex.set); say(L('حُمّلت القيم: غيّر الأرقام وراقب الخطوات.', 'Values loaded. Work it out, then check your answer.')); inp.focus(); });
        chk.addEventListener('click', () => {
          const v = parseValue(inp.value);
          if (!isNum(v)) { say(L('أدخل رقماً، مثل 6m أو 0.006.', 'Enter a number, for example 6m or 0.006.'), 'err'); return; }
          const want = expected();
          if (Math.abs(v - want) <= 0.02 * Math.abs(want)) say('✅ ' + L('صحيح! ', 'Correct! ') + nm + ' = ' + ui.eng(want, ex.unit), 'ok');
          else say(L('ليست الإجابة الصحيحة بعد. تلميح: ', 'Not quite yet. Hint: ') + pick(ex.hint), 'err');
        });
        sol.addEventListener('click', () => { loadSet(ex.set); say(L('الجواب: ', 'Answer: ') + nm + ' = ' + ui.eng(expected(), ex.unit) + ' — ' + L('الخطوات في «النتائج».', 'see the step-by-step calculation in Results.'), 'ok'); });
        const row = mk('div', 'erl-ex-row'); row.append(load, inp, chk, sol);
        w.append(qn, row, msg); box.appendChild(w);
      });
      right.appendChild(box);
    }
    if (p.info && p.info.exercises && typeof def.calc === 'function') buildExercises();

    drawSchematic(); runNow(); setStatus('', L('نتائج القيم الحالية. غيّر القيم ثم اضغط «شغّل المحاكاة».', 'Results for the current values. Change values, then press "Run simulation".'));
  }

  function buildTheory(body, p) {
    const info = p.info || {}; if (!(info.how || info.eq || info.tips || info.model)) return;
    const wrap = mk('div', 'erl-theory'); body.appendChild(wrap);
    const a = mk('div', 'erl-box'), b = mk('div', 'erl-box'); wrap.append(a, b);
    if (info.how) { a.appendChild(mk('h4', '', L('كيف تعمل؟', 'How it works'))); (info.how[lang()] || info.how.en).forEach(t => a.appendChild(mk('p', '', t))); }
    if (info.tips) { a.appendChild(mk('h4', '', L('جرّب هذا', 'Try this'))); const ul = mk('ul'); (info.tips[lang()] || info.tips.en).forEach(t => ul.appendChild(mk('li', '', t))); a.appendChild(ul); }
    if (info.eq) { b.appendChild(mk('h4', '', L('المعادلات', 'Equations'))); info.eq.forEach(e => { const d = mk('div', 'erl-eq'); d.append(mk('code', '', e.f), mk('span', '', pick(e.d))); b.appendChild(d); }); }
    if (info.model) b.appendChild(mk('div', 'erl-note', L('حدود النموذج: ', 'Model limits: ') + pick(info.model)));
    if (!a.children.length) a.remove(); if (!b.children.length) b.remove();
  }

  /* ---------- optional AI help: fills the composer; never required, never automatic ---------- */
  function askAI(id) {
    const p = byId(id); if (!p) return;
    close();
    const i = doc.getElementById('msgInput'); if (!i) return;
    i.value = pick(p.prompt); i.dispatchEvent(new Event('input', { bubbles: true })); i.focus();
  }

  // Re-draw in the new language (a language change in another tab arrives as a 'storage' event; ERLib.refresh() can be called too).
  function refresh() { if (!overlay) return; if (view.name === 'project' && byId(view.id)) openProject(view.id); else showCatalog(); }
  const tg = doc.getElementById('langToggle'); if (tg) tg.addEventListener('click', () => setTimeout(refresh, 80));
  window.addEventListener('storage', e => { if (e.key === 'lang') setTimeout(refresh, 0); });

  window.ERLib = { open, close, isOpen: () => !!overlay, refresh, parseValue, askAI };
})();
