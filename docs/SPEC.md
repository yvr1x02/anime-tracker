# SPEC — Anime Tracker v1

**Stato:** approvata

## Obiettivo

Un client non ufficiale e complementare di AniList per seguire i propri anime, basato sulla sua API GraphQL. È un progetto-esercizio per il portfolio: conta la qualità dell'esecuzione, non il numero di funzioni.

## Ambito della v1

- **Solo anime.** I manga sono rimandati a una versione successiva.
- **Niente anime per adulti.** Tutte le richieste ad AniList li escludono (`isAdult: false`): non compaiono in Ricerca, Home e Calendario, e il loro Dettaglio risponde con la pagina 404.
- **Login con AniList, facoltativo.** La lista personale è quella dell'account AniList dell'utente: l'app la mostra e la modifica, senza conservarne copie (ADR-0004).

## Con e senza login

- **Senza login** Home, Ricerca, Dettaglio e Calendario funzionano per intero, tranne la sezione personale "Continua a guardare" della Home, che non compare.
  - Il pulsante "+" delle card spiega che serve l'accesso e porta al login.
  - Il filtro "solo la mia lista" del Calendario funziona in modalità demo, sulla lista pubblica del profilo demo, con l'avviso (decisione del 2026-11-20, prima era disattivato).
  - La mia lista, Statistiche e "Cosa guardo stasera?" sono in **modalità demo**: mostrano in sola lettura la lista pubblica di un profilo AniList dimostrativo, con l'avviso "Modalità demo: lista pubblica di {nome} su AniList, in sola lettura. Accedi con AniList per vedere e modificare la tua." I controlli di modifica non compaiono. Se il profilo demo non è disponibile, al posto della lista compare un messaggio.
- **Con login** si aggiungono, modificano e rimuovono le voci della propria lista AniList.
- **Uscita:** il logout chiude la sessione nell'app; la pagina spiega che l'accesso si può revocare anche dalle impostazioni dell'account AniList.

## Schermate

### 1. Home

Gli anime della stagione in corso, ordinati per popolarità. La stagione si calcola dalla data corrente: inverno gennaio–marzo, primavera aprile–giugno, estate luglio–settembre, autunno ottobre–dicembre.

Dalle card si può aggiungere un anime alla lista.

- **In onda ora** (M7): una striscia sotto l'header con gli episodi delle **prossime 24 ore**, al massimo 12, con titolo, numero dell'episodio e orario nel fuso del browser. Si calcola dalle settimane già in cache per il Calendario (ADR-0003); scorre da sola e si mette in pausa con un pulsante.

- **Continua a guardare** (solo per chi è collegato): gli anime della propria lista con episodi già usciti e non ancora visti, con quanti ne mancano ("Sei indietro di 2 episodi").
  - **Episodi usciti, secondo AniList:** per un anime concluso o cancellato, il numero totale di episodi; per un anime in corso, il numero del prossimo episodio in programma meno uno (`Media.nextAiringEpisode`), contando come uscito anche il prossimo se il suo orario è già passato. Se AniList non dà né il prossimo episodio né il totale, l'anime non compare.
  - **Episodi arretrati** = episodi usciti − episodi visti, quando sono più di zero.
  - **Quali anime:** quelli in "Sto guardando" e in "In rewatch" (con l'etichetta "Rewatch" sulla card), dall'ultima modifica, al massimo 6.
  - **La frase dipende dallo stato dell'anime:** in corso, "Sei indietro di N episodi"; concluso o cancellato, "Ti mancano N episodi"; al singolare per un episodio ("Sei indietro di 1 episodio", "Ti manca 1 episodio").
  - Se non ci sono arretrati, la sezione non compare.
  - **In pari con "+1" o dalla modifica della voce** (episodi fino agli arretrati, o "Completato"): la card sparisce, il focus passa al titolo della card successiva (o al titolo della sezione, se era l'ultima) e un annuncio per i lettori di schermo dice "Sei in pari con {titolo}". Se era l'ultima, la sezione resta con "Sei in pari: nessun episodio arretrato." fino alla visita successiva.
  - Se la card sparisce per un altro motivo (un altro stato, o la voce eliminata), il focus si sposta allo stesso modo e l'annuncio dice "{titolo} non è più in Continua a guardare"; dopo l'ultima, "Nessun altro anime da continuare."
  - Si calcola dalla lista già letta per la sessione (ADR-0004): nessuna richiesta in più ad AniList.
  - Senza login la sezione non compare.

### 2. Ricerca

Ricerca degli anime per titolo. Dalle card dei risultati si può aggiungere un anime alla lista.

- **Filtri** (M11): genere, formato, stato (in corso, concluso, non ancora uscito, in pausa, cancellato), anno e ordine (pertinenza, popolarità, punteggio, più recenti). Ogni scelta cerca subito; i filtri stanno nell'indirizzo (`genere`, `formato`, `stato`, `anno`, `ordine`), quindi una ricerca filtrata si condivide e resta tornando dal Dettaglio. Un valore non offerto dalla pagina si ignora. Senza titolo bastano i filtri, in ordine di popolarità ("Pertinenza" serve solo con un titolo). "Togli i filtri" li toglie tutti tranne l'ordine. Il genere per adulti non c'è. La riga dei risultati e il messaggio senza risultati nominano i filtri attivi. La ricerca rapida resta senza filtri.

- **Titoli cercabili:** giapponese traslitterato (romaji) e inglese, cioè i titoli che AniList fornisce.
- **Titoli italiani:** AniList non ha un campo per il titolo italiano. La ricerca lo trova quando coincide con il romaji o con l'inglese, o se compare tra i sinonimi. Verificato in M1 (2026-11-20) con tre ricerche reali: la ricerca considera i sinonimi, e "L'attacco dei giganti", "Ken il guerriero" e "Il mio vicino Totoro" trovano l'anime giusto come primo risultato. I sinonimi però li aggiungono gli utenti di AniList, quindi non tutti i titoli italiani ci sono.
- La pagina suggerisce di cercare in romaji o in inglese quando la ricerca non dà risultati.
- **Ricerca rapida** (M7, decisione del 2026-11-23): una finestra in sovrimpressione apribile da ogni pagina con ⌘K su Mac e Ctrl+K altrove, o dal pulsante "Cerca" dell'header.
  - I risultati arrivano mentre si scrive, con le regole della pagina (ADR-0003): al massimo 8, con copertina, titolo, formato e anno.
  - Le frecce scelgono un risultato, Invio apre il suo Dettaglio, Esc chiude la finestra e riporta il focus dove era. In fondo, "Tutti i risultati per «…»" porta alla pagina `/ricerca?q=`.
  - Per aggiungere un anime alla lista si usa la pagina dei risultati o il Dettaglio: dentro la finestra i risultati sono solo da aprire.
  - La pagina `/ricerca` resta, per i link condivisi (`?q=`) e per chi non usa JavaScript; "Ricerca" esce dalla navigazione dell'header, sostituita dal pulsante "Cerca". Su `/ricerca` la scorciatoia porta al campo della pagina.

### 3. Dettaglio

La scheda di un anime: copertina, titolo, trama, generi, studio, numero e durata degli episodi, stato di messa in onda, prossimo episodio in uscita. Da qui si aggiunge l'anime alla lista e se ne modifica la voce.

- **Trama:** quella di AniList, che è in inglese. Nelle pagine italiane il testo ha `lang="en"` e accanto al titolo della sezione compare "(in inglese, da AniList)"; nelle pagine inglesi né l'uno né l'altra. Gli spoiler segnati da AniList non si mostrano.
- **Prossimi episodi:** elenco dei prossimi episodi non ancora andati in onda (fino a 4), presi dal palinsesto di AniList, con numero, giorno e ora nel fuso del browser. Se non ci sono episodi in programma, la scheda lo dice.
- **Dove vederlo** (M11): nella colonna laterale, le piattaforme di streaming legali che AniList elenca (`externalLinks` di tipo `STREAMING`, non disattivati, solo indirizzi https), prima quelle in italiano, poi quelle senza lingua, poi le altre; ogni voce apre il sito in una nuova scheda. AniList non dice in quali paesi un sito ha l'anime: lo dice una nota. Senza piattaforme: "AniList non indica piattaforme di streaming per questo anime."
- **Trailer** (M11): se AniList ha un trailer su YouTube o Dailymotion, il pulsante "Guarda il trailer" apre il video nella pagina, sopra la trama. Il player si carica solo dopo il clic (YouTube da `youtube-nocookie.com`): prima nessuna richiesta parte verso il sito del video. "Chiudi il trailer" lo toglie e riporta il focus sul pulsante; "Apri su YouTube" porta alla pagina del video.
- **Personaggi e doppiatori** (M11): fino a 8 personaggi, prima i protagonisti, con il ruolo (Protagonista, Secondario, Comparsa) e il primo doppiatore giapponese; il nome del doppiatore porta alla sua pagina. Lo studio porta alla pagina dello studio. Personaggi senza nome non si mostrano; senza personaggi la sezione non compare.
- **Stessa premessa** (M11): in fondo alla pagina, fino a 6 anime con gli stessi temi principali. I temi sono i tag di AniList di questo anime con almeno il 60% di consenso, senza spoiler né tag per adulti, i 5 più condivisi. Si chiedono ad AniList gli anime con almeno uno dei primi 3, in ordine di popolarità, e restano quelli che hanno in comune almeno 2 temi (1 se l'anime ne ha uno solo), prima quelli che ne condividono di più. Ogni card dice "In comune:" e i tag, in inglese come su AniList. Se la richiesta fallisce o non resta niente, la sezione non compare: il Dettaglio si mostra lo stesso.

### 3b. Studio e doppiatori (M11)

Due pagine raggiungibili dal Dettaglio, con i dati di AniList (cache di un giorno, ADR-0003), "Torna indietro" e la data dei dati se sono vecchi.

- **Studio** (`/studio/[id]`): nome, se è uno studio d'animazione, e fino a 25 anime principali dello studio, dai più recenti, come card con il pulsante per la lista.
- **Doppiatore** (`/persona/[id]`): nome, nome giapponese e foto, e gli anime dei suoi ruoli, dai più recenti, ognuno una volta sola con "Voce di" e i personaggi.
- Come nel resto dell'app: solo anime (niente manga), mai anime per adulti. Un id inesistente o non numerico porta alla pagina 404.

### 4. La mia lista

Gli anime della lista AniList dell'utente, filtrabili per stato. Per ogni voce si modificano stato, episodi visti, voto e note; una voce si rimuove dopo una conferma. Senza login: modalità demo.

- **Filtro per voto** (da M6; in M7 il grafico esce da La mia lista e resta nelle Statistiche, decisione del 2026-11-23): con `/lista?voto=8` la lista mostra solo gli anime con voto da 8,0 a 8,9, insieme al filtro per stato. Ci si arriva da una barra della "Distribuzione dei voti" delle Statistiche.
  - Sopra i filtri per stato compare l'etichetta "Voto 8 ×", un pulsante che toglie il filtro; il focus passa al filtro per stato attivo e un annuncio dice "Filtro per voto tolto".
  - Un valore non valido di `?voto=` si ignora; ricaricare la pagina conserva il filtro.
- **Card che lascia la lista mostrata** (eliminata, o fuori dai filtri attivi dopo una modifica, compreso un "+1" sull'ultimo episodio che AniList fa diventare "Completato"): il focus passa alla card successiva o al titolo dell'elenco, con un annuncio per i lettori di schermo, come in "Continua a guardare" (decisione del 2026-11-23).

### 5. Calendario della settimana

- Mostra gli episodi in uscita nella settimana, con copertina, titolo, numero dell'episodio e orario.
- Di base mostra **tutti gli anime in onda** (tranne quelli per adulti); un filtro mostra **solo quelli della mia lista**: le voci in "Sto guardando", "In rewatch", "Da vedere" e "In pausa". Senza login il filtro usa la lista pubblica del profilo demo, con l'avviso della modalità demo.
- Si apre sulla **settimana corrente** e permette di andare **avanti** alle settimane successive, fino a **12 settimane** dopo quella corrente (oltre, AniList ha raramente orari). Non si va nelle settimane passate; dalle settimane future si torna a quella corrente.
- La settimana va dal lunedì alla domenica **nel fuso del browser**: un episodio sta nel giorno in cui esce per chi guarda.
- **Un giorno alla volta** (M7, decisione del 2026-11-23): in alto i 7 giorni della settimana, ognuno con il numero di episodi (che segue il filtro); sotto, gli episodi del giorno scelto. Si apre su oggi; nelle settimane successive sul lunedì.
- **Il giorno sta nell'indirizzo** (`/calendario?giorno=2026-11-25`), così si condivide; la settimana è quella che contiene quel giorno. I vecchi indirizzi `?settimana=` portano a `?giorno=` dello stesso lunedì. Un giorno non valido, di una settimana passata o oltre il tetto riporta a oggi.
- **Orari:** AniList fornisce l'orario di messa in onda in Giappone. L'app lo converte nel fuso del browser e lo indica come "messa in onda in Giappone", perché le piattaforme di streaming possono pubblicare l'episodio più tardi.
- **Layout:** lo stesso su telefono e desktop, adattato (DESIGN). Per oggi gli episodi già usciti sono attenuati e un segno "Adesso", senza animazioni, separa quelli usciti da quelli in arrivo. Fino a M6 erano 7 colonne su desktop e un elenco di giorni su telefono.
- **Settimane complete o niente:** una settimana si mostra solo se AniList l'ha data tutta. Se una parte manca (errore, limite di richieste, rete), si mostra l'ultima versione completa o il messaggio d'errore, mai una settimana a metà (ADR-0003).

### 6. Statistiche

Calcolate a partire dalla lista personale letta da AniList, con una sola richiesta (ADR-0004). Senza login: modalità demo.

- **Numeri chiave:** anime per stato, episodi visti, ore guardate (episodi visti × durata di un episodio), voto medio.
  - Gli anime senza durata su AniList non entrano nelle ore, e la pagina dice quanti sono.
  - Il voto medio conta solo gli anime con un voto, con un decimale.
- **Generi più visti:** i primi 10, grafico a barre orizzontali con il numero di anime per genere.
- **Distribuzione dei voti:** da 1 a 10, grafico a barre (una barra per voto intero; la barra 8 comprende i voti da 8,0 a 8,9; gli anime senza voto non contano), con alternativa testuale in tabella. Ogni barra è un link a "La mia lista" filtrata su quel voto (`/lista?voto=8`). Fino a M6 lo stesso grafico stava anche in La mia lista.
- **Studi più presenti:** i primi 5 studi d'animazione, cioè le società con `Studio.isAnimationStudio`. Un anime in coproduzione conta per tutti i suoi studi d'animazione (decisione del 2026-11-23).
  - **Perché non lo studio principale (`isMain`):** dentro `MediaListCollection` AniList ignora `studios(isMain: true)` e restituisce tutte le società, compresi editori, emittenti e distributori. Verificato il 2026-11-23 su Black Clover: nella lista Studio Pierrot, Funimation, TV Tokyo, Crunchyroll e Shueisha; con la query del singolo anime solo Studio Pierrot. Filtrare per `isAnimationStudio` non costa richieste in più.
- **Cosa conta per "più visti"** (generi e studi): tutte le voci tranne "Da vedere", perché un anime mai iniziato non è stato visto (decisione del 2026-11-23). A parità di numero, ordine alfabetico.
- Si calcolano dalla lista già letta: generi (`Media.genres`) e studi (`Media.studios`, con `isAnimationStudio`) si aggiungono ai suoi campi, senza richieste in più ad AniList.

### 6b. Wrapped (M12)

Il proprio anno in anime, a `/wrapped` (`/en/wrapped` in inglese), con un link da Statistiche. Come le Statistiche si calcola dalla lista già letta: nessuna richiesta in più ad AniList, niente salvato. Senza login: la lista demo.

- **Quali anime:** quelli completati (o in rewatch) con la data di fine (`completedAt`) nell'anno scelto. Un anime completato senza data non si può mettere in un anno: la pagina dice quanti sono.
- **Anno:** quelli che hanno almeno un anime finito, dal più recente; `?anno=` sceglie, cambiato sul posto come `?giorno=` del Calendario. Un anno senza dati porta al più recente.
- **Schede**, una alla volta come le storie, con Indietro e Avanti (carosello APG senza rotazione automatica; la scheda nuova si annuncia; con il movimento ridotto appare senza scorrere): l'anno con gli anime finiti; il tempo (ore, episodi, film); i 3 generi più presenti; lo studio d'animazione dell'anno; il preferito (il voto più alto, a parità l'ultimo finito); il mese con più anime finiti; il riepilogo. Le schede senza dati non compaiono.
- **Immagine di riepilogo:** disegnata nel browser su un canvas (1080×1350, colori e caratteri dell'app), solo testo: le copertine vengono da un altro sito e non si possono disegnare. Si scarica, o si condivide dove il browser condivide file. Non passa da nessun server.

### 7. Cosa guardo stasera?

La funzione principale del sito: aiuta a scegliere cosa guardare nel tempo che si ha.

- L'utente indica quanto tempo ha: 30 minuti, 1 ora, 2 ore, serata intera.
- L'app propone **2–3 opzioni dalla sua lista AniList**, ognuna con il motivo:
  - **episodi arretrati** di un anime che sta guardando: "Sei indietro di 2 episodi: 48 minuti" (episodi × durata di un episodio);
  - **serie quasi finite:** "Ti manca 1 episodio";
  - **titoli in "Da vedere" adatti alla durata**, per esempio un film che sta nel tempo indicato.
- Si calcola dai dati della lista già letta, con la durata degli episodi (`Media.duration`) aggiunta ai suoi campi: nessuna richiesta in più ad AniList.
- Senza login funziona in modalità demo, sulla lista pubblica del profilo demo.
- **Dove:** nella Home, subito sotto l'intestazione della stagione, prima di "Continua a guardare".
- **Durate:** 30, 60 e 120 minuti; "serata intera" vale 180 minuti.
- **Pesca a caso** (M11): sotto le proposte, sceglie a caso una sola candidata fra tutte quelle per il tempo indicato, con il suo motivo. "Pesca ancora" ne sceglie un'altra, diversa da quella mostrata; "Torna alle proposte" riporta alle prime. Il focus passa al pulsante corrispondente, il messaggio di stato dice il titolo pescato. Nessuna richiesta in più.
- **Candidate:** dalla lista, solo titoli già usciti e con la durata di un episodio nota. Cinque tipi, in ordine di priorità:
  1. **La finisci stasera:** in "Sto guardando" o "In rewatch", tutti gli episodi che mancano sono usciti e stanno nel tempo. "Ti manca 1 episodio: 24 minuti", "Ti mancano 3 episodi: la finisci in 1 ora e 12 minuti".
  2. **Arretrati di un anime in corso:** in "Sto guardando" o "In rewatch", anime in corso con episodi arretrati; si propongono quanti ne stanno nel tempo, almeno uno. "Sei indietro di 2 episodi: 48 minuti", oppure "Sei indietro di 5 episodi: stasera 2, 48 minuti".
  3. **Una serie da recuperare:** come il tipo 1, ma quello che manca non sta nel tempo. "Ti mancano 10 episodi: stasera 2, 48 minuti".
  4. **Da vedere, sta tutto nel tempo:** film, OVA o serie brevi in "Da vedere" la cui durata totale sta nel tempo. "Film di 1 ora e 50 minuti: sta nelle tue 2 ore".
  5. **Da vedere, da cominciare:** in "Da vedere", un episodio sta nel tempo. "Comincia: 2 episodi in 48 minuti".
  - Per i tipi 4 e 5 una seconda riga dice da quanto il titolo è nella lista: "È nella tua lista da 5 mesi" (`MediaList.createdAt`).
- **Ordine:** a parità di tipo, per i tipi 1–3 prima l'anime modificato più di recente; per i tipi 4 e 5 prima il titolo in lista da più tempo. Si mostrano 3 proposte: la prima candidata di ogni tipo, in ordine di priorità, poi le successive fino a 3.
- **Altre proposte:** un pulsante mostra le 3 candidate successive, nell'ordine completo, senza nuove richieste. Quando sono finite, lo stesso pulsante diventa "Ricomincia dalle prime" e riporta alle prime 3 proposte, con l'annuncio "Di nuovo le prime 3 proposte per …". Se le proposte stanno tutte nella prima pagina, il pulsante non c'è.
- **Niente di adatto:** con la lista vuota, un invito a Ricerca e agli anime della stagione; se niente sta nel tempo scelto, "Niente nella tua lista sta in 30 minuti." con un pulsante per la durata successiva (tranne che per la serata intera) e il link a Ricerca.
- **Modalità demo:** senza login le proposte vengono dalla lista pubblica del profilo demo, con l'avviso e l'invito ad accedere; nessun "+1" né modifica.
- **Richieste:** con login nessuna in più (la lista della sessione). In demo la lista si chiede al nostro server alla prima scelta di una durata; il server la tiene in cache 1 ora, con la stessa voce di "La mia lista" (ADR-0003).

## La lista personale

### Stati

Quelli di AniList, dove la lista è salvata.

| Valore AniList | Etichetta nell'interfaccia |
|---|---|
| `CURRENT` | Sto guardando |
| `PLANNING` | Da vedere |
| `COMPLETED` | Completato |
| `PAUSED` | In pausa |
| `DROPPED` | Droppato |
| `REPEATING` | In rewatch |

### Dati di ogni voce

- **Stato**
- **Episodi visti**
- **Voto personale** da 1,0 a 10,0 con un decimale (per esempio 8,5), facoltativo
- **Data di inizio e data di fine**, compilate in automatico al cambio di stato
- **Note personali**, facoltative

I dati dell'anime che servono a lista e statistiche (titolo, copertina, numero e durata degli episodi, generi, studi) si leggono da AniList insieme alla lista, ogni volta. L'app non conserva copie né della lista né dei dati degli anime, oltre alla cache temporanea delle risposte (ADR-0004).

### Regole automatiche

- Al primo passaggio a "Sto guardando" si compila la data di inizio, se vuota.
- Al passaggio a "Completato" si compila la data di fine e gli episodi visti diventano il totale degli episodi.

## Fuori dalla v1

- Manga
- Esportazione e backup della lista: la lista è su AniList, e i termini d'uso vietano di usare l'API come archivio di dati (ADR-0004)
- Funzioni social
- Notifiche
- Raccomandazioni

## Requisiti trasversali

- Interfaccia in italiano e in inglese (M12, ADR-0006): l'italiano agli indirizzi di sempre, l'inglese sotto `/en` con indirizzi inglesi (`/en/my-list`, `/en/calendar`, `/en/stats`, `/en/search`, `/en/login`, `/en/person/[id]`). Il selettore IT/EN nell'header porta alla stessa pagina nell'altra lingua; la lingua del browser non sceglie niente. Date, ore e numeri seguono la lingua.
- Su ogni pagina, con link ad anilist.co: "Anime Tracker è un client non ufficiale per AniList, non affiliato ad AniList. Dati forniti da AniList." La stessa dichiarazione compare accanto al pulsante di accesso (ADR-0004).
- Rispetto dei limiti dell'API secondo ADR-0003.
- Accessibilità secondo gli standard del brain.
- **Tocco prolungato** (M11): sui telefoni e sui tablet, tenere il dito fermo su una card con il pulsante "+" per mezzo secondo apre le sue azioni rapide, senza aprire il Dettaglio né il menu del sistema per i link. Con il login: il titolo, lo stato attuale o "Non è nella tua lista.", un pulsante per ogni stato (scegliere uno stato aggiunge l'anime o lo sposta), "Elimina dalla lista" con la conferma di sempre, "Apri la scheda" e "Chiudi". Senza login: l'accesso con AniList, "Apri la scheda" e "Chiudi". Un dito che si muove (scorrimento) o un tocco breve funzionano come prima; con mouse e tastiera le stesse cose si fanno dal "+" e dal Dettaglio. Il focus torna al "+" della card.
