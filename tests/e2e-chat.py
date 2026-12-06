"""ElectroRed AI — browser regression test (Playwright, Python).
Runs the REAL chat.html in Chromium. Firebase (assets/firebase.js, analytics.js) and /api/chat are STUBBED, because
credentials/network are not available here — so Google sign-in, Firestore and the real AI answers are NOT covered.
Library CDNs are served from local copies when present (NODE_LIBS dir); missing ones are replaced by empty stubs.
Usage:  python tests/e2e-chat.py   (site served on http://localhost:8123 by this script)"""
import os, sys, json, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIBS = os.environ.get('NODE_LIBS', '/opt/npm-tools/node_modules')
PORT = 8138
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT)); srv.allow_reuse_address = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
def read(p):
    return open(p, 'rb').read() if os.path.exists(p) else b'/* missing local copy */'
CDN = {
  'marked.min.js': (f'{LIBS}/@zenuml/core/node_modules/marked/marked.min.js', 'application/javascript'),
  'katex.min.js': (f'{LIBS}/katex/dist/katex.min.js', 'application/javascript'),
  'auto-render.min.js': (f'{LIBS}/katex/dist/contrib/auto-render.min.js', 'application/javascript'),
  'katex.min.css': (f'{LIBS}/katex/dist/katex.min.css', 'text/css'),
  'jszip.min.js': (f'{LIBS}/jszip/dist/jszip.min.js', 'application/javascript'),
}
def fb_stub(user):
    u = json.dumps(user)
    return f"""const U={u}; const noop=()=>{{}}; let n=0;
export const auth={{currentUser:U}}, db={{}};
export const trackEvent=noop, getIdToken=async()=>'t', getAccountInfo=()=>({{}});
export function watchAuth(cb){{ setTimeout(()=>cb(U),0); return noop; }}
export async function createChat(){{ return 'c'+(++n); }}
export function watchUserChats(u,cb){{ setTimeout(()=>cb([]),0); return noop; }}
export function watchMessages(id,cb){{ return noop; }}
export async function addMessage(){{ return 'm'+(++n); }}
export const togglePinChat=noop, renameChat=noop, deleteChat=noop, setMessageFeedback=async()=>{{}}, deleteMessages=async()=>{{}}, deleteAllChats=async()=>{{}};
export const signInWithGoogle=noop, signOutUser=noop;"""
ANSWER = ("## RC low-pass filter\n\nThe cutoff is $f_c = \\frac{1}{2\\pi RC}$.\n\n$$V_{out}=V_{in}\\,\\frac{1}{1+j\\omega RC}$$\n\n"
 "```python\nimport math\nR=1000; C=1e-7\nprint(1/(2*math.pi*R*C))\n```\n\n| R | C | fc |\n|---|---|---|\n| 1k | 100n | 1.59 kHz |\n\n"
 "~~~electrored-sim\n{\"template\":\"rc_lowpass\",\"params\":{\"R\":{\"value\":1000},\"C\":{\"value\":1e-7}}}\n~~~\n\nDone.\u2060\u2063\u2060")
results = []
def check(name, ok, detail=''):
    results.append((name, bool(ok), detail)); print(('PASS' if ok else 'FAIL'), '-', name, ('| ' + str(detail)) if detail else '')
def run():
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(user, vp=(1280, 800), api='ok', lang='en'):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}); ctx.add_init_script(f"localStorage.setItem('lang','{lang}');localStorage.setItem('theme','dark')")
            pg = ctx.new_page(); pg.errs = []; pg.reqs = []
            pg.on('pageerror', lambda e: pg.errs.append(str(e)))
            pg.on('console', lambda m: pg.errs.append('console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)
            def route(r):
                u = r.request.url
                if u.endswith('/assets/firebase.js'): return r.fulfill(body=fb_stub(user), content_type='application/javascript')
                if u.endswith('/assets/analytics.js'): return r.fulfill(body='export {};', content_type='application/javascript')
                if u.endswith('/api/chat'):
                    pg.reqs.append(r.request.post_data or '')
                    if api == 'err500': return r.fulfill(status=500, body='{"error":"server_error"}', content_type='application/json')
                    if api == 'err429': return r.fulfill(status=429, headers={'retry-after': '20'}, body='{"error":"rate_limited"}', content_type='application/json')
                    return r.fulfill(status=200, body=ANSWER, content_type='text/plain', headers={'x-er-end': '1'})
                for k, (path, ct) in CDN.items():
                    if u.endswith(k): return r.fulfill(body=read(path), content_type=ct)
                if 'cdn' in u or 'gstatic' in u or 'googleapis' in u: return r.fulfill(body='', content_type='application/javascript' if u.endswith('.js') else 'text/css')
                r.continue_()
            ctx.route('**/*', route); return pg
        # ---------- guest ----------
        g = page(None); g.goto(f'http://localhost:{PORT}/chat.html'); g.wait_for_selector('#msgInput', state='visible', timeout=8000)
        check('Guest: chat page loads, no JS errors', not g.errs, g.errs[:2])
        check('Welcome screen + example chips render', g.locator('.ex-chip').count() > 0, g.locator('.ex-chip').count())
        check('Projects: 10 items in sidebar', g.locator('.er-proj-item').count() == 10)
        g.locator('.er-proj-item').first.click(); g.wait_for_selector('#erlProjTitle', timeout=3000); check('Projects: click opens the Projects Library (details: tests/e2e-projects.py)', "Ohm" in g.locator('#erlProjTitle').inner_text() and g.input_value('#msgInput') == '')
        g.keyboard.press('Escape'); g.wait_for_timeout(100)
        g.fill('#msgInput', ''); g.type('#msgInput', '/si'); g.wait_for_timeout(150)
        check('/simuler menu opens when typing "/si"', g.locator('#erCmd').count() == 1)
        g.press('#msgInput', 'Tab'); check('Tab completes to "/simuler "', g.input_value('#msgInput') == '/simuler ', repr(g.input_value('#msgInput')))
        g.type('#msgInput', 'RC low-pass filter'); g.press('#msgInput', 'Enter'); g.wait_for_selector('.bubble.bot .sim-card', timeout=10000); g.wait_for_timeout(500)
        body = json.loads(g.reqs[-1]) if g.reqs else {}
        check('/simuler is rewritten before sending (no new protocol)', 'Simuler / simulate: RC low-pass filter' in json.dumps(body), (json.dumps(body)[:120]))
        check('Reply: markdown heading + table rendered', g.locator('.bubble.bot h2').count() == 1 and g.locator('.bubble.bot table').count() == 1)
        check('Reply: KaTeX equations rendered', g.locator('.bubble.bot .katex').count() >= 2, g.locator('.bubble.bot .katex').count())
        check('Reply: code block has language label + copy + download', g.locator('.code-tools span').first.inner_text().lower() == 'python' and g.locator('.code-tools button').count() == 2)
        check('Existing simulation renders (schematic + sliders)', g.locator('.sim-card svg').count() > 0 and g.locator('.sim-card input[type=range]').count() > 0, g.locator('.sim-card input[type=range]').count())
        sl = g.locator('.sim-card input[type=range]').first; before = g.locator('.sim-card').inner_text()
        sl.evaluate("e=>{e.value=e.max;e.dispatchEvent(new Event('input',{bubbles:true}))}"); g.wait_for_timeout(300)
        check('Simulation slider updates the readings', g.locator('.sim-card').inner_text() != before)
        g.context.grant_permissions(['clipboard-read', 'clipboard-write'])
        g.locator('.code-tools button').first.click(); g.wait_for_timeout(200); check('Code copy button gives feedback (check icon)', g.locator('.code-tools button.copied, .code-tools button svg path[d="M20 6 9 17l-5-5"]').count() > 0)
        check('Message action buttons use SVG icons (no emoji)', g.locator('.msg-actions .action-btn svg').count() >= 4 and not any(ord(c) > 0x2000 for c in ''.join(g.locator('.msg-actions .action-btn').all_inner_texts())))
        check('Guest: attach button disabled', g.locator('#fileBtn').is_disabled())
        g.click('#erShareBtn'); check('Share dialog opens, Create link disabled', g.locator('.er-modal h2').count() == 1 and g.locator('.er-modal .btn-primary').is_disabled())
        check('Share: two permission options, view-only default', g.locator('.er-modal input[name=erPerm]').count() == 2 and g.locator('.er-modal input[value=view]').is_checked())
        g.keyboard.press('Escape'); check('Share: Esc closes and returns focus to Share button', g.locator('.er-modal').count() == 0 and g.evaluate("document.activeElement.id") == 'erShareBtn')
        g.screenshot(path='/tmp/shot-chat-desktop.png')
        unnamed = g.evaluate("[...document.querySelectorAll('button,a[href],input,textarea')].filter(e=>e.offsetParent&&!(e.getAttribute('aria-label')||e.title||e.innerText.trim()||e.placeholder||(e.labels&&e.labels.length)||e.getAttribute('data-i-aria'))).map(e=>e.outerHTML.slice(0,70))")
        check('Accessibility: visible controls all have an accessible name', not unnamed, unnamed[:3])
        # ---------- signed in: upload path ----------
        s = page({'uid': 'u1', 'displayName': 'Test User', 'email': 't@x.com'}); s.goto(f'http://localhost:{PORT}/chat.html'); s.wait_for_selector('#msgInput', state='visible', timeout=8000); s.wait_for_timeout(500)
        check('Signed-in (stub): attach button enabled', not s.locator('#fileBtn').is_disabled())
        s.set_input_files('#fileInput', files=[{'name': 'big.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-' + b'0' * 2700000}]); s.wait_for_timeout(500)
        check('2.5 MB limit: oversized file rejected in the real upload path', s.locator('#erUploadError').count() == 1 and s.locator('#imagePreview.hidden').count() == 1, s.locator('#erUploadError').inner_text().replace('\n', ' | ') if s.locator('#erUploadError').count() else 'no banner')
        s.set_input_files('#fileInput', files=[{'name': 'big.png', 'mimeType': 'image/png', 'buffer': b'\x89PNG' + b'0' * 2700000}]); s.wait_for_timeout(400)
        check('2.5 MB limit also applies to images', s.locator('#erUploadError').count() == 1)
        s.set_input_files('#fileInput', files=[{'name': 'notes.txt', 'mimeType': 'text/plain', 'buffer': b'R1 in out 1k\n' * 50}]); s.wait_for_timeout(500)
        check('Valid small text file: preview shown with its name', s.locator('#imagePreview:not(.hidden)').count() == 1 and 'notes.txt' in s.locator('#previewName').inner_text())
        s.fill('#msgInput', 'explain this'); s.press('#msgInput', 'Enter'); s.wait_for_selector('.bubble.user', timeout=8000); s.wait_for_timeout(700)
        att = json.loads(s.reqs[-1]).get('attachment') if s.reqs else None
        check('Valid file is sent with the message (existing attachment path)', bool(att) and att.get('kind') == 'text' and att.get('name') == 'notes.txt', att and att.get('kind'))
        check('Sent attachment shows as a chip with an SVG icon', s.locator('.bubble.user .file-chip svg').count() == 1)
        s.set_input_files('#fileInput', files=[{'name': 'ok.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4\n' + b'0' * 1500000}]); s.wait_for_timeout(600)
        check('Valid PDF under 2.5 MB is accepted', s.locator('#imagePreview:not(.hidden)').count() == 1 and 'ok.pdf' in s.locator('#previewName').inner_text())
        check('Signed-in: no JS errors', not s.errs, s.errs[:2])
        # ---------- error states ----------
        for mode, label in [('err500', 'HTTP 500'), ('err429', 'HTTP 429')]:
            e = page(None, api=mode); e.goto(f'http://localhost:{PORT}/chat.html'); e.wait_for_selector('#msgInput', state='visible', timeout=8000)
            e.fill('#msgInput', 'hello'); e.press('#msgInput', 'Enter'); e.wait_for_timeout(1500)
            txt = e.locator('.bubble.bot.error').inner_text() if e.locator('.bubble.bot.error').count() else ''
            check(f'Error state ({label}): clear message in an error bubble', bool(txt), txt[:90])
            if mode == 'err500': e.screenshot(path='/tmp/shot-chat-error.png')
        # ---------- responsive / RTL ----------
        for name, vp, lang in [('mobile-en', (390, 800), 'en'), ('tablet-en', (820, 1000), 'en'), ('mobile-ar', (390, 800), 'ar'), ('desktop-ar', (1280, 800), 'ar')]:
            m = page(None, vp=vp, lang=lang); m.goto(f'http://localhost:{PORT}/chat.html'); m.wait_for_selector('#msgInput', state='visible', timeout=8000)
            m.fill('#msgInput', 'hi'); m.press('#msgInput', 'Enter'); m.wait_for_selector('.bubble.bot .sim-card', timeout=10000); m.wait_for_timeout(500)
            ov = m.evaluate("[document.documentElement.scrollWidth>innerWidth, document.getElementById('chatScroll').scrollWidth>document.getElementById('chatScroll').clientWidth]")
            check(f'Layout {name}: no horizontal overflow', not any(ov), ov)
            check(f'Layout {name}: dir={"rtl" if lang=="ar" else "ltr"}', m.evaluate('document.documentElement.dir') == ('rtl' if lang == 'ar' else 'ltr'))
            m.screenshot(path=f'/tmp/shot-chat-{name}.png'); check(f'Layout {name}: no JS errors', not m.errs, m.errs[:2])
        b.close()
    ok = sum(1 for r in results if r[1]); print(f'\n{ok}/{len(results)} checks passed'); srv.shutdown(); sys.exit(0 if ok == len(results) else 1)
run()
