# ElectroRed AI — Electronic Engineering AI Workspace

*Your Intelligent Partner in Electronics.* A bilingual (Arabic / English) AI study partner for electronics students.

## Files (upload ALL of them together — they depend on each other)
```
index.html  about.html  privacy.html  terms.html  contact.html  auth.html  login.html  chat.html  settings.html
favicon.ico  favicon.svg  favicon-active.svg  apple-touch-icon.png  site.webmanifest
firestore.rules                      ← paste into Firebase Console → Firestore → Rules → Publish
api/chat.js                          ← Vercel serverless function (Groq + Gemini)
assets/  analytics.js  brand.js  filegen.js  firebase-config.js  firebase.js  lang.js  styles.css
assets/  projects-data.js  projects-lib.js  sim.js  simui.js  chat-extras.js  chat-extras.css  landing-extras.js   ← Projects Library (see below)
root/    shared.html  firestore.rules      assets/  shared.js  shared.css      ← Conversation sharing (see below)
assets/brand/  logo-mark.svg  logo-mark-light.svg  logo-full.svg  og-image.png  icon-192.png  icon-512.png  icon-maskable-512.png  favicon-16/32/48.png
```
(`assets/updates.js` no longer exists — delete it from the repo if you still have it.)

## Brand
- `assets/brand.js` builds the H circuit logo (inline SVG), tracks whether the AI is generating (`ElectroRed.setActivity(true|false)`)
  and animates the browser-tab icon only while it is. `assets/styles.css` holds the colours (dark + light theme) and the logo animation.
- Colours: navy `#07111F` · electric blue `#168BFF` · cyan `#00D9FF` · neon red `#FF3158` (filled red buttons use the slightly deeper `#E01F3D` so white text stays readable).
- Logo variants: full lockup (`data-er-logo="full"`), mark only (`compact`), never-animated (`static`), wordmark only (`word`).
- Tab icon: static `favicon.ico` / `favicon.svg`; while the AI answers, a few pre-drawn frames cycle (one timer, removed the moment the answer ends).
  Safari and some mobile browsers ignore dynamically-changed tab icons; Google Search shows its own copy of the icon and updates it on its own schedule.

## Short link
A web address can't contain spaces or capital letters, so "ElectroRed AI.vercel.app" is not possible. Use e.g. `electroredai.vercel.app`:
1. Vercel → your project → **Settings → Domains → Add** → type `electroredai.vercel.app` (if it's taken try `electrored-ai.vercel.app`).
2. Firebase Console → Authentication → Settings → **Authorized domains** → add the same domain (otherwise Google sign-in fails there).
3. Replace `electronic-engineering-ai-workspace.vercel.app` with the new domain in the `canonical`, `og:url`, `og:image` and `twitter:image` tags of `index.html`, and in the `og:image` tag of `about.html`.

## Vercel → Settings → Environment Variables
- `GROQ_API_KEY_1` … and `GEMINI_API_KEY_1` … (Gemini is REQUIRED for images and PDFs)
- optional: `GEMINI_FALLBACK_MODELS` (comma-separated, tried when the main Gemini model answers "503 high demand"; default `gemini-flash-latest,gemini-flash-lite-latest`), `FIREBASE_PROJECT_ID` (default `electronic-engineering-ai`), `RATE_USER_PER_MIN`, `RATE_GUEST_PER_MIN`, `RATE_GUEST_PER_DAY`, `SHOW_DEBUG_ERRORS=0` (hide technical error text)

## Firebase Console
- Authentication → Sign-in method: **Google** and **Email/Password** enabled
- Authentication → Settings → Authorized domains: your `*.vercel.app` domain
- Firestore rules: publish `firestore.rules`

## Contact e-mail
The address shown on `contact.html` (and in the Privacy Policy / Terms) is set in `contact.html` (`const EMAIL`, and the `mailto:` link) and in the "Contact" sections of `privacy.html` and `terms.html`.

## Tab icon not showing? (browser shows a grey globe)
1. The icon files must sit in the SAME folder as `index.html` (repo root): `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `site.webmanifest`; plus the `assets/brand/` folder.
2. Open `https://YOUR-SITE/favicon.ico` — you must see the H icon. If you get a 404 the file was not uploaded.
3. Browsers remember "this site has no icon". The links carry `?v=19` to force a fresh download; after changing the icon bump that number in every page, then hard-refresh (Ctrl+Shift+R).

## Check that the deployment is in sync (30 seconds)
1. Open `https://YOUR-SITE/api/chat` → must show JSON with `"version"` and `"providers"` (`groq`/`gemini` should be `true`).
2. Settings page, bottom line: `Web X · API X` — both must be the same. Red text = some files are old.

## File creation
`assets/filegen.js` builds Word / PowerPoint / Excel / CSV / code files in the browser (Word and PowerPoint libraries load from the CDN on first use). PDF uses the browser's print dialog ("Save as PDF") because that is the only route that handles Arabic and equations correctly.

## Announce a new feature on the landing page
Edit the `UPDATES` list at the top of the script in `index.html` — add one object at the top of the released list.

## On every delivery
Bump `APP_VERSION` (assets/lang.js) and `API_VERSION` (api/chat.js) to the same value.

## Interactive simulations
`assets/sim.js` is a small circuit engine (modified nodal analysis; R, C, L, V/I sources, diode, zener, NPN BJT, op-amp; operating point, transient, AC sweep, DC sweep). `assets/simui.js` holds the templates (divider, RC low/high-pass, RC/RL step, series RLC, half/full-wave rectifier, inverting/non-inverting op-amp, zener regulator, BJT bias, and a generic `netlist` fallback), the SVG schematics and plots, and the slider widget. The AI writes a `~~~electrored-sim` block with JSON (see `SIM_SECTION` in `api/chat.js`, added to the prompt only for circuit questions); the page validates it and draws the widget. It is a **simplified teaching simulator, not SPICE**: ideal-ish models, no Early effect, no temperature or noise.

## Projects Library (Phase 2.1)
`assets/projects-data.js` is the project catalogue (data only). Each project has a `status`: `interactive` (opens in the library with a real schematic, editable values, **Run simulation**, **Reset**, results, equations and explanations — runs in the browser with **no AI request**), `preview` (explanation only) or `unsupported` (TRIAC / Thyristor: illustration only, **not simulated**, because `assets/sim.js` has no model for these devices). An interactive project binds to an existing template of `assets/simui.js` with `sim: { template, params? }`. `assets/projects-lib.js` is the library UI (opened from the chat sidebar, or from the landing page with `chat.html?project=<id>`). To add a project that the engine already supports, add one entry to `ER_PROJECTS` plus its `LIB` block (status, template, explanations) in `projects-data.js`; no other file changes.

## Conversation sharing (Phase 2.2)
Share dialog (chat page) → `shares/{shareId}` (long random id; `perm` view|edit; `active`) + `chats/{chatId}/members/{uid}` (a visitor proves he knows an ACTIVE share id of that chat) + the existing `chats/{chatId}/messages` stream (one stream for owner and everyone). The link is `shared.html?s=<shareId>`. **All access control lives in `firestore.rules`** (publish it!): visitors read only through an active share; editors may only add plain-text `user` messages with their own `authorUid`; nobody but the owner updates/deletes anything; revoking (`active=false`) cuts access at once. No backend, no Admin SDK, no Vercel variable is involved.
**One-time Firebase setup:** (1) publish `firestore.rules`; (2) Authentication → Sign-in method → enable **Anonymous** (lets visitors open a View-only link without registering; without it they are asked to sign in with Google). Anonymous accounts are hidden from the rest of the app (`watchAuth` reports them as guests; `getIdToken` returns null for them).
Tests: `python tests/rules-sharing.py` (rules, local interpreter), `python tests/e2e-sharing.py` (browser + fake Firestore enforcing the real rules). These are NOT the Firebase emulator — see the header of `tests/fs_sim.py`.

## Maintenance update 2026.12.07 (Phase 2.3)
- **api/chat.js + assets/lang.js must be uploaded together** (both now say `2026.12.07`; the page compares them).
- Output limits (all optional Vercel env vars; the defaults are in `api/chat.js`): `GEMINI_MAX_OUTPUT_TOKENS` (12288), `GEMINI_MAX_OUTPUT_TOKENS_LONG` (24576, simulation lessons and files), `GROQ_MAX_OUTPUT_TOKENS` (4096), `GROQ_REASONING_EFFORT` (`low`; set it to an empty value to stop sending it), `MAX_CONTINUATIONS` (2). Set a token variable to `0` to send no limit. A provider that rejects one of these settings with a 400 is retried once without it.
- When a provider stops because it hit the output limit, the server now asks the same provider to continue from the exact point (up to `MAX_CONTINUATIONS` times); only if that is still not enough does the existing "maximum length" notice appear.
- Simulation requests go to Gemini first (Groq stays as the fallback).
- Tests: `node tests/api-chat.test.mjs` (backend, mocked providers), `python tests/e2e-maintenance.py` (layout, streamed answers, invalid values).
