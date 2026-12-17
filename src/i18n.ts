// All texts, English and Italian. g.* = glasses (measured in the tests: only
// glyphs of the glasses font, inside their box), p.* = phone.

export type Lang = 'en' | 'it';

const EN = {
  'g.title': 'NEXT RIDE',
  'g.live': '● live {t}',
  'g.timetable': '○ timetable {t}',
  'g.stale': '○ updated {t}',
  'g.offline': '! offline · {t}',
  'g.loading': 'loading…',
  'g.leave': 'LEAVE IN',
  'g.go': 'GO NOW',
  'g.now': 'now',
  'g.cancelled': 'cancelled',
  'g.walk': 'walk {n} min',
  'g.near': 'nearest · {d}',
  'g.home': 'home',
  'g.work': 'work',
  'g.nostops1': 'Add your stops in the phone app',
  'g.nostops2': 'or allow location for the nearest stop',
  'g.nodeps': 'No departures in the next hours',
  'g.nodeps.filter': 'No departures for your lines now',
  'g.noconn1': 'No connection',
  'g.noconn2': 'Trying again by itself…',
  'g.wait1': 'Getting departures…',
  'g.locating': 'Finding the nearest stop…',
  'g.nocatch': 'too late for these',
  'g.keys': '▲▼ stop · tap refresh · 2× exit',
  'g.src': 'Transitous',
  'p.tagline': 'Next departures and when to leave, right on your glasses.',
  'p.glasses.on': 'Glasses connected: the lens shows your stops.',
  'p.glasses.off': 'Browser preview (no glasses).',
  'p.stops': 'Your stops',
  'p.stops.empty': 'No stops yet. Search for the stops you use every day: home, work, school.',
  'p.search': 'Search a stop (e.g. Central Station)',
  'p.search.btn': 'Search',
  'p.search.none': 'No stop found. Try another name.',
  'p.search.err': 'Search unavailable: check the connection.',
  'p.add': 'Add',
  'p.nearby': 'Near you',
  'p.nearby.none': 'Location not available: add your stops by name.',
  'p.remove': 'Remove',
  'p.role': 'Commute',
  'p.role.none': '—',
  'p.role.home': 'Home stop (mornings first)',
  'p.role.work': 'Work stop (afternoons first)',
  'p.walk': 'Walk to the stop (min)',
  'p.lines': 'Only lines (e.g. 4, M1)',
  'p.direction': 'Only towards (e.g. Centre)',
  'p.location': 'Use my location for the nearest stop',
  'p.lang': 'Language',
  'p.auto': 'Automatic',
  'p.how': 'On the glasses',
  'p.how1': 'Open Next Ride: the stop you are at, or your commute stop, comes first.',
  'p.how2': 'LEAVE IN tells you when to walk out to catch the next ride, counting your walk.',
  'p.how3': 'Scroll the temple or ring for your other stops; tap to refresh; double tap to exit.',
  'p.how4': '● / • = live real-time data, ○ = timetable only, +3 = 3 minutes late, ! = service alert.',
  'p.data': 'Data, coverage and freshness',
  'p.data1': 'Departures come from Transitous, a free community service that collects open public transport data (GTFS and GTFS-RT) from hundreds of operators worldwide.',
  'p.data2': 'Coverage: most of Europe, North America and many other cities. Real-time delays and alerts only where the operator publishes them; elsewhere you see the timetable (○).',
  'p.data3': 'Freshness: updated every 60 seconds while the app is open. If the network drops, the last departures stay on screen with the time of the last update.',
  'p.data.link': 'Data sources and licences',
  'p.privacy': 'Privacy: no account, no tracking. Your stops stay on your phone. To find nearby stops and departures the app sends the stop or an approximate area to Transitous.',
  'p.err.screen': 'Cannot open the glasses screen: close and reopen the app.',
} as const;

export type TextKey = keyof typeof EN;
type Dict = Record<TextKey, string>;

const IT: Dict = {
  'g.title': 'NEXT RIDE',
  'g.live': '● in tempo reale {t}',
  'g.timetable': '○ orario {t}',
  'g.stale': '○ aggiornato {t}',
  'g.offline': '! offline · {t}',
  'g.loading': 'carico…',
  'g.leave': 'ESCI TRA',
  'g.go': 'ESCI ORA',
  'g.now': 'ora',
  'g.cancelled': 'soppressa',
  'g.walk': 'a piedi {n} min',
  'g.near': 'più vicina · {d}',
  'g.home': 'casa',
  'g.work': 'lavoro',
  'g.nostops1': 'Aggiungi le tue fermate dal telefono',
  'g.nostops2': 'o attiva la posizione per la più vicina',
  'g.nodeps': 'Nessuna partenza nelle prossime ore',
  'g.nodeps.filter': 'Nessuna partenza delle tue linee ora',
  'g.noconn1': 'Nessuna connessione',
  'g.noconn2': 'Riprovo da solo…',
  'g.wait1': 'Cerco le partenze…',
  'g.locating': 'Cerco la fermata più vicina…',
  'g.nocatch': 'troppo tardi per queste',
  'g.keys': '▲▼ fermata · tocco aggiorna · 2× esci',
  'g.src': 'Transitous',
  'p.tagline': 'Le prossime partenze e quando uscire, sugli occhiali.',
  'p.glasses.on': 'Occhiali collegati: la lente mostra le tue fermate.',
  'p.glasses.off': 'Anteprima nel browser (senza occhiali).',
  'p.stops': 'Le tue fermate',
  'p.stops.empty': 'Nessuna fermata. Cerca quelle che usi ogni giorno: casa, lavoro, scuola.',
  'p.search': 'Cerca una fermata (es. Stazione Centrale)',
  'p.search.btn': 'Cerca',
  'p.search.none': 'Nessuna fermata trovata. Prova un altro nome.',
  'p.search.err': 'Ricerca non disponibile: controlla la connessione.',
  'p.add': 'Aggiungi',
  'p.nearby': 'Vicino a te',
  'p.nearby.none': 'Posizione non disponibile: aggiungi le fermate per nome.',
  'p.remove': 'Togli',
  'p.role': 'Tragitto',
  'p.role.none': '—',
  'p.role.home': 'Fermata di casa (prima al mattino)',
  'p.role.work': 'Fermata del lavoro (prima al pomeriggio)',
  'p.walk': 'A piedi fino alla fermata (min)',
  'p.lines': 'Solo le linee (es. 4, M1)',
  'p.direction': 'Solo verso (es. Centro)',
  'p.location': 'Usa la mia posizione per la fermata più vicina',
  'p.lang': 'Lingua',
  'p.auto': 'Automatica',
  'p.how': 'Sugli occhiali',
  'p.how1': 'Apri Next Ride: prima la fermata dove sei, o quella del tuo tragitto.',
  'p.how2': 'ESCI TRA ti dice quando uscire per prendere il prossimo mezzo, contando il tratto a piedi.',
  'p.how3': 'Scorri sulla stanghetta o sull\'anello per le altre fermate; tocco = aggiorna; doppio tocco = esci.',
  'p.how4': '● / • = dati in tempo reale, ○ = solo orario, +3 = 3 minuti di ritardo, ! = avviso di servizio.',
  'p.data': 'Dati, copertura e aggiornamento',
  'p.data1': 'Le partenze arrivano da Transitous, servizio gratuito e comunitario che raccoglie i dati aperti del trasporto pubblico (GTFS e GTFS-RT) di centinaia di aziende nel mondo.',
  'p.data2': 'Copertura: gran parte dell\'Europa, del Nord America e molte altre città. Ritardi e avvisi in tempo reale solo dove l\'azienda li pubblica; altrove vedi l\'orario (○).',
  'p.data3': 'Aggiornamento: ogni 60 secondi mentre l\'app è aperta. Se la rete cade, restano le ultime partenze con l\'ora dell\'ultimo aggiornamento.',
  'p.data.link': 'Fonti dei dati e licenze',
  'p.privacy': 'Privacy: nessun account, nessun tracciamento. Le tue fermate restano sul telefono. Per trovare fermate vicine e partenze l\'app invia a Transitous la fermata o una zona approssimativa.',
  'p.err.screen': 'Non riesco ad aprire lo schermo degli occhiali: chiudi e riapri l\'app.',
};

const DICTS: Record<Lang, Dict> = { en: EN, it: IT };
let lang: Lang = 'en';
let locale = 'en-GB';

export function setLang(l: Lang, loc?: string) {
  lang = l;
  if (loc) locale = loc;
}
export const getLang = () => lang;
export const getLocale = () => locale;

export function pickLang(loc: string | null | undefined): Lang {
  return (loc ?? '').toLowerCase().startsWith('it') ? 'it' : 'en';
}

export function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  return DICTS[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

export const allKeys = Object.keys(EN) as TextKey[];
export const dict = (l: Lang) => DICTS[l];
