# Conservazione: massimo 60 giorni dalla conferma — come applicarla e provarla in Brevo

Regola decisa dal titolare (aggiornata il 4 dicembre 2026): l'indirizzo email si conserva **al massimo 60 giorni dalla conferma
dell'iscrizione** (la conferma in due passaggi), **non dal lancio**. Se la persona revoca prima il consenso, **gli invii
si interrompono subito**. Conseguenza da sapere: chi si conferma più di 60 giorni prima del lancio non riceverà l'avviso.

Stato: **solo documentazione e script di sola lettura**. Non ho accesso al tuo account Brevo: nulla è stato applicato,
provato o cancellato in Brevo, e non è stato inviato niente. Le voci dei menu di Brevo qui sotto vanno verificate
nell'account: non ho potuto leggere la documentazione Brevo aggiornata (host non raggiungibile da qui).

## 1. Cosa serve sapere in Brevo prima di tutto
1. **Dove sta la data di conferma.** Apri un contatto di prova già confermato (*Contatti → il contatto*) e guarda:
   la data di aggiunta alla lista e l'eventuale attributo/stato della doppia conferma. Annota **quale campo contiene la
   data di conferma**: è il riferimento dei 60 giorni (calcolo in **giorni esatti**, non mesi di calendario: confermato il 4 dicembre → scadenza il 2 febbraio). Se il solo campo disponibile fosse la data di creazione del
   contatto (che precede la conferma di poco), la scadenza sarebbe leggermente anticipata: va bene (più prudente) ma
   scrivilo qui sotto.
2. **Disiscritto ≠ cancellato.** Un contatto disiscritto/in blacklist smette di ricevere le campagne ma resta in
   archivio; la cancellazione è un'azione a parte. Per la revoca basta fermare gli invii; l'indirizzo va poi cancellato
   **entro la scadenza dei 60 giorni** (o prima, su richiesta).

## 2. Come applicare la scadenza (scegli UNO, in questo ordine di preferenza)
**A. Automazione (se il tuo piano la offre):** flusso con ingresso «contatto aggiunto alla lista» (o all'attributo di
conferma), attesa di **60 giorni** (non «2 mesi»: usa l'unità «giorni»), poi azione di eliminazione del contatto. Controlla nell'editor se esiste l'azione di
eliminazione e se il piano gratuito include le automazioni.
**B. Filtro + cancellazione periodica (sempre possibile):** *Contatti → Segmenti* (o filtri) con condizione «data di
conferma di 60 o più giorni fa» sulle liste `MINA_WAITLIST_IT` e `_EN`; ogni settimana apri il segmento, **controlla
il numero**, esporta il CSV (fuori dal repository) e poi elimina i contatti del segmento.
**C. Promemoria manuale** (ultima scelta): ogni lunedì, `node scripts/scadenze.mjs export.csv --data <colonna>` conta e
mostra (mascherati) quelli scaduti; cancelli a mano in Brevo.
In ogni caso: **esclusione dagli invii** — la campagna di lancio va inviata solo ai contatti confermati e non scaduti;
prima dell'invio controlla il numero di destinatari.

## 3. Come provare TUTTO senza toccare contatti reali
Regole: nessun contatto reale nelle prove; nessuna eliminazione sulle liste vere; nessuna campagna inviata.
1. **Lista e contatti di prova.** Crea una lista `MINA_WAITLIST_TEST` (esterna alle due vere) e 3–4 contatti tuoi o
   creati per la prova (`tuonome+prova1@…`, `+prova2`, …). Non usare indirizzi di altre persone.
2. **Data di conferma finta.** Per i contatti di prova modifica (o importa con CSV) la data di conferma portandola
   indietro: uno a 10 giorni fa, uno a 59, uno a 60 e uno a 61 giorni fa (più uno a 90). Il giorno 60 è già scaduto, il 59 no.
3. **Prova a secco del filtro.** Crea il segmento «scaduti» **solo sulla lista di prova**: deve contare esattamente i
   contatti a 60, 61 e 90 giorni, non quelli a 10 e 59. Poi esporta il CSV di prova e lancia
   `node scripts/scadenze.mjs prova.csv --data <colonna>` (solo lettura): i numeri devono coincidere con Brevo.
   Prova anche un controllo ai bordi cambiando `--oggi AAAA-MM-GG`.
4. **Prova della cancellazione.** Elimina **solo** i contatti scaduti della lista di prova (con l'automazione A o con la
   cancellazione manuale B): verifica che spariscano e che gli altri restino.
5. **Prova della revoca.** Con un contatto di prova: clicca «Annulla l'iscrizione» da un'email di prova (inviata solo ai
   tuoi indirizzi di prova, mai la campagna vera). Il contatto deve risultare disiscritto e **sparire dai destinatari**
   di una campagna di prova (guarda il numero destinatari nella bozza, senza inviarla).
6. **Applicazione alle liste vere solo a prova superata,** e solo il filtro/automazione: con le liste ancora vuote o
   con i soli tuoi contatti di prova, mai cancellando iscritti reali per «provare».
7. Prima di aprire le iscrizioni verifica che l'informativa pubblicata dica 60 giorni dalla conferma (lo dice, in IT/EN)
   e che nulla in Brevo (testi del modulo, template) prometta altro.

## 4. Registro della prova (da compilare dal titolare)
| Voce | Esito / data |
|---|---|
| Campo usato come data di conferma | |
| Metodo scelto (A / B / C) | |
| Prova a secco del segmento (lista di prova) | |
| Prova di cancellazione (solo lista di prova) | |
| Prova di revoca → contatto fuori dai destinatari | |
| Aperte le iscrizioni dopo la prova? | |
