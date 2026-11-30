# Mina Originals

Cortometraggi animati di Mina. Stile proprietario: `mina-cinematic-slice-of-life` (concept B, 2.5D).

Stato: **Episodio 1 consegnato**; **Episodio 2 consegnato** (in attesa di giudizio).

- `docs/FASE-1-PROPOSTA.md` — concept, motore proposto, tecniche scelte, confronto dei rig, proposta di stile.
- `docs/FASE-2-TEST.md` — test di animazione: come è fatto, controllo dei contatti, limiti.
- `docs/EPISODIO-01.md` — l'episodio: storia, inquadrature, interfaccia vera di Mina, voce, musica, controlli.
- `docs/EPISODIO-02.md` — EP02 «Quando fai la spesa senza una lista» (9:16): copione sincronizzato, inquadrature,
  registro degli oggetti, voce, audio, controlli, difetti residui.
- `episodio-02/` — l'EP02: `src/` (scene, supermercato riutilizzabile), `tools/`, `narrazione/`, `audio/`, `video/`.
- `luca-concepts/` — rig di Luca: scheletro, pose, espressioni (`src/model.js`), disegno 2D (`src/draw2d.js`), tavole.
- `test-animazione/` — il test della Fase 2 (riusato dall'episodio per il rientro serale).
- `episodio-01/` — l'episodio: `src/` (scene e linea temporale), `tools/` (resa, voce, audio, controlli),
  `assets/ui/` (schermate vere dell'app), `audio/` (voce, musica, effetti, mix), `video/`.

## Avvio

Dalla cartella `MINA_ORIGINALS`:

```bash
npm install
```

```bash
python3 -m http.server 8140
```

- Episodio: `http://localhost:8140/episodio-01/index.html?play=1` (anteprima senza audio).
- Test di animazione: `http://localhost:8140/test-animazione/index.html?play=1`.
- Tavole: `http://localhost:8140/luca-concepts/sheet.html?c=B` (oppure `c=A`, `c=C`; il concept C usa WebGL).

L'app non è stata modificata: questa cartella è indipendente da `spesora/` (ne legge solo la mascotte V3 e il logo).
