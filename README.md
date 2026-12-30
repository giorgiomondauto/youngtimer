# youngtimer

Marketplace per comprare e vendere auto d'epoca e youngtimer. Chi compra descrive l'auto a parole sue; ogni annuncio ha un profilo, un report tecnico, una valutazione economica e una previsione della domanda.

HTML, CSS e JavaScript senza build. Firebase per accesso (Auth), database (Firestore) e pubblicazione (Hosting).

## Provarlo in locale

```
npm start      # http://localhost:5000, in modalità demo
npm test
```

Senza Firebase il sito parte in modalità demo: accesso senza password e dati salvati solo nel browser.

## Online con GitHub Pages

In Settings > Pages scegli **Source: GitHub Actions** (una volta sola). Da lì ogni commit su `main` esegue i test e pubblica il sito su https://giorgiomondauto.github.io/youngtimer/. Con una repo privata serve GitHub Pro. Il sito è pubblico anche se la repo è privata.

Su GitHub Pages il sito gira in modalità demo: annunci, messaggi e preferiti restano nel browser di chi li crea.

## Passare a Firebase (quando serve)

Serve per avere accesso vero e annunci condivisi tra tutti i visitatori.

1. **Progetto Firebase.** Su https://console.firebase.google.com crea un progetto e aggiungi un'**app web** con Firebase Hosting. Attiva **Firestore** (modalità produzione, area `eur3`) e, in **Authentication**, i metodi Google ed Email/password. Basta il piano gratuito.
2. **Deploy automatico.** In Google Cloud, IAM, crea un service account con i ruoli *Firebase Admin* e *Service Usage Consumer*, poi scarica la chiave JSON. In GitHub, Settings > Secrets and variables > Actions:
   - secret `FIREBASE_SERVICE_ACCOUNT`: il contenuto del file JSON
   - variable `FIREBASE_PROJECT_ID`: l'ID del progetto
3. **Pubblica.** Ogni commit su `main` esegue i test, prova le regole di sicurezza e pubblica sito e regole. La prima volta puoi lanciarlo da Actions > Test e deploy > Run workflow.
4. **AI (facoltativa).** In Firebase, AI Services > AI Logic, attiva la Gemini Developer API e App Check con reCAPTCHA Enterprise. Poi in `public/js/config.js` metti `aiEnabled: true` e la chiave pubblica in `recaptchaSiteKey`. Senza AI la ricerca usa il lettore integrato; la lettura delle foto di un annuncio resta spenta.

## Dove sta cosa

| Percorso | Contenuto |
|---|---|
| `public/js/data/versions.js` | Schede tecniche per versione, problemi ricorrenti, segnali |
| `public/js/data/listings.js` | Auto dimostrative |
| `public/js/lib/search.js` | Ricerca in linguaggio naturale e filtri |
| `public/js/lib/adreader.js` | Lettura di annunci esterni |
| `public/js/lib/analysis.js`, `valuation.js`, `forecast.js` | Report tecnico, economico, previsione |
| `public/js/lib/store.js` | Dati: Firebase oppure demo |
| `firestore.rules` | Regole di sicurezza |
| `scripts/fetch-photos.mjs` | Foto da Wikimedia Commons, con autore e licenza |

## Che cosa è dimostrativo

- Auto, venditori, esemplari simili, segnali di domanda, costi e rarità sono inventati. `showDemoListings: false` in `config.js` nasconde le auto demo.
- Gli acquisti sono simulati. Con un vero fornitore di pagamenti gli acquisti vanno creati solo lato server e va tolta la regola `purchases` da `firestore.rules`. Oggi i report si calcolano nel browser: con i pagamenti veri il calcolo va spostato in una Cloud Function.
- La previsione non è validata. Il primo passo è il test storico 2019-2025 contro la regola semplice.
- Le foto degli annunci stanno in Firestore, ridimensionate, così basta il piano gratuito. Con molti annunci conviene passare a Cloud Storage.
