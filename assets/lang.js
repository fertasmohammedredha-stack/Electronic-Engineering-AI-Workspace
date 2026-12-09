// Shared bilingual dictionary — used by index.html and chat.html
// Build stamp. Bump it (together with API_VERSION in api/chat.js) on every delivery: the settings page shows both,
// so a half-uploaded deployment is obvious at a glance.
const APP_VERSION = "2026.12.07";

const DICT = {
  ar: {
    brand: "ElectroRed AI", dir: "rtl",
    nav1: "المميزات", nav2: "المساعد", nav3: "الأسعار", navCta: "ابدأ مجانًا",
    startChat: "محادثة جديدة", search: "بحث في المحادثات", projects: "المشاريع",
    recent: "المحادثات الأخيرة", settings: "الإعدادات",
    welcomeTitle: "أهلاً، على ماذا نعمل اليوم؟",
    welcomeSub: "اسأل عن أي مفهوم أو مسألة أو مشروع في الإلكترونيك، أو أرفق صورة أو ملفاً.",
    placeholder: "اكتب رسالتك...",
    disclaimer: "قد يخطئ ElectroRed AI أحيانًا — تحقق من المعلومات المهمة.",
    signIn: "تسجيل الدخول بحساب Google",
    authTagline: "شريكك الذكي في الإلكترونيك.",
    authFoot: "محادثاتك تُحفظ تلقائياً في حسابك",
    settingsTitle: "الإعدادات", prefs: "التفضيلات", language: "اللغة", theme: "المظهر",
    light: "فاتح", dark: "داكن", system: "تلقائي", about: "حول",
    tos: "شروط الاستخدام", privacy: "سياسة الخصوصية", aboutUs: "عن ElectroRed AI", contact: "تواصل معنا",
    account: "الحساب", deleteChats: "حذف كل المحادثات", logout: "تسجيل الخروج",
    guestSaveHint: "سجل دخول لحفظ محادثاتك", guestLimitMsg: "وصلت للحد الأقصى كزائر (15 سؤال) — سجل دخول للمتابعة من نفس المحادثة.",
    goLogin: "تسجيل الدخول / إنشاء حساب", goGuest: "المتابعة كضيف", backHome: "← رجوع للصفحة الرئيسية",
    loginTab: "تسجيل الدخول", signupTab: "إنشاء حساب", orEmail: "أو عبر البريد الإلكتروني",
    fullName: "الاسم الكامل", email: "البريد الإلكتروني", password: "كلمة السر",
    loginBtn: "تسجيل الدخول", signupBtn: "إنشاء حساب", forgotPass: "نسيت كلمة السر؟",
    noAccount: "ليس لديك حساب؟", haveAccount: "لديك حساب بالفعل؟", resetSent: "تم إرسال رابط إعادة التعيين لبريدك.",
    guestBack: "الصفحة الرئيسية",
    statBilingual: "بلغتين", statFree: "مجاني", statYears: "سنوات دراسية مدعومة",
    showPassword: "إظهار كلمة السر",
    accountInfo: "معلومات الحساب", username: "اسم المستخدم", signInMethod: "طريقة الدخول",
    viaGoogle: "Google", viaEmail: "البريد وكلمة السر", viaBoth: "Google + البريد وكلمة السر",
    change: "تغيير", edit: "تعديل", save: "حفظ", cancel: "إلغاء", managedByGoogle: "تُدار من Google",
    currentPassword: "كلمة السر الحالية", newPassword: "كلمة السر الجديدة", confirmNewPassword: "أعد كتابة كلمة السر الجديدة",
    nameSaved: "تم حفظ الاسم.", passwordChanged: "تم تغيير كلمة السر.",
    errName: "الاسم يجب أن يكون بين 2 و40 حرفًا.", errPwWrong: "كلمة السر الحالية غير صحيحة.",
    errPwWeak: "كلمة السر الجديدة قصيرة (6 أحرف على الأقل).", errPwMismatch: "كلمتا السر الجديدتان غير متطابقتين.",
    errPwSame: "كلمة السر الجديدة مطابقة للحالية.", errTooMany: "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.",
    errGeneric: "تعذّر الحفظ. حاول مرة ثانية.",
    descriptor: "مساحة عمل ذكاء اصطناعي لهندسة الإلكترونيك", tagline: "شريكك الذكي في الإلكترونيك.", tryAsking: "جرّب أن تسأل",
    exCircuit: "تحليل الدارات", exCircuitQ: "حلّل مقسّم جهد: R1 = 1kΩ و R2 = 2kΩ و Vin = 12V، واحسب Vout والتيار.",
    exLogic: "المنطق الرقمي", exLogicQ: "بسّط الدالة F = A'B + AB' + AB بجبر بول، ثم أعطني جدول الحقيقة.",
    exMatlab: "مساعدة MATLAB", exMatlabQ: "اكتب كود MATLAB يرسم استجابة مرشح RC تمرير منخفض بتردد قطع 1 kHz.",
    exProteus: "أخطاء Proteus", exProteusQ: "دارتي في Proteus لا تعطي النتيجة المتوقعة. سأرفق لقطة شاشة، ساعدني أجد الخطأ.",
    exDiagram: "فهم المخططات", exDiagramQ: "اشرح لي كيف تعمل هذه الدارة خطوة بخطوة (سأرفق صورة المخطط).",
    exReport: "تقارير المخبر", exReportQ: "ساعدني في كتابة تقرير مخبري عن تجربة قانون أوم، ثم جهّزه كملف Word.",
    dropTitle: "أفلت الملف هنا", dropSub: "صور، PDF، Word، PowerPoint، Excel، وملفات نصية وكود",
    guestNoFiles: "إرفاق الملفات للمستخدمين المسجّلين فقط. سجّل دخولك لتجربته.", oneFileOnly: "يمكن إرفاق ملف واحد في كل رسالة. أُرفق: ",
    uploadTooBigTitle: "الملف أكبر من الحد المسموح", uploadTooBigBody: "«{name}» حجمه {size} ميجا. الحد الأقصى {max} ميجا لكل ملف، لذلك لم يُرفع ولم يُرسل. اضغطه أو قسّمه ثم أعد المحاولة.", uploadLimitNote: "الحد الأقصى للملف {max} ميجا",
    copiedAnswer: "تم نسخ آخر إجابة", copiedCode: "تم نسخ آخر كود", nothingToCopy: "لا يوجد ما يُنسخ بعد.",
    scTitle: "اختصارات لوحة المفاتيح", scClose: "إغلاق", scBtnTip: "اختصارات لوحة المفاتيح (?)",
    scGMsg: "الرسائل", scGChats: "المحادثات", scGFiles: "الملفات", scGAnswers: "الإجابات", scGHelp: "المساعدة",
    scSend: "إرسال الرسالة", scNewline: "سطر جديد", scEditLast: "تعديل آخر رسالة (والحقل فارغ)", scStop: "إيقاف التوليد",
    scNewChat: "محادثة جديدة", scSearch: "البحث في المحادثات", scSidebar: "إظهار / إخفاء القائمة الجانبية",
    scAttach: "إرفاق ملف", scDrop: "سحب وإفلات ملف في أي مكان بالصفحة", scPaste: "لصق صورة أو لقطة شاشة في حقل الكتابة",
    scCopyAnswer: "نسخ آخر إجابة", scCopyCode: "نسخ آخر كود", scFocus: "الانتقال إلى حقل الكتابة", scHelp: "عرض هذه القائمة",
    agreePre: "بمتابعتك فإنك توافق على", andWord: "و", openChat: "افتح المحادثة",
    stopGen: "إيقاف التوليد", sendMsg: "إرسال", attachFile: "إرفاق ملف", voiceInput: "إدخال صوتي", toggleSidebar: "القائمة الجانبية", genStopped: "تم إيقاف التوليد.",
    versionMismatch: "النسختان مختلفتان: ارفع كل الملفات", versionUnknown: "غير معروفة (ملف api/chat.js قديم أو غير مرفوع)",
    shTitle: "مشاركة المحادثة", shSub: "أنشئ رابط قراءة فقط: يستطيع كل من يملكه قراءة هذه المحادثة.", shBtn: "مشاركة", shBtnAria: "مشاركة المحادثة",
    shViewT: "عرض فقط", shViewD: "يقرأ أي شخص لديه الرابط المحادثة. لا يستطيع الكتابة أو التعديل أو الحذف.",
    shEditT: "تعاون بالتعديل", shEditD: "يستطيع من لديه الرابط ومسجّل الدخول إضافة رسائل جديدة. لا يستطيع تعديل الرسائل الموجودة أو حذفها أو تغيير المحادثة.",
    shCreate: "إنشاء رابط", shCopy: "نسخ الرابط", shCopied: "تم نسخ الرابط", shCopyFail: "تعذّر النسخ تلقائياً. حدّد الرابط وانسخه.",
    shRevoke: "إلغاء الرابط", shRevokeConfirm: "إلغاء هذا الرابط؟ سيفقد من لديه الرابط الوصول فوراً، ولا يمكن التراجع عن ذلك.", shRevoked: "تم إلغاء الرابط ولم يعد يعمل.",
    shUpdatePerm: "تحديث الصلاحية", shPermUpdated: "تم تحديث الصلاحية.", shLink: "رابط المشاركة",
    shStatus: "حالة المشاركة", shNotShared: "غير مشاركة. أنت وحدك ترى هذه المحادثة.", shSharedView: "مشاركة · عرض فقط", shSharedEdit: "مشاركة · تعاون بالتعديل",
    shSignIn: "سجّل الدخول لمشاركة المحادثات. محادثات الضيف تبقى على هذا الجهاز ولا تُرفع أبداً.", shSignInBtn: "تسجيل الدخول",
    shNeedChat: "أرسل رسالة أولاً. لا يمكن مشاركة محادثة فارغة.", shCollabOff: "التعديل التعاوني غير متاح مؤقتاً، لذلك أصبح هذا الرابط للقراءة فقط.",
    shNote: "يرى أي شخص لديه الرابط المحادثة كاملة، بما فيها الرسائل السابقة والصور ونصوص الملفات المرفقة. شاركها مع من تثق بهم فقط.",
    shRevokeNote: "الإلغاء يمنع أي وصول جديد فوراً، لكنه لا يمحو ما رآه الشخص بالفعل.",
    shWorking: "جارٍ التنفيذ…", shErr: "حدث خطأ. تحقق من اتصالك وحاول مرة أخرى.", shNoRules: "المشاركة غير متاحة بعد: لم تُنشر قواعد Firestore المحدّثة لهذا المشروع.",
    shClose: "إغلاق", shCollab: "مشارك",
    shpTitle: "محادثة مشاركة", shpLoading: "جارٍ فتح المحادثة المشاركة…",
    shpInvalidT: "هذا الرابط غير صالح", shpInvalidD: "قد يكون الرابط مكتوباً بشكل خاطئ أو ناقصاً. اطلب من المالك رابطاً جديداً.",
    shpRevokedT: "تم إلغاء هذا الرابط", shpRevokedD: "أوقف المالك مشاركة هذه المحادثة.",
    shpDeniedT: "تم رفض الوصول", shpDeniedD: "ليست لديك صلاحية لفتح هذه المحادثة.",
    shpErrT: "تعذّر تحميل المحادثة", shpErrD: "تحقق من اتصالك ثم حاول مرة أخرى.", shpRetry: "إعادة المحاولة",
    shpEmpty: "لا توجد رسائل بعد.", shpViewBadge: "عرض فقط", shpEditBadge: "تعاون بالتعديل", shpSharedBy: "شاركها {name}",
    shpViewNote: "يمكنك قراءة هذه المحادثة لكن لا يمكنك الكتابة فيها.",
    shpSignInEdit: "سجّل الدخول للانضمام إلى هذه المحادثة. يمكنك إضافة رسائل جديدة لكن لا يمكنك تغيير الرسائل الموجودة.", shpGoogle: "المتابعة عبر Google", shpLogin: "تسجيل الدخول بالبريد",
    shpPlaceholder: "اكتب رسالة…", shpSend: "إرسال", shpSendFail: "تعذّر إرسال الرسالة.", shpTooLong: "الحد الأقصى للرسالة {max} حرف.",
    shpYou: "أنت", shpOwnerNote: "هذه محادثتك الخاصة.", shpOpenChat: "افتح في المحادثات", shpHome: "افتح ElectroRed AI",
    shpPermChanged: "غيّر المالك صلاحية هذا الرابط.", shpFileNote: "📎 ملف أنشأه الذكاء الاصطناعي (غير متاح في العرض المشترك)", shpAi: "ElectroRed AI",
    shpOwner: "المالك", shpSimNote: "⚠️ تعذّر عرض هذه المحاكاة.", shpSigningIn: "جارٍ الفتح…", shpNeedSignIn: "سجّل الدخول لفتح هذه المحادثة.",
  },
  en: {
    brand: "ElectroRed AI", dir: "ltr",
    nav1: "Features", nav2: "Assistant", nav3: "Pricing", navCta: "Start free",
    startChat: "New chat", search: "Search chats", projects: "Projects",
    recent: "Recent chats", settings: "Settings",
    welcomeTitle: "Hi, what are we working on today?",
    welcomeSub: "Ask about any electronics concept, problem or project — or attach an image or a file.",
    placeholder: "Type your message...",
    disclaimer: "ElectroRed AI can make mistakes — double-check important info.",
    signIn: "Sign in with Google",
    authTagline: "Your Intelligent Partner in Electronics.",
    authFoot: "Your chats are saved automatically to your account",
    settingsTitle: "Settings", prefs: "Preferences", language: "Language", theme: "Theme",
    light: "Light", dark: "Dark", system: "System", about: "About",
    tos: "Terms of Service", privacy: "Privacy Policy", aboutUs: "About ElectroRed AI", contact: "Contact us",
    account: "Account", deleteChats: "Delete all chats", logout: "Log out",
    guestSaveHint: "Sign in to save your chats", guestLimitMsg: "You've reached the guest limit (15 questions) — sign in to continue this same conversation.",
    goLogin: "Sign in / Create account", goGuest: "Continue as guest", backHome: "← Back to home",
    loginTab: "Sign In", signupTab: "Sign Up", orEmail: "or continue with email",
    fullName: "Full name", email: "Email address", password: "Password",
    loginBtn: "Sign in", signupBtn: "Create account", forgotPass: "Forgot password?",
    noAccount: "Don't have an account?", haveAccount: "Already have an account?", resetSent: "Password reset link sent to your email.",
    guestBack: "Home",
    statBilingual: "bilingual", statFree: "free", statYears: "years of study covered",
    showPassword: "Show password",
    accountInfo: "Account details", username: "Username", signInMethod: "Sign-in method",
    viaGoogle: "Google", viaEmail: "Email & password", viaBoth: "Google + Email & password",
    change: "Change", edit: "Edit", save: "Save", cancel: "Cancel", managedByGoogle: "Managed by Google",
    currentPassword: "Current password", newPassword: "New password", confirmNewPassword: "Repeat the new password",
    nameSaved: "Name saved.", passwordChanged: "Password changed.",
    errName: "The name must be 2 to 40 characters.", errPwWrong: "The current password is incorrect.",
    errPwWeak: "The new password is too short (at least 6 characters).", errPwMismatch: "The new passwords don't match.",
    errPwSame: "The new password is the same as the current one.", errTooMany: "Too many attempts. Wait a moment and try again.",
    errGeneric: "Couldn't save. Please try again.",
    descriptor: "Electronic Engineering AI Workspace", tagline: "Your Intelligent Partner in Electronics.", tryAsking: "Try asking",
    exCircuit: "Circuit analysis", exCircuitQ: "Analyze a voltage divider: R1 = 1kΩ, R2 = 2kΩ, Vin = 12V. Find Vout and the current.",
    exLogic: "Digital logic", exLogicQ: "Simplify F = A'B + AB' + AB with Boolean algebra, then give me the truth table.",
    exMatlab: "MATLAB help", exMatlabQ: "Write MATLAB code that plots the response of an RC low-pass filter with a 1 kHz cutoff.",
    exProteus: "Proteus troubleshooting", exProteusQ: "My Proteus circuit doesn't give the expected output. I'll attach a screenshot — help me find the mistake.",
    exDiagram: "Reading diagrams", exDiagramQ: "Explain how this circuit works step by step (I'll attach the diagram image).",
    exReport: "Lab reports", exReportQ: "Help me write a lab report on an Ohm's law experiment, then prepare it as a Word file.",
    dropTitle: "Drop to attach", dropSub: "Images, PDF, Word, PowerPoint, Excel, text and code files",
    guestNoFiles: "Attaching files is for signed-in users. Sign in to try it.", oneFileOnly: "One file per message. Attached: ",
    uploadTooBigTitle: "File is too large", uploadTooBigBody: "“{name}” is {size} MB. The limit is {max} MB per file, so it was not uploaded or sent. Compress or split it, then try again.", uploadLimitNote: "Max file size {max} MB",
    copiedAnswer: "Last answer copied", copiedCode: "Last code block copied", nothingToCopy: "Nothing to copy yet.",
    scTitle: "Keyboard shortcuts", scClose: "Close", scBtnTip: "Keyboard shortcuts (?)",
    scGMsg: "Messages", scGChats: "Chats", scGFiles: "Files", scGAnswers: "Answers", scGHelp: "Help",
    scSend: "Send message", scNewline: "New line", scEditLast: "Edit your last message (when the box is empty)", scStop: "Stop generating",
    scNewChat: "New chat", scSearch: "Search chats", scSidebar: "Show / hide the sidebar",
    scAttach: "Attach a file", scDrop: "Drag & drop a file anywhere on the page", scPaste: "Paste a picture or screenshot into the message box",
    scCopyAnswer: "Copy the last answer", scCopyCode: "Copy the last code block", scFocus: "Jump to the message box", scHelp: "Show this list",
    agreePre: "By continuing you agree to the", andWord: "and", openChat: "Open chat",
    stopGen: "Stop generating", sendMsg: "Send", attachFile: "Attach a file", voiceInput: "Voice input", toggleSidebar: "Sidebar", genStopped: "Generation stopped.",
    versionMismatch: "versions differ: upload all the files", versionUnknown: "unknown (api/chat.js is old or missing)",
    shTitle: "Share conversation", shSub: "Create a read-only link: anyone who has it can read this conversation.", shBtn: "Share", shBtnAria: "Share conversation",
    shViewT: "View only", shViewD: "Anyone with the link can read the conversation. They cannot write, edit or delete anything.",
    shEditT: "Can edit", shEditD: "People with the link who are signed in can add new messages. They can never edit or delete existing messages or change the conversation.",
    shCreate: "Create link", shCopy: "Copy link", shCopied: "Link copied", shCopyFail: "Couldn’t copy automatically. Select the link and copy it.",
    shRevoke: "Revoke link", shRevokeConfirm: "Revoke this link? People who have it lose access immediately. This cannot be undone.", shRevoked: "Link revoked. It no longer works.",
    shUpdatePerm: "Update permission", shPermUpdated: "Permission updated.", shLink: "Share link",
    shStatus: "Sharing status", shNotShared: "Not shared. Only you can see this conversation.", shSharedView: "Shared · View only", shSharedEdit: "Shared · Can edit",
    shSignIn: "Sign in to share conversations. Guest conversations stay on this device and are never uploaded.", shSignInBtn: "Sign in",
    shNeedChat: "Send a message first. An empty conversation can’t be shared.", shCollabOff: "Collaborative editing is temporarily unavailable, so this link is now read-only.",
    shNote: "Anyone with the link can see the whole conversation, including earlier messages, images and the text of attached files. Share it only with people you trust.",
    shRevokeNote: "Revoking blocks new access immediately, but it can’t erase what someone has already seen.",
    shWorking: "Working…", shErr: "Something went wrong. Check your connection and try again.", shNoRules: "Sharing isn’t available yet: the updated Firestore rules have not been published for this project.",
    shClose: "Close", shCollab: "Collaborator",
    shpTitle: "Shared conversation", shpLoading: "Opening the shared conversation…",
    shpInvalidT: "This link isn’t valid", shpInvalidD: "The link may be mistyped or incomplete. Ask the owner for a new link.",
    shpRevokedT: "This link was revoked", shpRevokedD: "The owner stopped sharing this conversation.",
    shpDeniedT: "Access denied", shpDeniedD: "You don’t have permission to open this conversation.",
    shpErrT: "Couldn’t load the conversation", shpErrD: "Check your connection, then try again.", shpRetry: "Try again",
    shpEmpty: "No messages yet.", shpViewBadge: "View only", shpEditBadge: "Can edit", shpSharedBy: "Shared by {name}",
    shpViewNote: "You can read this conversation but not write in it.",
    shpSignInEdit: "Sign in to join this conversation. You can add new messages, but never change existing ones.", shpGoogle: "Continue with Google", shpLogin: "Sign in with email",
    shpPlaceholder: "Write a message…", shpSend: "Send", shpSendFail: "The message couldn’t be sent.", shpTooLong: "Messages are limited to {max} characters.",
    shpYou: "You", shpOwnerNote: "This is your own conversation.", shpOpenChat: "Open in chat", shpHome: "Open ElectroRed AI",
    shpPermChanged: "The owner changed the permission of this link.", shpFileNote: "📎 File created by the AI (not available in the shared view)", shpAi: "ElectroRed AI",
    shpOwner: "Owner", shpSimNote: "⚠️ This simulation could not be displayed.", shpSigningIn: "Opening…", shpNeedSignIn: "Sign in to open this conversation.",
  }
};

// Looks a string up in the current language (for messages built in JS, not in the HTML).
function tr(key){ const d = DICT[getLang()] || DICT.ar; return d[key] !== undefined ? d[key] : key; }
// First visit (nothing saved yet): English + dark. Any saved language / theme choice is always kept.
try { if(!localStorage.getItem('lang') && !localStorage.getItem('theme')){ localStorage.setItem('lang', 'en'); localStorage.setItem('theme', 'dark'); } } catch(e){}
function getLang(){ return localStorage.getItem('lang') || 'en'; }
function setLang(l){ localStorage.setItem('lang', l); applyLang(); }
function applyLang(){
  const l = getLang();
  const t = DICT[l];
  document.documentElement.lang = l;
  document.documentElement.dir = t.dir;
  document.querySelectorAll('[data-i]').forEach(el=>{
    const k = el.getAttribute('data-i');
    if(t[k] !== undefined) el.textContent = t[k];
  });
  document.querySelectorAll('[data-i-aria]').forEach(el=>{
    const k = el.getAttribute('data-i-aria');
    if(t[k] !== undefined) el.setAttribute('aria-label', t[k]);
  });
  document.querySelectorAll('[data-i-title]').forEach(el=>{
    const k = el.getAttribute('data-i-title');
    if(t[k] !== undefined) el.setAttribute('title', t[k]);
  });
  document.querySelectorAll('[data-i-ph]').forEach(el=>{
    const k = el.getAttribute('data-i-ph');
    if(t[k] !== undefined) el.placeholder = t[k];
  });
  const toggle = document.getElementById('langToggle');
  if(toggle) toggle.textContent = l === 'ar' ? 'EN' : 'AR';
}
function systemPrefersLight(){ return window.matchMedia('(prefers-color-scheme: light)').matches; }
// Returns the ACTIVE visual theme ('light'/'dark') — a saved choice, or the system value if 'system'.
function getTheme(){
  const saved = localStorage.getItem('theme');
  if(saved === 'light' || saved === 'dark') return saved;
  return systemPrefersLight() ? 'light' : 'dark';
}
// t: 'light' | 'dark' | 'system'. 'system' clears the saved choice so it keeps following the OS.
function setTheme(t){
  if(t === 'system') localStorage.removeItem('theme');
  else localStorage.setItem('theme', t);
  document.documentElement.setAttribute('data-theme', getTheme());
  const btn = document.getElementById('themeToggle');
  if(btn) btn.textContent = getTheme() === 'dark' ? '☀️' : '🌙';
}
document.addEventListener('DOMContentLoaded', ()=>{
  document.documentElement.setAttribute('data-theme', getTheme());
  applyLang();
  const toggle = document.getElementById('langToggle');
  if(toggle) toggle.addEventListener('click', ()=> setLang(getLang()==='ar' ? 'en' : 'ar'));
  const themeBtn = document.getElementById('themeToggle');
  if(themeBtn) themeBtn.addEventListener('click', ()=> setTheme(getTheme()==='dark' ? 'light' : 'dark'));
  // Follow OS changes live when the user hasn't pinned a manual choice.
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', ()=>{
    if(!localStorage.getItem('theme')) document.documentElement.setAttribute('data-theme', getTheme());
  });
});
