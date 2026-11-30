# Voce ufficiale del narratore (scelta dell'utente)

**Motore:** VoxCPM2 (`openbmb/VoxCPM2`, pacchetto `voxcpm`), voce creata da descrizione, 48 kHz.
**Presa di riferimento:** `riferimento_voxcpm2_intero.wav` (EP01 intero, una sola chiamata, seed 7700 + 41·1, cfg 2.0, 10 passi).
Tutti gli episodi successivi usano questo motore e questa descrizione di voce (stessa regola: un solo narratore, tutto il testo in una chiamata, nessuna descrizione diversa per blocco).

Descrizione di voce (in parentesi prima del testo, vedi `tools/genera_vox.py`):
> Voce maschile italiana di circa trent'anni, timbro caldo e leggermente roco, tono confidenziale e amichevole, ritmo spedito e disinvolto da chiacchierata tra amici: un narratore che racconta con simpatia la giornata di un amico; passa con naturalezza dalla vivacità all'ironia, dalla curiosità alle domande vere, dalla sorpresa al sollievo, ma resta sempre la stessa persona; vocali finali complete, mai da doppiatore o da televendita

Per nuovi episodi: generare con `tools/genera_vox.py`; per tenere esattamente lo stesso timbro anche su testi separati, usare la presa di riferimento come voce da clonare (`reference_wav_path` di VoxCPM2) invece di una nuova descrizione.
Pipeline di montaggio: `frasi_v7.py` → `narratore_v7.py` → `verifica_narratore.py` → `mix_v7.py` (FX_GAIN=0.8: effetti più bassi, scelta dell'utente).
