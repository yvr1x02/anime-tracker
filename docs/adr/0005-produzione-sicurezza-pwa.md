# ADR-0005 — Produzione: header di sicurezza, PWA e CI

**Stato:** accettato
**Data:** 2026-12-16

## Contesto

Dopo la v1 (M0–M8) l'app deve essere pronta per la produzione (richiesta del 2026-12-16): oggi non ha una politica di sicurezza dei contenuti, non si installa sul telefono e nessun controllo automatico gira sulle pull request.

## Decisione

### Header di sicurezza (`next.config.ts`, su ogni risposta)

| Header | Valore | Perché |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'`; dati solo da `graphql.anilist.co`; immagini solo da `s4.anilist.co` e `data:`; frame solo per i trailer (YouTube senza cookie, Dailymotion), niente plugin né `<base>` esterni; form solo verso l'app e `anilist.co` | Riduce i danni di un'eventuale iniezione: un attacco non può mandare dati altrove né mettere la pagina in un frame |
| `Strict-Transport-Security` | 2 anni, sottodomini, `preload` | Solo HTTPS dopo la prima visita |
| `X-Content-Type-Options` | `nosniff` | |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Gli indirizzi completi (filtri, ricerche) non escono dall'app |
| `Permissions-Policy` | camera, microfono, posizione spenti | L'app non li usa |
| `Cross-Origin-Opener-Policy` | `same-origin` | |

`X-Powered-By` è tolto.

**Frame per i trailer** (M11, 2026-12-16): `frame-src` ammette solo `https://www.youtube-nocookie.com` e `https://www.dailymotion.com`, per il trailer del Dettaglio, che si carica solo dopo il clic. Prima era `'none'`.

**Script con `'unsafe-inline'`.** Next.js inserisce script in linea per avviare la pagina. L'alternativa è un nonce per ogni risposta, che però rende dinamica ogni pagina: le pagine non sarebbero più servite dalla cache condivisa di ADR-0003 e ogni visita costerebbe richieste ad AniList. Il rischio resta basso: React esegue l'escape di tutto il testo, e la sola parte di HTML che arriva da AniList (la trama) passa da `descriptionToParagraphs`, che produce testo e non HTML. Da rivedere se Next.js offrirà hash degli script per le pagine statiche.

**Finto AniList nei test.** Gli header si calcolano alla build. Quando `ANILIST_API_URL` punta al finto AniList (solo in locale: su Vercel la build si ferma, ADR-0004), la sua origine si aggiunge a `img-src`, per le copertine della vetrina degli screenshot.

`e2e/production.spec.ts` controlla gli header e che la politica non blocchi nulla sulle pagine principali (nessun errore "Content Security Policy" nella console).

### App installabile (PWA)

`src/app/manifest.ts` con nome, colori di DESIGN (`bg`) e icone 192, 512 e 512 *maskable* in `public/icons/`; `src/app/icon.svg` come favicon e `src/app/apple-icon.png` per iPhone. L'icona (play rosa e arco ciano su `bg`) è provvisoria: si rivede con la nuova direzione visiva di M10. Niente service worker: servirebbe solo per l'uso offline, che vorrebbe dire conservare dati di AniList nel browser (vietato da ADR-0004).

### CI

`.github/workflows/ci.yml` su ogni push su `main` e ogni pull request: lint, tipi, test unitari, build ed end-to-end sul finto AniList. Nessun segreto: i test non toccano mai il vero AniList. Con un errore, il rapporto di Playwright resta scaricabile per 7 giorni.

### Fuori

- **`sitemap.xml`:** non serve, perché `robots.txt` chiede ai crawler di non entrare (ADR-0003).
- **Licenza:** la sceglie l'utente.
- **Monitoraggio degli errori e analytics:** esclusi, l'app non raccoglie dati degli utenti (CLAUDE.md).
