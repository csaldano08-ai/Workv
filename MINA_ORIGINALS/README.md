# Mina Originals

Cortometraggi animati di Mina. Stile proprietario in costruzione: `mina-cinematic-slice-of-life`.

Stato: **Fase 1 consegnata, in attesa di approvazione**. Nessun episodio e nessuna animazione sono stati prodotti.

- `docs/FASE-1-PROPOSTA.md` — concept, motore proposto, tecniche scelte, confronto dei rig, proposta di stile.
- `luca-concepts/tavole/` — le tre tavole di Luca (A 2D cel, B 2.5D, C 3D).
- `luca-concepts/src/` — sorgenti: scheletro, pose ed espressioni condivisi (`model.js`), disegno 2D (`draw2d.js`,
  `env2d.js`), modello 3D (`luca3d.js`, `sheet3d.js`).

## Rigenerare le tavole

Dalla cartella `luca-concepts`:

```bash
npm install
```

```bash
python3 -m http.server 8140
```

Poi aprire `http://localhost:8140/sheet.html?c=A` (oppure `c=B`, `c=C`). La pagina imposta `window.READY` quando la
tavola è completa. Il concept C usa WebGL.

L'app non è stata modificata: questa cartella è indipendente da `spesora/`.
