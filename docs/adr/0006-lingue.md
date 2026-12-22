# ADR-0006 — Lingue: italiano e inglese

**Stato:** accettato
**Data:** 2026-12-17

## Contesto

M12 (piano approvato il 2026-12-17) porta l'interfaccia in due lingue: italiano e inglese, solo queste (decisione del 2026-12-16). Le pagine restano in cache per tutti (ADR-0003), la lista resta su AniList (ADR-0004) e gli indirizzi italiani di oggi non devono cambiare: sono già condivisi e indicizzati.

## Decisione

### Indirizzi

- **Italiano agli indirizzi di sempre** (`/lista`, `/anime/21`), **inglese sotto `/en` con indirizzi inglesi** (`/en/my-list`, `/en/anime/21`, `/en/person/601`). La tabella dei primi segmenti è una sola, `src/i18n/paths.ts`: la usano i link (`localePath`), il selettore (`parsePath`) e il proxy (`src/i18n/routing.ts`), così link e pagine non possono divergere.
- Le pagine stanno in `src/app/[locale]/`, con le cartelle italiane: il proxy di next-intl (`src/proxy.ts`) riscrive gli indirizzi inglesi su quelle. `/en/lista` porta a `/en/my-list`, `/it/lista` a `/lista`; un indirizzo che non è una pagina, in tutte e due le lingue, dà la pagina 404 della sua lingua.
- **La lingua la dice solo l'indirizzo.** Niente scelta automatica dalla lingua del browser e niente cookie della lingua (`localeDetection: false`, `localeCookie: false`): ogni indirizzo dà sempre la stessa pagina, quindi la cache condivisa di ADR-0003 resta valida, e chi segue un link italiano vede l'italiano. Nell'header c'è il selettore IT/EN, che porta alla stessa pagina nell'altra lingua con la sua query (una ricerca, un filtro), con `hreflang` e `lang`.
- I nomi dei parametri (`?q=`, `?voto=`, `?giorno=`, `?da=`, `?esito=`, `?genere=`…) restano quelli di oggi in tutte e due le lingue: sono interni all'app e i link già condivisi continuano a funzionare.
- Login e logout tornano nella lingua di partenza: l'indirizzo di ritorno (`?da=`) è quello del browser, e le API ricavano la lingua da lì.

### Testi

- Libreria: **next-intl** (versione fissata), con i testi in `messages/it.json` e `messages/en.json`. Le pagine sono componenti server e chiamano `setRequestLocale`, così restano statiche o in ISR come prima.
- Le funzioni pure di `src/lib` non contengono testi: ricevono `t` (e la lingua per `Intl`) da chi le chiama (`src/i18n/translate.ts`); i test usano i file veri (`src/i18n/testing.ts`).
- `src/i18n/messages.test.ts` controlla che i due file abbiano le stesse chiavi e, per ogni chiave, gli stessi segnaposto e tag.
- Date, ore e numeri seguono la lingua (`it-IT`, `en-GB`): il formato del giorno prima del mese resta uguale nelle due lingue.
- La trama di AniList è in inglese: nelle pagine italiane ha `lang="en"` e la nota "(in inglese, da AniList)", in quelle inglesi né l'una né l'altro. I generi tradotti in italiano restano con i nomi di AniList in inglese.
- Il manifest della PWA resta in italiano: è uno solo per l'app.
- La pagina 404 è un componente client: lato server non ha la lingua tra i parametri, e leggerla dalla richiesta renderebbe dinamiche le pagine in cache che chiamano `notFound()`.

### Telefono

Con il selettore nell'header, sotto i 420 px resta solo il marchio (ユ) senza la scritta, che rimane per i lettori di schermo: la riga deve stare in 320 px (WCAG 1.4.10).

## Conseguenze

- Ogni nuova stringa entra in tutti e due i file nello stesso commit (CLAUDE.md, "Lingua").
- I test end-to-end e axe girano anche sulle pagine inglesi (`e2e/english.spec.ts`, `e2e/accessibility.spec.ts`).
- Una terza lingua vorrebbe dire un file in più e una riga nella tabella degli indirizzi; non è nel piano.
