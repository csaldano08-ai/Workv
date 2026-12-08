# Mina Cinematic V2 — piano di produzione

## Numerazione
In repository esistono `episodio-01`, `episodio-02`, `episodio-03` (EP01–EP03). I quattro nuovi cortometraggi sono quindi
**EP04–EP07** (nessuna sovrascrittura):

| Ep | Titolo | File |
|----|--------|------|
| 04 | La spesa da adulto responsabile | `ep04/video/MINA_004_Spesa_Responsabile.mp4` |
| 05 | Sono solo le 19:42 | `ep05/video/MINA_005_Sono_solo_le_1942.mp4` |
| 06 | Domenica sera contro lunedì mattina | `ep06/video/MINA_006_Domenica_sera_contro_lunedi_mattina.mp4` |
| 07 | Ma tu come fai? | `ep07/video/MINA_007_Ma_tu_come_fai.mp4` (e `…_senza_lista.mp4`, chiusura senza la riga della lista d'attesa) |

Schede di consegna per episodio: `docs/EP04.md`–`docs/EP07.md`; rapporto finale: `docs/RAPPORTO-V2.md`.

(La brief suggeriva 003–006: il 003 è già «Il frigo pieno».)

## Base invariata
Luca (scheletro, proporzioni, palette, volto, stile «soft»), sistema di animazione (tracce, IK, camminata), voce V7
del narratore (VoxCPM2 clonata dal riferimento approvato), formato 1080×1920 a 30 FPS.

## Novità V2 (infrastruttura in `serie-v2/`)
- `src/mani.js`: mani 3D a cinque dita (tre falangi per dito, pollice a base mobile), pose, prese «chiudi fino al
  contatto» contro la forma esatta dell'oggetto, IK del dito sul punto dello schermo, IK del braccio con orientamento,
  misure di penetrazione e contatto per ogni fotogramma. Aggancio al rig (`opts.hands` in `draw2d.js`, retrocompatibile).
- `src/oggetti3d.js`: telefono, scatole, cilindri con la stessa forma per disegno e contatti; schermate vere applicate
  alla faccia con una trasformazione affine esatta.
- `tools/`: resa senza server (Playwright legge dal disco), catture vere dell'app con data spostata, analisi voce.
- `voce/`: copione unico della serie, direzione per battuta, prese multiple e scelta misurata.

## Regia (sintesi)
- EP04 commedia di comportamento: confronto serissimo → stacco sul carrello di snack; buone intenzioni in corsia;
  passa i dolci, rallenta, torna indietro; lista vera (prodotti ancora da comprare); stacco a casa, biscotto.
- EP05 empatia: porta, 19:42, frammenti della giornata con ritmo crescente, calma improvvisa; Oggi e ricetta vere;
  acqua, tagliere, vapore; cena davanti al computer, nessuna celebrazione.
- EP06 montaggio: DOMENICA / LUNEDÌ speculari, match cut caldo/freddo; settimana vera la domenica, frigo riempito /
  svuotato; sveglia ambiziosa + 30 minuti.
- EP07 personaggio secondario: l'amico col panino guida la curiosità; settimana, ricetta, lista vere mostrate a lui.

Chiusura uguale per tutti (≈1,8 s): logo ufficiale + «Mina. Un pensiero in meno.» (solo testo, niente voce).
Lista d'attesa solo nell'EP07, come testo discreto.
