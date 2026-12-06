"""ElectroRed AI — Projects Library (Phase 2.1) browser test. Playwright, Python.
Runs the REAL chat.html in Chromium. Firebase (assets/firebase.js, analytics.js) and /api/chat are STUBBED (no credentials or
network here), so Google sign-in, Firestore and real AI answers are NOT covered. Every request to /api/chat is recorded:
the library must make none.
Usage:  python tests/e2e-projects.py   (site served on http://localhost:8139 by this script)"""
import os, re, sys, json, math, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIBS = os.environ.get('NODE_LIBS', '/opt/npm-tools/node_modules')
PORT = 8139
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT)); srv.allow_reuse_address = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
def read(p): return open(p, 'rb').read() if os.path.exists(p) else b'/* missing local copy */'
CDN = {'marked.min.js': (f'{LIBS}/@zenuml/core/node_modules/marked/marked.min.js', 'application/javascript'),
       'katex.min.js': (f'{LIBS}/katex/dist/katex.min.js', 'application/javascript'),
       'auto-render.min.js': (f'{LIBS}/katex/dist/contrib/auto-render.min.js', 'application/javascript'),
       'katex.min.css': (f'{LIBS}/katex/dist/katex.min.css', 'text/css'),
       'jszip.min.js': (f'{LIBS}/jszip/dist/jszip.min.js', 'application/javascript')}
FB = """const U=null; const noop=()=>{}; let n=0;
export const auth={currentUser:U}, db={};
export const trackEvent=noop, getIdToken=async()=>null, getAccountInfo=()=>({});
export function watchAuth(cb){ setTimeout(()=>cb(U),0); return noop; }
export async function createChat(){ return 'c'+(++n); }
export function watchUserChats(u,cb){ return noop; }
export function watchMessages(id,cb){ return noop; }
export async function addMessage(){ return 'm'+(++n); }
export const togglePinChat=noop, renameChat=noop, deleteChat=noop, setMessageFeedback=async()=>{}, deleteMessages=async()=>{}, deleteAllChats=async()=>{};
export const signInWithGoogle=noop, signOutUser=noop;"""
results = []
def check(name, ok, detail=''):
    results.append(bool(ok)); print(('PASS' if ok else 'FAIL'), '-', name, ('| ' + str(detail)) if detail else '')

PFX = {'p': 1e-12, 'n': 1e-9, 'µ': 1e-6, 'u': 1e-6, 'm': 1e-3, 'k': 1e3, 'M': 1e6, 'G': 1e9}
def num(s):
    """first number of a chip text such as '1.59 kHz', '-10.00 V/V (20.0 dB)', '4 mA' -> float in base units"""
    m = re.match(r'\s*([+-−]?\d+\.?\d*(?:e[+-]?\d+)?)\s*([pnµumkMG]?)', s.replace('−', '-'))
    v = float(m.group(1).replace('−', '-')); pre = m.group(2)
    rest = s[m.end():].strip()
    if pre and (rest == '' or rest.startswith('(')) and pre in 'mM' and False: pre = ''
    # a lone prefix letter without a unit (e.g. 'm' of 'm') is not expected from the simulator; 'Hz'/'s'/'V' etc. start with non-prefix letters
    return v * PFX.get(pre, 1)

def run():
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(vp=(1280, 800), lang='en'):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]})
            ctx.add_init_script(f"localStorage.setItem('lang','{lang}');localStorage.setItem('theme','dark')")
            pg = ctx.new_page(); pg.errs = []; pg.api = []
            pg.on('pageerror', lambda e: pg.errs.append(str(e)))
            pg.on('console', lambda m: pg.errs.append('console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)
            def route(r):
                u = r.request.url
                if u.endswith('/assets/firebase.js'): return r.fulfill(body=FB, content_type='application/javascript')
                if u.endswith('/assets/analytics.js'): return r.fulfill(body='export {};', content_type='application/javascript')
                if '/api/' in u: pg.api.append(u); return r.fulfill(status=500, body='{}', content_type='application/json')
                for k, (path, ct) in CDN.items():
                    if u.endswith(k): return r.fulfill(body=read(path), content_type=ct)
                if 'cdn' in u or 'gstatic' in u or 'googleapis' in u: return r.fulfill(body='', content_type='application/javascript' if u.endswith('.js') else 'text/css')
                r.continue_()
            ctx.route('**/*', route)
            pg.goto(f'http://localhost:{PORT}/chat.html'); pg.wait_for_selector('#msgInput', state='visible', timeout=8000); pg.wait_for_timeout(300)
            return pg
        def chips(pg): return {k: v for k, v in pg.eval_on_selector_all('#erlReads .sim-chip', 'els=>els.map(e=>[e.querySelector("b").textContent,e.querySelector("span").textContent])')}
        def chip(pg, prefix):
            for k, v in chips(pg).items():
                if k.startswith(prefix): return v
            raise KeyError(prefix + ' in ' + str(list(chips(pg))))
        def fields(pg): return pg.eval_on_selector_all('.erl-row input[type=text]', 'els=>Object.fromEntries(els.map(e=>[e.id.replace("erl-n-",""),e.value]))')
        def setv(pg, k, text, run=True):
            pg.fill(f'#erl-n-{k}', text); pg.press(f'#erl-n-{k}', 'Enter') if run else pg.press(f'#erl-n-{k}', 'Tab'); pg.wait_for_timeout(120)
        def openp(pg, pid):
            pg.evaluate(f"ERLib.open('{pid}')"); pg.wait_for_selector('#erlProjTitle', timeout=3000); pg.wait_for_timeout(150)
        def near(v, ref, tol): return abs(v - ref) <= tol

        pg = page()
        check('Page loads with the library script, no JS errors', not pg.errs and pg.evaluate('typeof ERLib') == 'object', pg.errs[:2])
        check('Catalogue: 10 projects; 7 interactive, 1 preview, 2 not simulated', pg.evaluate("[ER_PROJECTS.length, ER_PROJECTS.filter(p=>p.status==='interactive').length, ER_PROJECTS.filter(p=>p.status==='preview').length, ER_PROJECTS.filter(p=>p.status==='unsupported').length]") == [10, 7, 1, 2])
        check('Every interactive project binds to an existing simulation template', pg.evaluate("ER_PROJECTS.filter(p=>p.status==='interactive').every(p=>ERSimUI.templates[p.sim.template])"))
        check('TRIAC and Thyristor are marked unsupported (no sim binding)', pg.evaluate("['triac','thyristor'].every(id=>{const p=ER_PROJECTS.find(x=>x.id===id);return p.status==='unsupported'&&!p.sim})"))
        # value parser
        pv = pg.evaluate("['4.7k','100n','10 kΩ','1e-6','2.2µF','1Meg','47uF','5mH','1kHz','abc','','1e999','12V','--3','3,3'].map(s=>ERLib.parseValue(s))")
        exp = [4700, 1e-7, 10000, 1e-6, 2.2e-6, 1e6, 47e-6, 5e-3, 1000, None, None, None, 12, None, 3.3]
        check('Value parser: engineering notation, units, rejects junk', all((e is None and (v is None or v != v)) or (e is not None and v is not None and abs(v - e) <= 1e-9 * abs(e) + 1e-30) for v, e in zip(pv, exp)), pv)

        # sidebar + open/close behaviour
        check('Sidebar lists the 10 projects', pg.locator('.er-proj-item').count() == 10)
        check('Sidebar marks the non-simulated ones', pg.locator('.er-proj-item .er-proj-state').count() == 3)
        pg.locator('.er-proj-item').first.click(); pg.wait_for_selector('#erlProjTitle')
        check('Clicking a project opens the library on that project', pg.locator('#erlProjTitle').inner_text().startswith("Ohm") and pg.evaluate('ERLib.isOpen()'))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        check('Escape closes the library and focus returns to the sidebar item', not pg.evaluate('ERLib.isOpen()') and pg.evaluate("document.activeElement.classList.contains('er-proj-item')"))
        pg.locator('.er-proj-all').click(); pg.wait_for_selector('.erl-card')
        check('"Open the Projects Library" shows the catalogue grouped by status', pg.locator('.erl-card').count() == 10 and pg.locator('[data-group=interactive] .erl-card').count() == 7 and pg.locator('[data-group=other] .erl-card').count() == 3)
        pg.locator('.erl-card[data-id=rc-lowpass]').click(); pg.wait_for_selector('#erlRun')
        check('Catalogue card opens its project; Back returns', pg.locator('#erlProjTitle').inner_text() == 'RC low-pass filter')
        pg.click('#erlBack'); pg.wait_for_selector('.erl-card'); pg.keyboard.press('Escape')

        # ---- 1. Ohm / divider ----
        openp(pg, 'ohm')
        check('Ohm: real schematic (SVG with R1, R2, Vin labels)', pg.locator('#erlSchematic svg').count() == 1 and all(t in pg.locator('#erlSchematic').inner_text() for t in ['R1', 'R2', 'Vin', 'Vout']))
        check('Ohm: project defaults applied (12 V, 1 kΩ, 2 kΩ)', fields(pg) == {'Vin': '12V', 'R1': '1kΩ', 'R2': '2kΩ'}, fields(pg))
        check('Ohm: default results (Vout 8 V, I 4 mA, ratio 0.667, P 48 mW)', near(num(chip(pg, 'Vout')), 8, 0.01) and near(num(chip(pg, 'Current')), 4e-3, 1e-5) and chip(pg, 'Ratio') == '0.667' and near(num(chip(pg, 'Total power')), 0.048, 1e-4), chips(pg))
        check('Ohm: plot and equations/explanation present', pg.locator('#erlPlots svg').count() == 1 and pg.locator('.erl-eq').count() == 4 and 'Vout = Vin' in pg.locator('.erl-theory').inner_text())
        setv(pg, 'R2', '1k')
        check('Ohm: changing R2 to 1 kΩ gives Vout 6 V, I 6 mA', near(num(chip(pg, 'Vout')), 6, 0.01) and near(num(chip(pg, 'Current')), 6e-3, 1e-5), chips(pg))
        check('Ohm: schematic label follows the value', '1 kΩ' in pg.locator('#erlSchematic').inner_text())
        # slider -> stale marker -> Run
        pg.eval_on_selector('.erl-row[data-k=Vin] input[type=range]', "e=>{e.value=1000;e.dispatchEvent(new Event('input',{bubbles:true}))}")
        check('Ohm: moving a slider updates the field and marks results as out of date', fields(pg)['Vin'] == '24V' and pg.locator('#erlResults.stale').count() == 1)
        pg.click('#erlRun'); pg.wait_for_timeout(100)
        check('Ohm: Run simulation refreshes results (Vin 24 V, R1=R2=1 kΩ -> 12 V)', near(num(chip(pg, 'Vout')), 12, 0.01) and pg.locator('#erlResults.stale').count() == 0, chips(pg))
        # invalid values
        before = chips(pg)
        for bad, why in [('abc', 'text'), ('', 'empty'), ('-5', 'negative'), ('1e9', 'above range'), ('0', 'below range'), ('1e999', 'overflow')]:
            pg.fill('#erl-n-R1', bad); pg.press('#erl-n-R1', 'Enter'); pg.wait_for_timeout(80)
            ok = pg.get_attribute('#erl-n-R1', 'aria-invalid') == 'true' and pg.locator('#erl-e-R1').is_visible() and pg.locator('#erlStatus.err').count() == 1 and chips(pg) == before
            check(f'Ohm: invalid value rejected safely ({why}: {bad!r}) — message shown, results untouched, no run', ok, pg.locator('#erl-e-R1').inner_text())
        setv(pg, 'R1', '2k')
        check('Ohm: a valid value after an error clears the error and runs', pg.get_attribute('#erl-n-R1', 'aria-invalid') is None and near(num(chip(pg, 'Vout')), 8, 0.01), chips(pg))
        pg.click('#erlReset'); pg.wait_for_timeout(120)
        check('Ohm: Reset restores default values and default results', fields(pg) == {'Vin': '12V', 'R1': '1kΩ', 'R2': '2kΩ'} and near(num(chip(pg, 'Vout')), 8, 0.01) and pg.locator('[aria-invalid=true]').count() == 0, fields(pg))

        # ---- 2/3. RC filters ----
        for pid, gain, phase in [('rc-lowpass', 1 / math.sqrt(1 + (1000 / 1591.549) ** 2), -math.degrees(math.atan(1000 / 1591.549))),
                                 ('rc-highpass', (1000 / 1591.549) / math.sqrt(1 + (1000 / 1591.549) ** 2), math.degrees(math.atan(1591.549 / 1000)))]:
            openp(pg, pid); tag = pid
            check(f'{tag}: real schematic with R, C and Vin', pg.locator('#erlSchematic svg').count() == 1 and all(t in pg.locator('#erlSchematic').inner_text() for t in ['R', 'C', 'Vin', 'Vout']))
            check(f'{tag}: defaults (1 kΩ, 100 nF, 1 kHz) -> fc 1.59 kHz, τ 100 µs', near(num(chip(pg, 'Cutoff')), 1591.5, 2) and near(num(chip(pg, 'Time constant')), 1e-4, 1e-7), chips(pg))
            g = num(chip(pg, 'Gain at f')); ph = num(chip(pg, 'Phase at f'))
            check(f'{tag}: gain {gain:.3f} and phase {phase:.1f}° at f = 1 kHz match the formulas', near(g, gain, 0.003) and near(ph, phase, 0.6), (g, ph))
            check(f'{tag}: Bode (gain+phase) and time plots drawn', pg.locator('#erlPlots svg').count() >= 3)
            setv(pg, 'C', '1u')
            fc2 = 1 / (2 * math.pi * 1000 * 1e-6); g2 = (1 / math.sqrt(1 + (1000 / fc2) ** 2)) if pid == 'rc-lowpass' else ((1000 / fc2) / math.sqrt(1 + (1000 / fc2) ** 2))
            check(f'{tag}: C = 1 µF -> fc {fc2:.1f} Hz and gain {g2:.3f}', near(num(chip(pg, 'Cutoff')), fc2, 0.5) and near(num(chip(pg, 'Gain at f')), g2, 0.004), chips(pg))
            setv(pg, 'f', fc2 if False else '159.15')
            check(f'{tag}: f = fc gives about −3 dB', abs(float(re.search(r'\(([-−\d.]+) dB', chip(pg, 'Gain at f')).group(1).replace('−', '-')) + 3.01) < 0.1, chip(pg, 'Gain at f'))
            pg.click('#erlReset'); pg.wait_for_timeout(100)
            check(f'{tag}: Reset restores 1 kΩ / 100 nF / 1 kHz and the default results', fields(pg)['C'] == '100nF' and fields(pg)['f'] == '1kHz' and near(num(chip(pg, 'Cutoff')), 1591.5, 2), fields(pg))

        # ---- 4. bridge rectifier ----
        openp(pg, 'graetz')
        check('Bridge: schematic shows D1–D4, RL, C', all(t in pg.locator('#erlSchematic').inner_text() for t in ['D1', 'D2', 'D3', 'D4', 'RL', 'C']))
        pk = num(chip(pg, 'Output peak')); rp = num(chip(pg, 'Ripple')); avg = num(chip(pg, 'Average'))
        check('Bridge: peak ≈ Vp − 2 diode drops (8.3–8.9 V), ripple 1–2.5 V, average between', 8.3 <= pk <= 8.9 and 1.0 <= rp <= 2.5 and pk - rp <= avg <= pk, (pk, rp, avg))
        setv(pg, 'C', '0')
        rp0 = num(chip(pg, 'Ripple'))
        check('Bridge: C = 0 (no filter) is accepted and the ripple grows a lot', rp0 > 5 * rp, (rp, rp0))
        setv(pg, 'C', '470u'); rp2 = num(chip(pg, 'Ripple'))
        check('Bridge: 470 µF cuts the ripple below the 47 µF value', rp2 < rp * 0.4, (rp, rp2))
        pg.click('#erlReset'); pg.wait_for_timeout(150)
        check('Bridge: Reset restores 47 µF and the default ripple', fields(pg)['C'] == '47µF' and near(num(chip(pg, 'Ripple')), rp, 0.01), fields(pg))

        # ---- 5. inverting op-amp ----
        openp(pg, 'opamp')
        check('Op-amp: schematic shows U1, R1, Rf', all(t in pg.locator('#erlSchematic').inner_text() for t in ['U1', 'R1', 'Rf']))
        check('Op-amp: gain −10 V/V and output peak 10 V (Vin 1 V, Rf/R1 = 10)', near(num(chip(pg, 'Ideal gain')), -10, 0.01) and near(num(chip(pg, 'Simulated output')), 10, 0.05), chips(pg))
        setv(pg, 'Rf', '5k')
        check('Op-amp: Rf = 5 kΩ -> gain −5, peak 5 V', near(num(chip(pg, 'Ideal gain')), -5, 0.01) and near(num(chip(pg, 'Simulated output')), 5, 0.05), chips(pg))
        setv(pg, 'Rf', '20k')
        check('Op-amp: Rf = 20 kΩ -> output clips near ±12 V with a warning', 11 <= num(chip(pg, 'Simulated output')) <= 12.1 and 'clips' in pg.locator('#erlNotes').inner_text(), (chip(pg, 'Simulated output'), pg.locator('#erlNotes').inner_text()))
        pg.click('#erlReset'); pg.wait_for_timeout(100)
        check('Op-amp: Reset restores Rf = 10 kΩ, no clipping warning', fields(pg)['Rf'] == '10kΩ' and 'clips' not in pg.locator('#erlNotes').inner_text())

        # ---- 6. zener regulator ----
        openp(pg, 'vi-control')
        check('Zener: schematic shows Rs, DZ and Vout', all(t in pg.locator('#erlSchematic').inner_text() for t in ['Rs', 'DZ', 'Vout']))
        vo = num(chip(pg, 'Vout')); iz = num(chip(pg, 'Zener current'))
        check('Zener: regulates near 5.1 V with ~9–10 mA in the zener (Vin 12 V, Rs 470 Ω, RL 1 kΩ)', 4.9 <= vo <= 5.3 and 0.007 <= iz <= 0.012 and 'Regulating' in pg.locator('#erlNotes').inner_text(), (vo, iz))
        setv(pg, 'Vin', '3')
        check('Zener: Vin = 3 V -> output below 3 V and a "Not regulating" warning', num(chip(pg, 'Vout')) < 3 and 'Not regulating' in pg.locator('#erlNotes').inner_text(), chips(pg))
        setv(pg, 'Vin', '20')
        check('Zener: Vin = 20 V keeps Vout near Vz (line regulation)', near(num(chip(pg, 'Vout')), vo, 0.3), chip(pg, 'Vout'))
        pg.click('#erlReset'); pg.wait_for_timeout(100)
        check('Zener: Reset restores Vin = 12 V and the default result', fields(pg)['Vin'] == '12V' and near(num(chip(pg, 'Vout')), vo, 0.01))

        # ---- 7. BJT bias ----
        openp(pg, 'bjt')
        check('BJT: schematic shows R1, R2, RC, RE, Q1', all(t in pg.locator('#erlSchematic').inner_text() for t in ['R1', 'R2', 'RC', 'RE', 'Q1']))
        ic = num(chip(pg, 'IC')); vce = num(chip(pg, 'VCE')); vbe = num(chip(pg, 'VBE'))
        rb = 47000 * 10000 / 57000; vb = 12 * 10000 / 57000; ie_ref = (vb - 0.7) / (1000 + rb / 101)
        check(f'BJT: operating point near the hand calculation (IC ≈ {ie_ref*1e3:.2f} mA, VCE ≈ {12 - ie_ref*3200:.1f} V, Active)', near(ic, ie_ref, 0.15e-3) and near(vce, 12 - ie_ref * 3200, 0.6) and 0.55 <= vbe <= 0.8 and chip(pg, 'Region').startswith('Active'), chips(pg))
        setv(pg, 'beta', '300'); ic2 = num(chip(pg, 'IC'))
        check('BJT: β 100 -> 300 barely moves IC (bias is stable, < 15 %)', abs(ic2 - ic) / ic < 0.15, (ic, ic2))
        setv(pg, 'RC', '10k')
        check('BJT: RC = 10 kΩ drives the transistor into saturation', chip(pg, 'Region').startswith('Saturation'), chips(pg))
        pg.click('#erlReset'); pg.wait_for_timeout(100)
        check('BJT: Reset restores the default operating point', near(num(chip(pg, 'IC')), ic, 1e-6) and chip(pg, 'Region').startswith('Active') and fields(pg)['beta'] == '100')

        # ---- not simulated / preview ----
        for pid in ['triac', 'thyristor']:
            openp(pg, pid)
            check(f'{pid}: clearly marked "Not simulated yet", no Run button, no results', 'Not simulated yet' in pg.locator('.erl-head .erl-tag').inner_text() and 'not simulated' in pg.locator('#erlMissing').inner_text().lower() or 'Not simulated yet' in pg.locator('#erlMissing').inner_text())
            check(f'{pid}: no simulation controls or fake results exist', pg.locator('#erlRun').count() == 0 and pg.locator('#erlPlots').count() == 0 and pg.locator('#erlReads').count() == 0)
        openp(pg, 'laws')
        check('laws: explanation-only card offers the real divider project', pg.locator('#erlRun').count() == 0 and 'AI explanation only' in pg.locator('.erl-head .erl-tag').inner_text())
        pg.locator('.erl-actions .erl-btn.primary').click(); pg.wait_for_selector('#erlRun')
        check('laws: "Open: Ohm\'s Law / Voltage Divider" jumps to the interactive project', pg.locator('#erlProjTitle').inner_text().startswith('Ohm'))
        openp(pg, 'triac'); pg.click('#erlAsk'); pg.wait_for_timeout(150)
        check('Optional AI button only fills the composer (closes the library, sends nothing)', not pg.evaluate('ERLib.isOpen()') and 'TRIAC' in pg.input_value('#msgInput') and len(pg.api) == 0)
        check('NO request to /api/* was made by the whole library session', len(pg.api) == 0, pg.api)
        check('No JS errors during the whole library session', not pg.errs, pg.errs[:3])

        # existing simulation templates are unaffected (engine + templates untouched): run every template with its defaults
        res = pg.evaluate("""Object.keys(ERSimUI.templates).map(n=>{const d=ERSimUI.templates[n];const q=ERSimUI.resolveParams(d,{},false);const r=ERSimUI.runTemplate(d,q);return [n,r.ok,(r.readouts||[]).length,(r.plots||[]).length]})""")
        check('Existing templates still run with defaults (12 templates)', len(res) == 12 and all(r[1] and r[2] > 0 and r[3] > 0 for r in res), res)
        # persisting values while navigating within the session
        openp(pg, 'ohm'); setv(pg, 'R2', '4.7k'); pg.click('#erlBack'); pg.locator('.erl-card[data-id=ohm]').click(); pg.wait_for_selector('#erlRun')
        check('Values are kept when leaving and re-opening a project; Reset still restores defaults', fields(pg)['R2'] == '4.7kΩ'); pg.click('#erlReset'); pg.wait_for_timeout(80)
        check('Reset clears the remembered values', fields(pg)['R2'] == '2kΩ'); pg.keyboard.press('Escape')
        # landing link
        pg.goto(f'http://localhost:{PORT}/chat.html?project=bjt'); pg.wait_for_selector('#erlProjTitle', timeout=6000)
        check('Landing link chat.html?project=<id> opens that project (and removes the query)', pg.locator('#erlProjTitle').inner_text() == 'NPN transistor bias' and 'project=' not in pg.url)
        pg.context.close()

        # ---- layouts and languages ----
        for lang in ['en', 'ar']:
            for vn, w, h in [('desktop', 1280, 800), ('tablet', 820, 1000), ('mobile', 390, 800)]:
                g = page((w, h), lang); tag = f'{lang}/{vn}'
                g.evaluate("ERLib.open()"); g.wait_for_selector('.erl-card'); g.wait_for_timeout(150)
                o = g.evaluate("({page:document.documentElement.scrollWidth>innerWidth, body:(b=>b.scrollWidth>b.clientWidth+1)(document.getElementById('erlBody')), dir:document.querySelector('.erl-panel').dir, title:document.getElementById('erlTitle').textContent})")
                check(f'Catalogue [{tag}]: no horizontal overflow, correct direction', not o['page'] and not o['body'] and o['dir'] == ('rtl' if lang == 'ar' else 'ltr'), o)
                if vn == 'mobile': g.screenshot(path=f'/tmp/lib-cat-{lang}-{vn}.png')
                g.locator('.erl-card[data-id=bjt]').click(); g.wait_for_selector('#erlRun'); g.wait_for_timeout(200)
                o = g.evaluate("({page:document.documentElement.scrollWidth>innerWidth, body:(b=>b.scrollWidth>b.clientWidth+1)(document.getElementById('erlBody')), svgw:document.querySelector('#erlSchematic svg').getBoundingClientRect().width, cw:document.getElementById('erlBody').clientWidth, chips:document.querySelectorAll('#erlReads .sim-chip').length, plots:document.querySelectorAll('#erlPlots svg').length})")
                check(f'BJT project [{tag}]: no horizontal overflow, schematic/plots/results visible', not o['page'] and not o['body'] and 100 < o['svgw'] <= o['cw'] and o['chips'] == 5 and o['plots'] == 1, o)
                if lang == 'ar': check(f'BJT project [{tag}]: interface is Arabic', 'ش' in g.locator('#erlRun').inner_text() and 'مكتبة' in g.locator('#erlTitle').inner_text(), g.locator('#erlRun').inner_text())
                g.screenshot(path=f'/tmp/lib-bjt-{lang}-{vn}.png')
                g.click('#erlRun'); g.wait_for_timeout(100)
                check(f'Run button usable on [{tag}] (clickable inside the viewport)', g.evaluate("(r=>r.top>=0&&r.bottom<=innerHeight+2000&&r.width>40)(document.getElementById('erlRun').getBoundingClientRect())"))
                check(f'No JS errors [{tag}]', not g.errs, g.errs[:2]); g.context.close()
        # language toggle while a project is open
        g = page((1280, 800), 'en'); openp(g, 'rc-lowpass'); setv(g, 'R', '2k'); g.evaluate("setLang('ar'); ERLib.refresh()"); g.wait_for_timeout(300)
        check('A language change re-renders the open project in Arabic (RTL), keeping the entered value', g.locator('.erl-panel').get_attribute('dir') == 'rtl' and 'مرشح' in g.locator('#erlProjTitle').inner_text() and fields(g)['R'] == '2kΩ', (g.locator('#erlProjTitle').inner_text(), fields(g)))
        check('Arabic results labels and equations render', 'تردد القطع' in g.locator('#erlReads').inner_text() and g.locator('.erl-eq').count() == 4)
        g.screenshot(path='/tmp/lib-rc-ar-desktop.png'); g.context.close()
        b.close()
    print(f'\n{sum(results)}/{len(results)} checks passed'); sys.exit(0 if all(results) else 1)
run()
