# Dolcezze — Un Natale, insieme

Augurio natalizio interattivo con busta in carta, lettera estraibile e libro sfogliabile. Colori Dolcezze: verde salvia `#93a996`, rosa `#f3e5e5` e cioccolato `#583937`.

[Apri l’anteprima interattiva esistente](https://dolcezze-natale-libro-2026.halvedtoucan2.chatgpt.site/)

![Il libro aperto di Dolcezze](docs/anteprima.jpg)

La versione esportata conserva il libro esistente: illustrazioni origami di caffè e cioccolato, tè e spezie, dolci natalizi, albero con stella e lampadine, slitta di Babbo Natale, musica e firma Digitalmente Online.

## Aprire subito l’anteprima

Aprire `index.html` in un browser. È già pronto: font, illustrazioni, voce di Babbo Natale e programma sono incorporati. La musica di sottofondo (`assets/audio/natale.mp3`, 1,6 MB) resta un file esterno, così la pagina si apre subito anche su rete mobile e la musica si scarica solo al primo tocco. Non occorrono installazioni o compilazioni per guardarlo. L’immagine esterna `assets/anteprima.jpg` serve solo alla condivisione del link.

Per il controllo tramite un server locale:

```bash
python3 -m http.server 8000
```

Aprire `http://localhost:8000`.

## Pubblicazione su GitHub Pages

> Nota: in questo repository il workflow `.github/workflows/pages.yml` non è incluso, perché il sito viene pubblicato altrove. Per usare GitHub Pages va ricreato (vedi la documentazione GitHub in fondo).

1. Estrarre lo ZIP e aprire la cartella `dolcezze-github`.
2. Creare un repository su GitHub, per esempio `dolcezze-natale`. Per GitHub Free, scegliere un repository pubblico per utilizzare Pages.
3. Caricare il contenuto della cartella, compresi `index.html`, `assets`, `src`, `scripts`, `tests`, `project.json`, `.nojekyll` e `.github`. Caricare i file estratti, non lo ZIP. `index.html` deve essere nella radice del repository.
4. In **Settings → Pages → Build and deployment → Source**, scegliere **GitHub Actions**.
5. In **Actions**, avviare se necessario **Pubblica gli auguri Dolcezze → Run workflow**, sul ramo `main`.
6. Attendere la conclusione dei processi `build` e `deploy`. L’indirizzo definitivo comparirà in **Settings → Pages** e nell’esecuzione del workflow.

Il workflow ricostruisce la pagina con il corretto indirizzo assoluto dell’immagine di anteprima e funziona anche quando il sito si trova nella sottocartella del repository. Non occorrono credenziali personalizzate o segreti da inserire nel codice. Se il ramo principale ha un nome diverso da `main`, modificarlo in `.github/workflows/pages.yml`.

La pubblicazione su GitHub non è stata eseguita durante l’esportazione: questo pacchetto è pronto per essere caricato nel repository scelto.

## Come modificare il progetto

| File o cartella | Contenuto |
| --- | --- |
| `index.html` | Pagina autonoma già generata e pronta da aprire. |
| `src/index.template.html` | Testi, copertina, capitoli e struttura della pagina. |
| `src/styles.css` | Colori, carta, busta, libro e adattamento mobile. |
| `src/app.js` | Estrazione, sfoglio, audio, stella e slitta. |
| `src/assets.json` | Tipi dei file incorporati dal generatore. |
| `assets/images` | Illustrazioni WebP e grana della carta. |
| `assets/audio` | Musica e voce di Babbo Natale. Lo sfoglio e il carillon sono sintetizzati dal programma. |
| `assets/fonts` | Font locali utilizzati dalla pagina. |
| `assets/anteprima.jpg` | Immagine 1200 × 630 per la condivisione. |
| `scripts` | Generazione e controlli, con la sola libreria standard Python. |
| `tests` | Verifiche del movimento delle pagine. |
| `.github/workflows/pages.yml` | Pubblicazione automatica su GitHub Pages. |

Dopo una modifica ai sorgenti o alle immagini, rigenerare `index.html`:

```bash
python3 scripts/build.py
```

Poi eseguire i controlli:

```bash
python3 scripts/check.py
node --check src/app.js
node tests/page-motion.test.cjs
```

Committare anche il nuovo `index.html`: così i controlli possono verificarne la corrispondenza con gli asset. Per modificare `src/assets.json` dopo un cambio file, mantenere corretta la proprietà `mime`; `bytes` descrive la dimensione originaria ed è informativa.

Le immagini sono incorporate intenzionalmente: le pagine curve vengono riprodotte su superfici bitmap, e l’albero usa un’immagine dentro SVG. Mantenere l’incorporamento evita differenze tra anteprima locale e pagina pubblicata.

## Altro hosting o pubblicazione manuale

Impostare `site_url` in `project.json` con l’URL completo definitivo della pagina, compresa l’eventuale sottocartella. Rigenerare e caricare `index.html` e `assets/anteprima.jpg`. In alternativa:

```bash
python3 scripts/build.py --site-url https://esempio.it/auguri/ --output _site
```

La cartella `_site` contiene solo i file necessari alla pubblicazione. Nel workflow GitHub Pages l’URL viene impostato automaticamente.

## Ottimizzazione mobile

- La busta aperta, con il lembo e il sigillo ribaltati, viene rimpicciolita e ricentrata sugli schermi stretti, così resta interamente visibile.
- Il libro lascia sempre spazio ai pulsanti di sfoglio, anche su telefoni bassi o con le barre del browser (es. dentro WhatsApp).
- Testo delle pagine più leggibile su telefono (minimo 12 px).
- Nessuno zoom al doppio tocco, nessun lampeggio blu al tocco su Android, nessun «tira per aggiornare» durante i gesti.
- Barra del browser in tinta rosa Dolcezze e supporto alle aree sicure di iPhone.
- Pagina ridotta da 4,1 MB a 1,9 MB spostando la musica in un file esterno.

## Interazioni

- Toccare il sigillo per aprire la busta, quindi trascinare la lettera verso sinistra. La freccia suggerisce il gesto.
- Sfogliare il libro con dito, mouse o pulsanti circolari. Da tastiera usare le frecce e `Esc` per chiudere il libro; `Tab` raggiunge i comandi accessibili.
- Nell’ultima scena toccare la stella per accendere le lampadine e far passare Babbo Natale.
- Il retro contiene la firma con collegamento a `https://www.digitalmenteonline.it/`.
- La musica parte dopo un’interazione. Il programma rispetta la preferenza di movimento ridotto.

Il nome Dolcezze in copertina rimane la scritta del prototipo, senza introdurre un nuovo logo ufficiale.

## Verifiche e materiali

I controlli verificano risorse incorporate e navigazione, comandi ripetuti, inversioni durante uno sfoglio, annullamento dei gesti, chiusura/riapertura e riavvio. I controlli in browser eseguiti per l’export sono riportati in `VERIFICA.md`.

Font, immagini, marchi e audio conservano le rispettive condizioni: vedere `CREDITI.md`.

Documentazione GitHub: [pubblicare con un workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) e [configurare GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
