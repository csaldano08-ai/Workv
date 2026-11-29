# Mina Originals

Cortometraggi animati di Mina. Stile proprietario in costruzione: `mina-cinematic-slice-of-life`.

Stato: **Fase 2 consegnata** (test di animazione nel concept B, 2.5D), in attesa di giudizio. Nessun episodio prodotto.

- `docs/FASE-1-PROPOSTA.md` — concept, motore proposto, tecniche scelte, confronto dei rig, proposta di stile.
- `docs/FASE-2-TEST.md` — test di animazione: cosa si vede, come è fatto, controllo dei contatti, limiti.
- `luca-concepts/tavole/` — le tre tavole di Luca (A 2D cel, B 2.5D, C 3D).
- `luca-concepts/src/` — rig: scheletro, pose ed espressioni (`model.js`), disegno 2D (`draw2d.js`), modello 3D.
- `test-animazione/` — il test della Fase 2: `src/` (animazione, ambienti, camera), `tools/` (resa e controlli),
  `video/luca-test-fase2.mp4`.

## Avvio

Dalla cartella `MINA_ORIGINALS`:

```bash
npm install
```

```bash
python3 -m http.server 8140
```

- Tavole: `http://localhost:8140/luca-concepts/sheet.html?c=A` (oppure `c=B`, `c=C`; il concept C usa WebGL).
- Test di animazione: `http://localhost:8140/test-animazione/index.html?play=1`.

L'app non è stata modificata: questa cartella è indipendente da `spesora/`.
