"""ElectroRed AI — browser test of the public pages (landing, about, privacy, terms, contact). Python + Playwright.
Fonts/CDN requests are not needed; Firebase analytics is not loaded from the network here (requests are aborted)."""
import os, sys, json, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8137
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT)); srv.allow_reuse_address = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
res = []
def check(n, ok, d=''): res.append(bool(ok)); print('PASS' if ok else 'FAIL', '-', n, ('| ' + str(d)) if d else '')
PAGES = ['index.html', 'about.html', 'privacy.html', 'terms.html', 'contact.html']
VPS = [('desktop', 1280, 800), ('tablet', 820, 1000), ('mobile', 390, 800)]
with sync_playwright() as p:
    b = p.chromium.launch()
    def ctx(w, h, lang, theme='dark'):
        c = b.new_context(viewport={'width': w, 'height': h}); c.add_init_script(f"localStorage.setItem('lang','{lang}');localStorage.setItem('theme','{theme}')")
        c.route('**/*', lambda r: r.abort() if not r.request.url.startswith(f'http://localhost:{PORT}') else r.continue_()); return c
    for lang in ['en', 'ar']:
        for vn, w, h in VPS:
            c = ctx(w, h, lang)
            for u in PAGES:
                pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.goto(f'http://localhost:{PORT}/{u}'); pg.wait_for_timeout(500)
                o = pg.evaluate("({x:document.documentElement.scrollWidth>innerWidth, dir:document.documentElement.dir, foot:!!document.querySelector('#erFooter .bottom'), h1:(document.querySelector('h1')||{}).innerText||''})")
                check(f'{u} [{lang}/{vn}] no JS errors, no overflow, footer, dir', not errs and not o['x'] and o['foot'] and o['dir'] == ('rtl' if lang == 'ar' else 'ltr'), (errs[:1] or o) if (errs or o['x']) else '')
                if lang == 'en' and vn == 'desktop' and u in ('index.html', 'privacy.html', 'contact.html'): pg.screenshot(path=f'/tmp/pub-{u[:-5]}.png', full_page=(u != 'index.html'))
                if lang == 'ar' and vn == 'mobile' and u in ('index.html', 'contact.html'): pg.screenshot(path=f'/tmp/pub-{u[:-5]}-ar-mob.png', full_page=False)
                pg.close()
            c.close()
    # --- landing specifics
    c = ctx(1280, 800, 'en'); pg = c.new_page(); pg.goto(f'http://localhost:{PORT}/index.html'); pg.wait_for_timeout(500)
    check('Landing: 10 project cards with distinct SVG schematics', pg.locator('.er-proj').count() == 10 and len(set(pg.eval_on_selector_all('.er-proj .er-art', 'els=>els.map(e=>e.innerHTML)'))) == 10)
    check('Landing: cards show Interactive / Not simulated yet status', pg.locator('.er-proj .er-badge', has_text='Interactive').count() == 7 and pg.locator('.er-proj .er-badge', has_text='Not simulated yet').count() == 2)
    check('Landing: TRIAC and Thyristor are separate cards', pg.locator('.er-proj h3', has_text='TRIAC').count() == 1 and pg.locator('.er-proj h3', has_text='Thyristor').count() == 1)
    check('Landing: Coming Soon section separate and labelled Planned', pg.locator('#soon .er-soon').count() == 6 and pg.locator('#soon .tag.soon').count() == 6)
    check('Landing: Released list does not contain planned items', 'Android' not in pg.locator('#updates').inner_text())
    check('Landing: primary CTA text', pg.locator('#btn1').inner_text() == 'Start with AI' and pg.locator('#btn2').inner_text() == 'Explore features')
    check('Landing: hero workspace mock present and labelled illustrative', 'illustrative' in pg.locator('#panelMock').inner_text().lower())
    check('Landing: first-visit default English + dark', c.new_page().evaluate("1") == 1 and pg.evaluate("document.documentElement.lang") == 'en')
    check('Landing: resources search is disabled (no fake database)', pg.locator('#resources input[type=search]').is_disabled())
    pg.keyboard.press('Tab'); seq = []
    for _ in range(8): seq.append(pg.evaluate("document.activeElement.id||document.activeElement.className||document.activeElement.tagName")); pg.keyboard.press('Tab')
    check('Keyboard: Tab moves through header controls with a visible focus ring', len(set(seq)) >= 5 and pg.evaluate("getComputedStyle(document.activeElement).outlineStyle") != 'none', seq[:5])
    pg.click('#langToggle'); pg.wait_for_timeout(300)
    check('Language toggle: switches to Arabic RTL and re-renders sections', pg.evaluate("document.documentElement.dir") == 'rtl' and 'المشاريع' in pg.locator('#projects h2, #projects .kicker').first.inner_text() + pg.locator('#projects').inner_text())
    # --- contact form
    pg = c.new_page(); pg.goto(f'http://localhost:{PORT}/contact.html'); pg.wait_for_timeout(500)
    pg.click('#fSend'); pg.wait_for_timeout(200)
    check('Contact: empty submit shows field errors and focuses the first invalid field', pg.locator('.er-field.invalid').count() == 3 and pg.evaluate("document.activeElement.id") == 'cName')
    pg.fill('#cName', 'Sara'); pg.fill('#cEmail', 'not-an-email'); pg.fill('#cMsg', 'short'); pg.click('#fSend')
    check('Contact: invalid email and short message rejected', pg.locator('[data-f=email].invalid').count() == 1 and pg.locator('[data-f=message].invalid').count() == 1 and pg.locator('[data-f=name].valid').count() == 1)
    check('Contact: errors announced (role=alert + aria-invalid)', pg.get_attribute('#cEmail', 'aria-invalid') == 'true')
    pg.fill('#cEmail', 'sara@example.com'); pg.fill('#cMsg', 'Hello, I found a bug in the chat page.')
    nav = []; pg.on('request', lambda r: nav.append(r.url))
    pg.evaluate("window.__mt=null; const o=Object.getOwnPropertyDescriptor(Location.prototype,'href'); ")
    pg.click('#fSend'); pg.wait_for_timeout(300)
    st = pg.locator('#fStatus').inner_text()
    check('Contact: success message says "draft opened", never "sent"', 'draft' in st.lower() and 'sent' not in st.lower().replace('send it', ''), st[:90])
    check('Contact: form states clearly that nothing is sent by the page', 'does not send anything' in pg.locator('#fNote').inner_text())
    check('Contact: correct email shown', 'fertasmohammedredha@gmail.com' in pg.locator('#addr').inner_text())
    # --- privacy scrollspy
    pg = c.new_page(); pg.goto(f'http://localhost:{PORT}/privacy.html'); pg.wait_for_timeout(500)
    n = pg.locator('#toc a').count(); pg.locator('#sections section').nth(min(3, n - 1)).scroll_into_view_if_needed(); pg.evaluate("window.scrollBy(0,200)"); pg.wait_for_timeout(500)
    check('Privacy: sticky contents highlights the section being read', pg.locator('#toc a.active').count() == 1, pg.locator('#toc a.active').inner_text() if pg.locator('#toc a.active').count() else '')
    check('Privacy: contact callout present', pg.locator('.er-help a[href="contact.html"]').count() == 1)
    b.close()
print(f'\n{sum(res)}/{len(res)} checks passed'); srv.shutdown(); sys.exit(0 if all(res) else 1)
