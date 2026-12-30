// Un'unica interfaccia per i dati: Firebase quando il sito è su Firebase Hosting,
// altrimenti una modalità demo che salva solo nel browser.
import { DEMO_LISTINGS } from '../data/listings.js';
import { CONFIG } from '../config.js';

const KEY = 'youngtimer-demo-v1';
function demoBackend() {
  let mem = { user: null, listings: [], photos: {}, favorites: [], messages: [], purchases: [] };
  try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* memoria non disponibile */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* resta in memoria */ } emit(); };
  let cb = () => {}; const emit = () => cb();
  const id = () => Math.random().toString(36).slice(2, 10);
  return {
    mode: 'demo', onChange: f => { cb = f; }, get user() { return mem.user; },
    async signInDemo(name) { mem.user = { uid: 'demo', name: name || 'Utente demo', email: 'demo@example.com' }; save(); },
    async signOut() { mem.user = null; save(); },
    async listings() { return mem.listings; },
    async photos(lid) { return mem.photos[lid] || []; },
    async contact(lid) { return mem.listings.find(l => l.id === lid)?.contact || null; },
    async saveListing(data, photos, contact) {
      const old = mem.listings.find(l => l.id === data.id), rec = { ...old, ...data, id: data.id || id(), sellerId: mem.user.uid, sellerName: mem.user.name, contact, createdAt: old?.createdAt || Date.now() };
      mem.listings = [rec, ...mem.listings.filter(l => l.id !== rec.id)];
      if (photos) mem.photos[rec.id] = photos;
      save(); return rec.id;
    },
    async markSold(lid, price) { const l = mem.listings.find(x => x.id === lid); Object.assign(l, { status: 'venduto', soldPrice: price }); save(); },
    async removeListing(lid) { mem.listings = mem.listings.filter(l => l.id !== lid); delete mem.photos[lid]; save(); },
    async favorites() { return mem.user ? mem.favorites : []; },
    async setFavorite(lid, on) { mem.favorites = on ? [...new Set([...mem.favorites, lid])] : mem.favorites.filter(x => x !== lid); save(); },
    async sendMessage(m) { mem.messages.unshift({ ...m, id: id(), buyerId: mem.user.uid, buyerName: mem.user.name, buyerEmail: mem.user.email, at: Date.now() }); save(); },
    async messages() { const u = mem.user?.uid; return { sent: mem.messages.filter(m => m.buyerId === u), received: mem.messages.filter(m => m.sellerId === u) }; },
    async purchases() { return mem.user ? mem.purchases : []; },
    async addPurchase(p) { mem.purchases.push({ ...p, at: Date.now(), simulated: true }); save(); },
    async log() {}
  };
}

async function firebaseBackend(cfg) {
  const base = `https://www.gstatic.com/firebasejs/${CONFIG.firebaseVersion}/firebase-`;
  const [{ initializeApp }, A, F] = await Promise.all([import(base + 'app.js'), import(base + 'auth.js'), import(base + 'firestore.js')]);
  const app = initializeApp(cfg), auth = A.getAuth(app), db = F.getFirestore(app);
  auth.languageCode = 'it';
  if (CONFIG.recaptchaSiteKey) { const C = await import(base + 'app-check.js'); C.initializeAppCheck(app, { provider: new C.ReCaptchaEnterpriseProvider(CONFIG.recaptchaSiteKey), isTokenAutoRefreshEnabled: true }); }
  const { doc, collection, getDocs, getDoc, setDoc, addDoc, deleteDoc, updateDoc, query, where, orderBy, limit, serverTimestamp, writeBatch } = F;
  let user = null, cb = () => {};
  const wrap = u => u && { uid: u.uid, name: u.displayName || (u.email || '').split('@')[0], email: u.email || '' };
  await new Promise(done => { let first = true; A.onAuthStateChanged(auth, u => { user = wrap(u); if (first) { first = false; done(); } else cb(); }); });
  const rows = s => s.docs.map(d => { const x = d.data(); return { ...x, id: d.id, createdAt: x.createdAt?.toMillis?.() || Date.now(), at: x.at?.toMillis?.() || Date.now() }; });
  const mine = (...p) => collection(db, 'users', user.uid, ...p);
  return {
    mode: 'firebase', app, onChange: f => { cb = f; }, get user() { return user; },
    async signInGoogle() { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); },
    async signInEmail(email, pw) { await A.signInWithEmailAndPassword(auth, email, pw); },
    async signUpEmail(name, email, pw) { const c = await A.createUserWithEmailAndPassword(auth, email, pw); await A.updateProfile(c.user, { displayName: name }); user = wrap(auth.currentUser); cb(); },
    async resetPassword(email) { await A.sendPasswordResetEmail(auth, email); },
    async signOut() { await A.signOut(auth); },
    async listings() { return rows(await getDocs(query(collection(db, 'listings'), orderBy('createdAt', 'desc'), limit(300)))); },
    async photos(lid) { return rows(await getDocs(query(collection(db, 'listings', lid, 'photos'), orderBy('order')))).map(p => p.data); },
    async contact(lid) { if (!user) return null; const d = await getDoc(doc(db, 'listings', lid, 'private', 'contact')); return d.exists() ? d.data() : null; },
    async saveListing(data, photos, contact) {
      const isNew = !data.id, ref = isNew ? doc(collection(db, 'listings')) : doc(db, 'listings', data.id);
      const { id, createdAt, at, ...rest } = data;
      if (isNew) await setDoc(ref, { ...rest, sellerId: user.uid, sellerName: user.name.slice(0, 60), status: 'attivo', createdAt: serverTimestamp() });
      else await updateDoc(ref, rest);
      const batch = writeBatch(db);
      batch.set(doc(db, 'listings', ref.id, 'private', 'contact'), contact);
      await batch.commit();
      if (photos) {
        const old = await getDocs(collection(db, 'listings', ref.id, 'photos'));
        await Promise.all(old.docs.map(d => deleteDoc(d.ref)));
        for (const [i, p] of photos.entries()) await setDoc(doc(db, 'listings', ref.id, 'photos', String(i)), { data: p, order: i });
      }
      return ref.id;
    },
    async markSold(lid, price) { await updateDoc(doc(db, 'listings', lid), { status: 'venduto', soldPrice: price }); },
    async removeListing(lid) {
      const ph = await getDocs(collection(db, 'listings', lid, 'photos'));
      await Promise.all([...ph.docs.map(d => deleteDoc(d.ref)), deleteDoc(doc(db, 'listings', lid, 'private', 'contact'))]);
      await deleteDoc(doc(db, 'listings', lid));
    },
    async favorites() { return user ? (await getDocs(mine('favorites'))).docs.map(d => d.id) : []; },
    async setFavorite(lid, on) { const r = doc(db, 'users', user.uid, 'favorites', lid); if (on) await setDoc(r, { at: serverTimestamp() }); else await deleteDoc(r); },
    async sendMessage(m) { await addDoc(collection(db, 'messages'), { ...m, buyerId: user.uid, buyerName: user.name.slice(0, 60), buyerEmail: user.email, at: serverTimestamp() }); },
    async messages() {
      if (!user) return { sent: [], received: [] };
      const q = f => getDocs(query(collection(db, 'messages'), where(f, '==', user.uid), limit(200))).then(rows).then(r => r.sort((a, b) => b.at - a.at));
      const [sent, received] = await Promise.all([q('buyerId'), q('sellerId')]); return { sent, received };
    },
    async purchases() { return user ? rows(await getDocs(mine('purchases'))) : []; },
    async addPurchase(p) { await addDoc(mine('purchases'), { ...p, simulated: true, at: serverTimestamp() }); },
    // Domanda per singola versione: solo tipo di evento e versione, nessun dato personale.
    async log(type, versionId) { if (user && versionId) addDoc(collection(db, 'events'), { type, versionId, at: serverTimestamp() }).catch(() => {}); }
  };
}

export let store;
let catalog = [];
export async function initStore() {
  let cfg = null;
  // Solo i siti su Firebase Hosting rispondono a questo indirizzo.
  try { const r = await fetch('/__/firebase/init.json', { signal: AbortSignal.timeout(4000) }); if (r.ok) cfg = await r.json(); } catch { /* demo */ }
  if (cfg?.apiKey) try { store = await firebaseBackend(cfg); } catch (e) { console.error('Firebase non disponibile', e); }
  store ||= demoBackend();
  await refresh();
}
export async function refresh() {
  let real = [];
  try { real = await store.listings(); } catch (e) { console.error('Annunci non leggibili', e); }
  catalog = [...real, ...(CONFIG.showDemoListings || store.mode === 'demo' ? DEMO_LISTINGS : [])];
}
export const allCars = () => catalog;
export const activeCars = () => catalog.filter(c => c.status !== 'venduto');
export const carById = id => catalog.find(c => c.id === id);
// Vendite confermate sulla piattaforma: entrano nella valutazione accanto ai prezzi richiesti.
export const realComparables = (versionId, exceptId) => catalog.filter(c => !c.demo && c.versionId === versionId && c.id !== exceptId)
  .map(c => ({ km: c.km, cond: c.cond, orig: c.orig, owners: c.owners, country: c.country, year: c.year, price: c.status === 'venduto' ? c.soldPrice : c.price, kind: c.status === 'venduto' ? 'venduto' : 'richiesto' }))
  .filter(c => c.price > 0 && c.km > 0);
