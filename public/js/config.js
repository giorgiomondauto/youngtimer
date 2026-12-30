// Configurazione del sito. Le chiavi Firebase NON vanno qui:
// su Firebase Hosting vengono lette da sole da /__/firebase/init.json.
export const CONFIG = {
  firebaseVersion: '13.5.1',
  // Mostra le auto dimostrative insieme agli annunci veri. Metti false quando il catalogo è reale.
  showDemoListings: true,
  // Gemini tramite Firebase AI Logic: migliora la ricerca e legge le foto degli annunci.
  // Si attiva dalla console Firebase (vedi README, passo 4), poi metti true.
  aiEnabled: false,
  aiModel: 'gemini-4-hydrogen',
  // Chiave pubblica reCAPTCHA Enterprise per App Check, richiesta da AI Logic.
  recaptchaSiteKey: ''
};
