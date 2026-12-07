# Verifica dell’export — 7 dicembre 2026

## Provenienza e corrispondenza

Recuperata la versione 10 del progetto Dolcezze e confrontata con il file autonomo salvato: contenuto identico, 4.088.760 byte.

L’export organizza i sorgenti in HTML, CSS, JavaScript e asset modificabili. Il generatore riunisce le risorse in `index.html`. CSS e JavaScript rigenerati sono identici a quelli originali; sono stati adattati soltanto i metadati di condivisione per la nuova pubblicazione. Il file di anteprima originario conteneva dati JPEG con estensione PNG: nell’export l’estensione è stata corretta in `.jpg`, conservandone i byte.

## Controlli eseguiti

- 13 risorse incorporate presenti e corrispondenti ai file originali: quattro font, grana, due audio e sei illustrazioni.
- ID sorgente univoci e assenza di dipendenze JavaScript/CSS remote.
- Controllo sintattico JavaScript con Node.
- Suite originale del movimento: avanzamento, ritorno, destinazioni in coda, inversione, gesto annullato, cinque cicli di chiusura/riapertura, riavvio e ordine dei fogli.
- Generazione del pacchetto pubblicabile con URL assoluto e sottocartella del repository.
- Presenza delle licenze dei font nel pacchetto pubblicabile.

## Prova in browser

Chrome desktop: anteprima pubblica raggiungibile senza schermata di accesso; apertura busta, trascinamento reale della lettera, copertina, pagine e retro.

Export locale: controllato con aree di visualizzazione 390 × 844 e 360 × 740 tramite iframe. Verificati apertura, estrazione con trascinamento e tastiera, navigazione con comandi ripetuti fino all’albero, stella, lucine, passaggio della slitta, retro, indirizzo Digitalmente Online, chiusura e riapertura alla posizione salvata e stato del comando audio. Nessun avviso di preparazione delle superfici di carta rilevato nel controllo dedicato.

Sono verifiche di browser e layout. Non sostituiscono una prova su un iPhone o Android fisico, né una verifica dentro WhatsApp. Il workflow è predisposto e i suoi comandi sono stati provati localmente; una pubblicazione nel repository GitHub dell’utente non è stata eseguita.
