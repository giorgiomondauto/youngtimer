// Prova le regole di sicurezza sull'emulatore Firestore (gira nella CI).
import test, { before, after, beforeEach } from 'node:test';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, addDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
let env;
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-youngtimer', firestore: { rules: await readFile('firestore.rules', 'utf8') } }); });
after(() => env.cleanup());
const as = uid => env.authenticatedContext(uid, { email: uid + '@example.com' }).firestore(), anon = () => env.unauthenticatedContext().firestore();
const car = (o = {}) => ({ versionId: 'fiat-500-l', custom: null, year: 1970, km: 50000, price: 9000, country: 'Italia', city: 'Roma', owners: 2, cond: 4, orig: 'originale', color: 'Giallo', hex: '#f0c22e', trim: 'Lusso', gearbox: 'Manuale', options: [], interventi: { ruggine: 'non_so' }, restauri: { tipo: 'nessuno', testo: '' }, certificazioni: [], documenti: [], description: 'Una descrizione abbastanza lunga.', cover: '', sellerId: 'anna', sellerName: 'Anna', status: 'attivo', createdAt: serverTimestamp(), ...o });
beforeEach(async () => { await env.clearFirestore(); await assertSucceeds(setDoc(doc(as('anna'), 'listings/a1'), car())); });
test('annunci: lettura pubblica, scrittura solo del proprietario', async () => {
  await assertSucceeds(getDoc(doc(anon(), 'listings/a1')));
  await assertFails(setDoc(doc(anon(), 'listings/x'), car())); await assertFails(setDoc(doc(as('bob'), 'listings/x'), car()));
  await assertFails(updateDoc(doc(as('bob'), 'listings/a1'), { price: 1 })); await assertSucceeds(updateDoc(doc(as('anna'), 'listings/a1'), { price: 8500 }));
  await assertFails(updateDoc(doc(as('anna'), 'listings/a1'), { sellerId: 'bob' })); await assertFails(updateDoc(doc(as('anna'), 'listings/a1'), { price: -5 }));
  await assertFails(updateDoc(doc(as('anna'), 'listings/a1'), { cover: 'https://example.com/x.jpg' }));
  await assertFails(updateDoc(doc(as('anna'), 'listings/a1'), { status: 'venduto' })); await assertSucceeds(updateDoc(doc(as('anna'), 'listings/a1'), { status: 'venduto', soldPrice: 8000 }));
  await assertFails(deleteDoc(doc(as('bob'), 'listings/a1'))); await assertSucceeds(deleteDoc(doc(as('anna'), 'listings/a1')));
});
test('foto e contatti', async () => {
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(50000);
  await assertSucceeds(setDoc(doc(as('anna'), 'listings/a1/photos/0'), { data: img, order: 0 })); await assertFails(setDoc(doc(as('bob'), 'listings/a1/photos/0'), { data: img, order: 0 })); await assertFails(setDoc(doc(as('anna'), 'listings/a1/photos/9'), { data: img, order: 9 }));
  await assertSucceeds(setDoc(doc(as('anna'), 'listings/a1/private/contact'), { phone: '', email: 'a@example.com' })); await assertFails(getDoc(doc(anon(), 'listings/a1/private/contact'))); await assertSucceeds(getDoc(doc(as('bob'), 'listings/a1/private/contact')));
  await assertFails(setDoc(doc(as('bob'), 'listings/a1/private/contact'), { phone: '', email: 'b@example.com' })); await assertSucceeds(deleteDoc(doc(as('anna'), 'listings/a1/private/contact')));
});
test('messaggi: solo le due parti', async () => {
  const m = (o = {}) => ({ listingId: 'a1', title: 'Fiat', sellerId: 'anna', buyerId: 'bob', buyerName: 'Bob', buyerEmail: 'bob@example.com', text: 'Ciao', at: serverTimestamp(), ...o });
  await assertSucceeds(addDoc(collection(as('bob'), 'messages'), m())); await assertFails(addDoc(collection(as('bob'), 'messages'), m({ sellerId: 'carl' }))); await assertFails(addDoc(collection(as('bob'), 'messages'), m({ buyerEmail: 'altro@example.com' })));
  await assertSucceeds(getDocs(query(collection(as('anna'), 'messages'), where('sellerId', '==', 'anna')))); await assertFails(getDocs(collection(as('carl'), 'messages')));
});
test('dati personali ed eventi', async () => {
  await assertSucceeds(setDoc(doc(as('bob'), 'users/bob/favorites/a1'), { at: serverTimestamp() })); await assertFails(getDoc(doc(as('anna'), 'users/bob/favorites/a1')));
  await assertSucceeds(addDoc(collection(as('bob'), 'users/bob/purchases'), { plan: 'pack5', level: 0, subject: '', simulated: true, at: serverTimestamp() })); await assertFails(addDoc(collection(as('bob'), 'users/bob/purchases'), { plan: 'pack5', level: 0, subject: '', simulated: false, at: serverTimestamp() }));
  await assertSucceeds(addDoc(collection(as('bob'), 'events'), { type: 'view', versionId: 'fiat-500-l', at: serverTimestamp() })); await assertFails(getDocs(collection(as('bob'), 'events')));
});
