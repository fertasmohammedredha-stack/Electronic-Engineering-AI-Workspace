import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut,
  onAuthStateChanged, browserLocalPersistence, setPersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  updateProfile, sendPasswordResetEmail, signInAnonymously,
  EmailAuthProvider, reauthenticateWithCredential, updatePassword
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, collection, addDoc, query,
  where, orderBy, onSnapshot, serverTimestamp, updateDoc, getDocs, deleteDoc, writeBatch, deleteField
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";
import { getAnalytics, logEvent } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-analytics.js";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
const provider = new GoogleAuthProvider();

const analytics = getAnalytics(app);
export function trackEvent(name, params = {}) {
  try { logEvent(analytics, name, params); } catch (e) { /* analytics should never break the app */ }
}
// Explicit page_view so every .html file (this is a multi-page, not single-page, app) is counted.
trackEvent('page_view', { page_title: document.title, page_path: location.pathname });

// Keeps the user signed in across visits/tabs — this is what makes login "stick"
// instead of asking again every time they open the site.
setPersistence(auth, browserLocalPersistence);

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, provider);
  const u = result.user;
  await setDoc(doc(db, "users", u.uid), {
    name: u.displayName,
    email: u.email,
    photoURL: u.photoURL,
    lastLogin: serverTimestamp()
  }, { merge: true });
  trackEvent('login_success', { method: 'google' });
  return u;
}

export async function signUpWithEmail(name, email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  await setDoc(doc(db, "users", cred.user.uid), {
    name, email, createdAt: serverTimestamp()
  }, { merge: true });
  trackEvent('login_success', { method: 'email_signup' });
  return cred.user;
}

export async function signInWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  trackEvent('login_success', { method: 'email' });
  return cred.user;
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

// The signed-in student's Firebase ID token (proves identity to /api/chat). Firebase refreshes it
// automatically when it's close to expiry; forceRefresh=true fetches a brand-new one.
export async function getIdToken(forceRefresh = false) {
  const u = auth.currentUser;
  // An anonymous account (created only to open a shared "View only" link) is NOT a signed-in student: it gets no token for /api/chat.
  return u && !u.isAnonymous ? u.getIdToken(forceRefresh) : null;
}

// ---- Account settings ----
// What the settings page needs to know about the signed-in student.
export function getAccountInfo() {
  const u = auth.currentUser;
  if (!u || u.isAnonymous) return null;
  const ids = (u.providerData || []).map(p => p.providerId);
  return { uid: u.uid, email: u.email, displayName: u.displayName, hasPassword: ids.includes("password"), hasGoogle: ids.includes("google.com") };
}

export async function updateDisplayName(name) {
  const u = auth.currentUser;
  if (!u) throw new Error("not_signed_in");
  await updateProfile(u, { displayName: name });
  // keep the profile document in step; the name above is what really matters, so a failure here isn't fatal
  try { await setDoc(doc(db, "users", u.uid), { name }, { merge: true }); }
  catch (e) { console.warn("Profile document not updated:", e); }
  trackEvent("username_changed");
  return name;
}

// Only for email/password accounts: re-confirms the current password, then sets the new one.
export async function changePassword(currentPassword, newPassword) {
  const u = auth.currentUser;
  if (!u || !u.email) throw new Error("not_signed_in");
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, currentPassword));
  await updatePassword(u, newPassword);
  trackEvent("password_changed");
}

export function signOutUser() {
  trackEvent('logout');
  return signOut(auth);
}

export function watchAuth(callback) {
  return onAuthStateChanged(auth, rawUser => {
    // A visitor who only opened a shared link is signed in anonymously behind the scenes. For every page of the app
    // (chat, login, settings…) that visitor is still a guest, so guest mode behaves exactly as before.
    const user = rawUser && !rawUser.isAnonymous ? rawUser : null;
    // Remember (in this browser only) whether someone is signed in, so the public pages — home, About… — can show
    // "Open chat" instead of "Login" without loading Firebase. Real access is always decided by Firebase itself.
    try { localStorage.setItem('erSignedIn', user ? '1' : '0'); } catch (e) {}
    callback(user);
  });
}

// ---- Chats ----
export async function createChat(uid, firstMessage) {
  const ref = await addDoc(collection(db, "chats"), {
    uid,
    title: firstMessage.slice(0, 40) || "محادثة جديدة",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  trackEvent('chat_created');
  return ref.id;
}

export function watchUserChats(uid, callback) {
  // NOTE: filtering by uid only (no orderBy) avoids needing a Firestore
  // composite index — we sort by updatedAt on the client instead.
  const q = query(collection(db, "chats"), where("uid", "==", uid));
  return onSnapshot(q, snap => {
    const chats = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    chats.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
    callback(chats);
  }, err => console.error("watchUserChats error:", err));
}

export function watchMessages(chatId, callback) {
  const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

// attachment: optional { kind:'image'|'pdf'|'text', dataUrl?, name? }.
// Firestore documents are capped at 1 MiB, so only a SMALL inline image preview is stored;
// PDFs and text files are stored by name only (their bytes were never needed to redraw the chat).
// memory: optional text version of the message the AI should remember later (typed text plus
// the attached file's extracted text), so follow-up questions about the file keep working.
const MAX_INLINE_IMAGE_CHARS = 700000;
export async function addMessage(chatId, role, text, attachment = null, memory = null, stopped = false) {
  const data = { role, text: text || '', createdAt: serverTimestamp() };
  if (stopped) data.stopped = true;   // the student pressed Stop: the reply is a partial one
  if (attachment) {
    const a = { kind: attachment.kind, name: attachment.name || '' };
    if (attachment.kind === 'image' && attachment.dataUrl && attachment.dataUrl.length <= MAX_INLINE_IMAGE_CHARS) {
      a.dataUrl = attachment.dataUrl;
    }
    data.attachment = a;
  }
  if (memory) data.memory = String(memory).slice(0, 6000);
  const ref = await addDoc(collection(db, "chats", chatId, "messages"), data);
  await updateDoc(doc(db, "chats", chatId), { updatedAt: serverTimestamp() });
  return ref.id; // lets the UI attach 👍/👎 and "regenerate" to this exact message
}

// 👍/👎 on a reply. rating: 'up' | 'down' | null (null removes the rating).
export function setMessageFeedback(chatId, messageId, rating) {
  return updateDoc(doc(db, "chats", chatId, "messages", messageId), { feedback: rating || deleteField() });
}

// Removes specific messages (used by "regenerate" and "edit my message").
export async function deleteMessages(chatId, messageIds) {
  const batch = writeBatch(db);
  messageIds.forEach(id => batch.delete(doc(db, "chats", chatId, "messages", id)));
  await batch.commit();
}

export function togglePinChat(chatId, pinned) {
  return updateDoc(doc(db, "chats", chatId), { pinned });
}

export function renameChat(chatId, title) {
  return updateDoc(doc(db, "chats", chatId), { title });
}

// Deleting a chat also deletes its share links and the list of people who opened them (best effort: if this part fails,
// the chat is still deleted — and a share whose chat is gone grants nothing, because its messages no longer exist).
async function deleteSharingOf(chatId) {
  try {
    const u = auth.currentUser;
    if (u) {
      const shares = await getDocs(query(collection(db, "shares"), where("ownerUid", "==", u.uid), where("chatId", "==", chatId)));
      for (const s of shares.docs) await deleteDoc(s.ref);
    }
    const members = await getDocs(collection(db, "chats", chatId, "members"));
    if (!members.empty) { const b = writeBatch(db); members.forEach(m => b.delete(m.ref)); await b.commit(); }
  } catch (e) { console.warn("Share cleanup skipped:", e); }
}

export async function deleteChat(chatId) {
  const msgsSnap = await getDocs(collection(db, "chats", chatId, "messages"));
  const batch = writeBatch(db);
  msgsSnap.forEach(m => batch.delete(m.ref));
  if (!msgsSnap.empty) await batch.commit();
  await deleteSharingOf(chatId);
  await deleteDoc(doc(db, "chats", chatId));
}

export async function deleteAllChats(uid) {
  const snap = await getDocs(query(collection(db, "chats"), where("uid", "==", uid)));
  for (const chatDoc of snap.docs) {
    const msgsSnap = await getDocs(collection(db, "chats", chatDoc.id, "messages"));
    const batch = writeBatch(db);
    msgsSnap.forEach(m => batch.delete(m.ref));
    if (!msgsSnap.empty) await batch.commit();
    await deleteSharingOf(chatDoc.id);
    await deleteDoc(chatDoc.ref);
  }
}

// ---- Conversation sharing (Phase 2.2) ----
// ==========================================================================================================================
// COLLABORATIVE SHARING ("Can edit": invited people send messages in the same conversation) — TEMPORARILY DISABLED — RESERVED
// FOR FUTURE DEVELOPMENT. Nothing was deleted: the data model, the functions below, the Firestore rules (firestore.rules), the
// shared page composer (assets/shared.js), the collaborator labels in chat.html and the permission selector in the Share dialog
// (assets/chat-extras.js) are all still here. To RESTORE it, change this ONE constant to `true` (and re-run tests/e2e-sharing.py,
// which tests the collaborative flow with the switch on). While it is false, only read-only ("view") links can be created, and a
// link whose record still says "edit" is treated as read-only by the pages.
// ==========================================================================================================================
export const COLLAB_SHARING_ENABLED = false;

// Data model (rules in firestore.rules):
//   shares/{shareId}                { chatId, ownerUid, ownerName, perm:'view'|'edit', active, title, createdAt, updatedAt }
//   chats/{chatId}/members/{uid}    { shareId, joinedAt }   written by the visitor; accepted only for an ACTIVE share of that chat
//   chats/{chatId}/messages/{id}    the one shared message stream; editors add { role:'user', text, authorUid, authorName, createdAt }
// The link is  shared.html?s=<shareId>.  The id is 192 random bits. Revoking sets active=false; every read/write is re-checked by
// the rules against that flag, so access stops at once. Nothing here is trusted by the rules — they re-validate everything.
function newShareId() {
  const bytes = new Uint8Array(24); crypto.getRandomValues(bytes);
  let bin = ""; bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");   // 32 URL-safe characters
}

// The owner's current active link for a chat (or null).
export async function getActiveShare(uid, chatId) {
  const snap = await getDocs(query(collection(db, "shares"), where("ownerUid", "==", uid), where("chatId", "==", chatId), where("active", "==", true)));
  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  return list[0] || null;
}

// Creates a new link (older active links of the same chat are revoked first: one active link per chat). Returns the share id.
export async function createShare(chatId, perm, title, ownerName) {
  const u = auth.currentUser;
  if (!u || u.isAnonymous) throw new Error("not_signed_in");
  if (perm !== "view" && perm !== "edit") throw new Error("bad_permission");
  if (perm === "edit" && !COLLAB_SHARING_ENABLED) throw new Error("collab_disabled");   // collaborative sharing is postponed (see the switch above)
  const old = await getActiveShare(u.uid, chatId);
  if (old) await revokeShare(old.id);
  const id = newShareId();
  await setDoc(doc(db, "shares", id), {
    chatId, ownerUid: u.uid, ownerName: String(ownerName || "").slice(0, 80), perm, active: true,
    title: String(title || "").slice(0, 120), createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  });
  trackEvent("share_created", { perm });
  return id;
}

export function setSharePerm(shareId, perm) {
  if (perm !== "view" && perm !== "edit") return Promise.reject(new Error("bad_permission"));
  if (perm === "edit" && !COLLAB_SHARING_ENABLED) return Promise.reject(new Error("collab_disabled"));   // collaborative sharing is postponed
  trackEvent("share_permission_changed", { perm });
  return updateDoc(doc(db, "shares", shareId), { perm, updatedAt: serverTimestamp() });
}

export function syncShareTitle(shareId, title) {
  return updateDoc(doc(db, "shares", shareId), { title: String(title || "").slice(0, 120), updatedAt: serverTimestamp() });
}

// Revoking is final: the record is kept (so a visitor sees "revoked", not "invalid") but its details are blanked.
export function revokeShare(shareId) {
  trackEvent("share_revoked");
  return updateDoc(doc(db, "shares", shareId), { active: false, title: "", ownerName: "", updatedAt: serverTimestamp() });
}

// For visitors (no sign-in needed): read the small share record. null = no such link.
export async function getShare(shareId) {
  const s = await getDoc(doc(db, "shares", shareId));
  return s.exists() ? { id: s.id, ...s.data() } : null;
}
export function watchShare(shareId, onData, onError) {
  return onSnapshot(doc(db, "shares", shareId), s => onData(s.exists() ? { id: s.id, ...s.data() } : null), err => onError && onError(err));
}

// Visitors who are not signed in get an anonymous account (view-only experience, no registration). Returns the user.
export async function signInViewer() {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}
// Raw auth state, INCLUDING anonymous visitors (watchAuth hides them from the rest of the app).
export function watchAuthRaw(callback) { return onAuthStateChanged(auth, callback); }

// "I opened this link": proves to the rules that I know an active share id of this chat.
export function joinShare(chatId, shareId) {
  const u = auth.currentUser;
  if (!u) return Promise.reject(new Error("not_signed_in"));
  return setDoc(doc(db, "chats", chatId, "members", u.uid), { shareId, joinedAt: serverTimestamp() });
}

export function watchSharedMessages(chatId, onData, onError) {
  const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
  return onSnapshot(q, snap => onData(snap.docs.map(d => ({ id: d.id, ...d.data() }))), err => onError && onError(err));
}

// [COLLABORATIVE SHARING — TEMPORARILY DISABLED — RESERVED FOR FUTURE DEVELOPMENT; the shared page only offers a composer when the switch is on]
// An editor adds ONE new plain-text message. (Rules: role 'user', 1–8000 chars, authorUid = me, no attachments.)
export function addSharedMessage(chatId, text, authorName) {
  const u = auth.currentUser;
  if (!u || u.isAnonymous) return Promise.reject(new Error("not_signed_in"));
  trackEvent("shared_message_sent");
  return addDoc(collection(db, "chats", chatId, "messages"), {
    role: "user", text: String(text), createdAt: serverTimestamp(), authorUid: u.uid, authorName: String(authorName || "").slice(0, 60) || "?"
  });
}
