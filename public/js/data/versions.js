// Schede tecniche riutilizzabili: una per versione (sezione 5 del progetto).
// Costi, rarità, valori base e segnali sono DIMOSTRATIVI e vanno sostituiti con dati reali.

// Problemi ricorrenti. [nome, ogni km, ogni anni, costo €, cosa guardare in visita, parole chiave]
export const ISSUES = {
  pompa: ["Pompa dell'acqua", 100000, 10, 350, "Cerca tracce di liquido vicino alla pompa e ascolta fischi al minimo.", /pompa (dell'? ?)?acqua/i],
  raffreddamento: ['Raffreddamento', 120000, 12, 400, 'A motore caldo la temperatura deve restare stabile. Guarda vaschetta, manicotti e radiatore.', /raffreddamento|radiatore|termostato|manicott/i],
  guarnizioni: ['Guarnizioni motore', 130000, 15, 300, "Controlla con una torcia se c'è olio attorno al coperchio valvole e sotto il motore.", /guarnizion|perdite? d'olio/i],
  fasatura: ['Fasatura motore', 140000, 18, 500, 'Avvia a freddo: rumori metallici nei primi secondi o un minimo irregolare vanno approfonditi.', /fasatura|vanos|variator/i],
  frizione: ['Frizione', 130000, 20, 650, 'In terza, a bassi giri, accelera a fondo: se i giri salgono ma la velocità no, la frizione slitta.', /frizione/i],
  sospensioni: ['Sospensioni', 100000, 12, 450, 'Su strada sconnessa ascolta colpi secchi. Controlla il consumo irregolare delle gomme.', /sospension|ammortizzator|braccett|assetto/i],
  cinghia: ['Cinghia di distribuzione', 90000, 6, 550, 'Chiedi data e chilometri dell’ultima sostituzione e la fattura. Senza prova, considerala da fare.', /(cinghia|kit).{0,20}distribuzione|distribuzione (fatta|nuova|sostituita|rifatta)/i],
  catena: ['Catena di distribuzione', 150000, 18, 900, 'Ascolta un ticchettio metallico all’avviamento a freddo.', /catena/i],
  ruggine: ['Corrosione della scocca', 0, 15, 1200, 'Controlla sottoporta, passaruota, fondo e attacchi delle sospensioni con una calamita.', /ruggine|lamierati|carrozzeria (rifatta|restaurata)|fondo/i],
  freni: ['Impianto frenante', 60000, 8, 400, 'L’auto deve frenare dritta. Guarda dischi, tubi flessibili e perdite dalle pinze.', /fren[oi]|pastiglie|dischi|pinze/i],
  carburatore: ['Carburatore e accensione', 40000, 6, 220, 'Avviamento a freddo e minimo devono essere regolari, senza strappi in ripresa.', /carburator|accensione|puntine|spinterogeno/i],
  elettrico: ['Impianto elettrico', 0, 20, 300, 'Prova luci, strumenti, alzacristalli e ventola uno per uno.', /impianto elettrico|alternatore|cablagg/i],
  cambio: ['Sincronizzatori del cambio', 150000, 25, 900, 'Scala in seconda e in terza a caldo: non deve grattare.', /sincronizzator|cambio (revisionato|rifatto)/i],
  turbo: ['Turbina', 130000, 18, 950, 'Fumo azzurro in rilascio o fischi forti indicano usura.', /turbina|turbocompressore/i],
  differenziale: ['Differenziale', 120000, 18, 1300, 'Curve strette in piena accelerazione: niente rumori o vibrazioni.', /differenziale|\bq2\b/i],
  capote: ['Capote e guarnizioni', 0, 12, 700, 'Aprila e chiudila tu. Cerca strappi, cuciture cedute e umidità sotto i tappeti.', /capote|cappotta/i],
  testata: ['Testata e guarnizione testata', 120000, 20, 1100, 'Emulsione chiara sotto il tappo dell’olio è un segnale da non ignorare.', /testata/i],
  silentblock: ['Supporti e silent block', 110000, 14, 280, 'Vibrazioni al minimo e colpi nei cambi di marcia.', /silent ?block|supporti motore|boccole/i],
  elettronica: ['Elettronica e spie', 0, 10, 250, 'All’accensione tutte le spie devono illuminarsi e poi spegnersi. Porta un lettore OBD.', /centralina|diagnosi|sensor/i],
  interni: ['Interni e rivestimenti', 0, 20, 500, 'Sedili, cielo e plancia: i ricambi giusti possono essere difficili da trovare.', /intern[io] (rifatt|restaurat|nuov)|selleria|tappezzeria/i],
  haldex: ['Trazione integrale', 60000, 4, 300, 'Chiedi quando è stato cambiato l’olio della trazione integrale.', /haldex|trazione integrale|ripartitore/i],
  tagliando: ['Tagliando olio e filtri', 15000, 1, 180, 'Confronta il timbro sul libretto con i chilometri attuali.', /tagliand|cambio olio/i]
};

const V = (id, brand, model, gen, name, body, art, cc, cyl, cv, fuel, drive, years, trims, rarity, base, refKm, signals, own, issues, note, photo) =>
  ({ id, brand, model, gen, name, body, art, engine: { cc, cyl, cv, fuel }, drive, years, trims, rarity, base, refKm,
     signals: { prezzi: signals[0], ricerche: signals[1], discussioni: signals[2], social: signals[3], offerta: signals[4], tempo: signals[5] },
     own: { bollo: own[0], assicurazione: own[1], manutenzione: own[2] }, issues, note, photo, gearbox: 'Manuale' });

// segnali: variazione % a 12 mesi di [prezzi, ricerche, discussioni positive, social, esemplari disponibili, tempo di vendita]
export const VERSIONS = [
  V('bmw-325i-e46','BMW','Serie 3','E46','325i','Berlina','sedan',2494,6,192,'Benzina','Posteriore',[2000,2005],['Attiva','Eletta','Futura'],.5,10090,150000,[2,45,60,35,-18,-25],[380,420,900],
    ['pompa','raffreddamento',['guarnizioni',300],['fasatura',500],'frizione',['sospensioni',450]],'Sei cilindri in linea aspirato e trazione posteriore: la E46 più equilibrata prima della M3.','BMW 3 Series (E46)'),
  V('bmw-118i-e87','BMW','Serie 1','E87','118i','5 porte','hatchM',1995,4,129,'Benzina','Posteriore',[2004,2007],['Attiva','Eletta','Futura'],.1,4600,140000,[-6,-4,2,-3,6,8],[250,380,550],
    [['catena',1200],'pompa','sospensioni','frizione','elettronica'],'La più diffusa della gamma: ottima da usare, poco ricercata dai collezionisti.','BMW 1 Series (E87)'),
  V('bmw-130i-e87','BMW','Serie 1','E87','130i','5 porte','hatchM',2996,6,265,'Benzina','Posteriore',[2005,2011],['Attiva','Futura','M Sport'],.72,13200,120000,[4,38,42,30,-15,-18],[640,520,950],
    [['pompa',600],'raffreddamento',['fasatura',700],'frizione','sospensioni','guarnizioni'],'Tre litri sei cilindri in una compatta a trazione posteriore: una ricetta non più ripetuta in questa forma.','BMW 1 Series (E87)'),
  V('fiat-500-l','Fiat','500','Nuova 500 (110)','500 L','2 porte','city',499,2,18,'Benzina','Posteriore',[1968,1972],['Lusso'],.4,8900,60000,[1,8,12,18,-4,-6],[30,150,350],
    ['ruggine','carburatore','freni','elettrico','interni','sospensioni'],'La versione Lusso, riconoscibile dai tubolari aggiuntivi sui paraurti e dagli interni più curati.','Fiat 500'),
  V('abarth-695-tf','Abarth','500','312','695 Tributo Ferrari','3 porte','cityM',1368,4,180,'Benzina','Anteriore',[2010,2012],['Tributo Ferrari'],.88,24300,45000,[3,14,20,22,-9,-7],[350,600,700],
    ['turbo','frizione','elettronica','sospensioni','cinghia','freni'],'Serie limitata con cambio elettroattuato: attenzione a verificare la numerazione dell’esemplare.','Abarth 500'),
  V('opel-adam-s','Opel','Adam','M13','1.4 Turbo S','3 porte','cityM',1364,4,150,'Benzina','Anteriore',[2014,2019],['S'],.6,10100,60000,[-3,16,14,9,-8,-5],[290,480,450],
    ['turbo','elettronica','frizione','sospensioni','tagliando'],'La Adam sportiva, uscita di produzione nel 2019 senza un’erede diretta.','Opel Adam'),
  V('vw-golf-gti-mk2','Volkswagen','Golf','Mk2','GTI 8V','3 porte','hatch',1781,4,112,'Benzina','Anteriore',[1984,1991],['GTI'],.5,13800,160000,[6,12,15,14,-10,-8],[60,200,600],
    ['cinghia','ruggine','silentblock','freni','cambio','interni'],'L’erede della prima GTI. Gli esemplari rimasti di serie sono sempre meno.','Volkswagen Golf Mk2'),
  V('vw-golf-r32-mk4','Volkswagen','Golf','Mk4','R32','3 porte','hatchM',3189,6,241,'Benzina','Integrale',[2002,2004],['R32'],.76,20300,130000,[5,28,30,34,-14,-12],[560,520,1000],
    [['catena',1800],'haldex','frizione','raffreddamento','sospensioni','elettronica'],'VR6 da 3,2 litri e trazione integrale nella carrozzeria della Mk4.','Volkswagen Golf Mk4'),
  V('alfa-147-gta','Alfa Romeo','147','937','GTA 3.2 V6','3 porte','hatchM',3179,6,250,'Benzina','Anteriore',[2002,2005],['GTA'],.82,19800,100000,[7,32,40,38,-20,-15],[590,520,1100],
    ['cinghia',['differenziale',1300],'frizione','sospensioni','raffreddamento','ruggine'],'Il V6 “Busso” su una compatta. Molti esemplari hanno già ricevuto un differenziale autobloccante.','Alfa Romeo 147'),
  V('alfa-75-ts','Alfa Romeo','75','162B','2.0 Twin Spark','Berlina','sedan80',1962,4,148,'Benzina','Posteriore',[1987,1992],['Twin Spark'],.55,12900,120000,[5,18,24,16,-12,-10],[60,200,700],
    ['catena','ruggine','cambio','sospensioni','elettrico','freni'],'Trazione posteriore e cambio al retrotreno: l’ultima berlina Alfa progettata prima di Fiat.','Alfa Romeo 75'),
  V('alfa-spider-s4','Alfa Romeo','Spider','Serie 4','2.0 i.e.','Cabrio','spider',1962,4,120,'Benzina','Posteriore',[1990,1993],['Quarta serie'],.48,16700,90000,[3,10,14,20,-6,-4],[60,200,650],
    ['ruggine','capote','catena','freni','cambio','guarnizioni'],'L’ultima evoluzione della spider nata nel 1966, con iniezione e linee ripulite.','Alfa Romeo Spider'),
  V('lancia-delta-16v','Lancia','Delta','831','HF Integrale 16V','5 porte','hatch',1995,4,200,'Benzina','Integrale',[1989,1991],['HF Integrale'],.8,48500,95000,[4,6,8,12,-5,2],[60,350,2200],
    ['cinghia','turbo','ruggine','haldex','testata','elettrico'],'Figlia dei rally. Qui originalità e documenti pesano sul prezzo più dei chilometri.','Lancia Delta'),
  V('mazda-mx5-na','Mazda','MX-5','NA','1.6','Cabrio','spider',1598,4,115,'Benzina','Posteriore',[1989,1997],['Base','Limited'],.35,8900,120000,[4,20,26,24,-11,-14],[60,200,450],
    ['ruggine','cinghia','capote','raffreddamento','frizione','sospensioni'],'La porta d’ingresso più semplice alle spider: affidabile e con ricambi facili da trovare.','Mazda MX-5 (NA)'),
  V('porsche-944','Porsche','944','Serie 1','2.5','Coupé','coupe',2479,4,163,'Benzina','Posteriore',[1982,1988],['Base'],.45,17000,150000,[3,15,18,10,-7,-6],[60,300,1400],
    [['cinghia',950],['frizione',1800],'raffreddamento','silentblock','elettrico','guarnizioni'],'Transaxle e pesi bilanciati. Cinghie e frizione sono le due voci che decidono l’affare.','Porsche 944'),
  V('mercedes-190e-23-16','Mercedes-Benz','190','W201','190 E 2.3-16','Berlina','sedan80',2299,4,185,'Benzina','Posteriore',[1984,1988],['16V'],.74,26500,170000,[4,22,25,28,-13,-9],[60,300,1500],
    ['catena','testata','sospensioni','cambio','interni','ruggine'],'Testata sviluppata con Cosworth e cambio dalla prima in basso.','Mercedes-Benz 190 E 2.3-16'),
  V('peugeot-205-gti-19','Peugeot','205','Serie 2','GTI 1.9','3 porte','hatch',1905,4,130,'Benzina','Anteriore',[1986,1994],['GTI'],.52,14200,130000,[8,14,16,18,-12,-8],[60,200,650],
    ['cinghia','sospensioni','silentblock','interni','raffreddamento','freni'],'Leggera e vivace. L’assale posteriore è il controllo che conta di più.','Peugeot 205'),
  V('fiat-coupe-20vt','Fiat','Coupé','175','2.0 20V Turbo','Coupé','coupe',1998,5,220,'Benzina','Anteriore',[1996,2000],['Turbo','Turbo Plus'],.62,12300,120000,[5,30,36,26,-16,-20],[480,350,1000],
    [['cinghia',900],'turbo','frizione','raffreddamento','elettrico','sospensioni'],'Cinque cilindri turbo e disegno fuori dal coro: molti segnali d’interesse, prezzi ancora fermi.','Fiat Coupé'),
  V('citroen-2cv6','Citroën','2CV','Serie 6','2CV6 Special','4 porte','bubble',602,2,29,'Benzina','Anteriore',[1979,1990],['Special','Club','Charleston'],.3,10100,80000,[2,3,6,11,-2,1],[30,150,350],
    ['ruggine','carburatore','freni','capote','elettrico','sospensioni'],'Il telaio è il punto decisivo: su molte auto è già stato sostituito.','Citroën 2CV'),
  V('fiat-panda-100hp','Fiat','Panda','169','100 HP','5 porte','cityM',1368,4,100,'Benzina','Anteriore',[2006,2010],['100 HP'],.58,5000,110000,[6,34,38,29,-17,-19],[190,300,400],
    ['cinghia','sospensioni','frizione','elettronica','freni'],'Piccola, leggera, sei marce: sta passando da usata economica a oggetto cercato.','Fiat Panda'),
  V('renault-clio-williams','Renault','Clio','Prima serie','Williams','3 porte','hatch',1998,4,147,'Benzina','Anteriore',[1993,1995],['Williams 1','Williams 2'],.8,22300,130000,[7,17,21,19,-14,-9],[60,250,800],
    ['cinghia','cambio','sospensioni','silentblock','ruggine','interni'],'Cerchi oro e due litri 16 valvole. Diffusi i falsi: verifica telaio e dotazioni.','Renault Clio Williams'),
  V('rover-mini-cooper','Rover','Mini','Mk VI','Cooper 1.3','2 porte','city',1275,4,63,'Benzina','Anteriore',[1991,1996],['Cooper'],.42,11000,75000,[1,-2,4,7,3,5],[60,200,500],
    ['ruggine','raffreddamento','cambio','sospensioni','freni','elettrico'],'Il ritorno del nome Cooper sulla Mini originale. Prezzi stabili, offerta in lieve aumento.','Mini'),
  V('lancia-fulvia-coupe','Lancia','Fulvia','Seconda serie','Coupé 1.3 S','Coupé','coupe60',1298,4,90,'Benzina','Anteriore',[1970,1976],['1.3 S','Montecarlo'],.55,15400,85000,[2,9,11,13,-5,-3],[30,200,800],
    ['ruggine','carburatore','testata','freni','elettrico','interni'],'V4 stretto e finiture curate. La lamiera costa più della meccanica: guarda prima quella.','Lancia Fulvia')
];
export const versionById = Object.fromEntries(VERSIONS.map(v => [v.id, v]));
export const versionName = v => `${v.brand} ${v.model === '500' && v.name.startsWith('500') ? '' : v.model + ' '}${v.name}`.replace(/190 190/, '190').replace(/2CV 2CV6/, '2CV6');

// Problemi della versione in forma di oggetti pronti all'uso.
const GENERIC = ['tagliando', 'freni', 'sospensioni', 'frizione', 'ruggine', 'elettrico'];
export function issuesOf(version) {
  return (version?.issues || GENERIC).map(x => {
    const [id, cost] = Array.isArray(x) ? x : [x];
    const [name, km, years, def, check, re] = ISSUES[id];
    return { id, name, km, years, cost: cost ?? def, check, re };
  });
}
