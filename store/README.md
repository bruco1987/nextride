# Next Ride — materiali per lo store Even Hub

| Campo | Valore |
|---|---|
| package_id | `com.yessey.nextride` |
| Nome (max 20) | **Next Ride** |
| Versione | 0.1.0 |
| Tagline (max 50) | Next departures and when to leave, on your lens (47) |
| Categoria challenge | Daily Utility → **Transit** |
| Categoria store | Utilities / Travel |
| Icona | `store/icon-24.png` (= `assets/icon.png`, 24×24, solo pixel #F4F4F4 a blocchi 2×2) |
| Schermate EN | `store/screenshots-en/` (4 × 576×288, fondo TRASPARENTE verificato) |
| Schermate IT | `store/screenshots-it/` (4 × 576×288, fondo TRASPARENTE verificato) |
| Permessi | network (whitelist https://api.transitous.org), location (facoltativa) |
| Backend | nessuno nostro: solo l'API pubblica Transitous (dominio da dichiarare: api.transitous.org) |
| Chiavi API | nessuna |

Schermate (simulatore ufficiale, dati reali registrati a Parigi il 17/12/2026, modalità `?demo=paris`):
1. `1-leave-in`: fermata dove sei, LEAVE IN 3 min, ritardi e avviso di servizio
2. `2-commute-work`: fermata del lavoro filtrata sulla linea 1
3. `3-nearest-stop`: fermata più vicina dalla posizione (150 m)
4. `4-offline-cache`: senza rete restano le ultime partenze con l'ora dell'aggiornamento

## Description (EN)

Next Ride puts your next bus, tram, metro or train in front of your eyes, so you can walk to the stop with your head up.

Open it from the glasses menu and it starts by itself: the stop you are at (or your commute stop) comes first, with the next departures, real-time delays and a big LEAVE IN countdown that already counts your walk to the stop. GO NOW means: walk out now.

- Nearest stop from your phone's location, or your own stops picked by name.
- Commute: mark a home stop and a work stop; mornings show home first, afternoons work first.
- Filter by line and direction, set your walking time.
- Real-time delays (+3), cancellations and service alerts where the operator publishes them.
- Works offline: the last departures stay on screen with the time of the last update.
- Scroll on the temple or ring = next stop, tap = refresh, double tap = exit.
- English and Italian, local time and distance units.

Data, coverage and freshness: departures come from Transitous (transitous.org), a free community service built on open GTFS / GTFS-RT data from hundreds of operators. Coverage is worldwide but uneven: most of Europe, North America and many other cities. Real-time data only where the operator provides it; otherwise the timetable is shown and marked with ○. Data is refreshed every 60 seconds while the app is open; the time of the last update is always shown. Sources and licences: transitous.org/sources. Map data © OpenStreetMap contributors.

Privacy: no account, no ads, no tracking. Your stops stay on your phone. Only the stop you look at, or an approximate area around you when location is on, is sent to Transitous to get departures.

## Descrizione (IT)

Next Ride mette davanti ai tuoi occhi il prossimo bus, tram, metro o treno, così vai alla fermata a testa alta.

Si apre dal menu degli occhiali e parte da solo: prima la fermata dove sei (o quella del tuo tragitto), con le prossime partenze, i ritardi in tempo reale e un grande conto alla rovescia ESCI TRA che conta già il tratto a piedi fino alla fermata. ESCI ORA vuol dire: esci adesso.

- Fermata più vicina dalla posizione del telefono, o le tue fermate scelte per nome.
- Tragitto: segna la fermata di casa e quella del lavoro; al mattino prima casa, al pomeriggio prima lavoro.
- Filtro per linea e direzione, tempo a piedi personalizzato.
- Ritardi in tempo reale (+3), soppressioni e avvisi di servizio dove l'azienda li pubblica.
- Funziona anche offline: restano le ultime partenze con l'ora dell'ultimo aggiornamento.
- Scorri sulla stanghetta o sull'anello = fermata successiva, tocco = aggiorna, doppio tocco = esci.
- Italiano e inglese, ora e unità di misura locali.

Dati, copertura e aggiornamento: le partenze arrivano da Transitous (transitous.org), servizio comunitario gratuito basato sui dati aperti GTFS / GTFS-RT di centinaia di aziende. Copertura mondiale ma non uniforme: gran parte dell'Europa, Nord America e molte altre città. Tempo reale solo dove l'azienda lo fornisce; altrimenti si vede l'orario, segnato con ○. Aggiornamento ogni 60 secondi con l'app aperta; l'ora dell'ultimo aggiornamento è sempre visibile. Fonti e licenze: transitous.org/sources. Dati mappa © OpenStreetMap contributors.

Privacy: nessun account, nessuna pubblicità, nessun tracciamento. Le fermate restano sul telefono. A Transitous arriva solo la fermata che guardi o, con la posizione attiva, una zona approssimativa intorno a te.

## Data source / freshness / limits (testo richiesto dalla categoria Transit)

Data source: Transitous (https://transitous.org), free community-run MOTIS 2 API at https://api.transitous.org, built on open GTFS and GTFS-RT feeds from hundreds of public transport operators (list and licences: https://transitous.org/sources/). Map data © OpenStreetMap contributors.
Locations covered: worldwide where operators publish open data; strongest in Europe (e.g. Italy, France, Germany, Switzerland, Netherlands, Nordics, Spain), North America and many other cities. Verified on 17/12/2026: Paris and Berlin with real-time data; Milan, Zurich, London rail and New York Metro-North timetable only.
Freshness: departures are requested when the app opens and every 60 seconds while it is in the foreground (tap = refresh). Real-time predictions, delays, cancellations and service alerts are shown only where the operator provides GTFS-RT; otherwise the scheduled timetable is shown and marked with ○. The lens always shows whether data is live (●), timetable (○), old (○ updated hh:mm) or offline (! offline · hh:mm, last cached departures).
Limits: no journey planning; coverage and accuracy depend on each operator's open data; nearest-stop search needs the phone's location permission (otherwise stops are added by name).

## Privacy

Vedi `store/PRIVACY.md`. In breve: nessun dato personale raccolto o conservato da Yessey; nessun account; fermate salvate solo sul telefono; a Transitous arrivano l'id della fermata o un riquadro approssimativo (~1 km) intorno alla posizione per trovare le fermate vicine. Nessun analytics.

## Changelog 0.1.0 (per i revisori, `evenhub upload -m`)

First release: next departures from the nearest or saved stops, LEAVE IN countdown including walking time, home/work commute ordering, line/direction filters, real-time delays and service alerts (Transitous, GTFS-RT where available), offline cache with last-update time, English + Italian.

## Note di prova per i revisori

Senza posizione e senza fermate la lente spiega di aggiungere una fermata dal telefono. Per provare subito: nella pagina dell'app sul telefono cercare "Gare de Lyon" o "Alexanderplatz" e premere Add.
