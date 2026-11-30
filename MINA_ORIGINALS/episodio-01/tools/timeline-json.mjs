// Esporta la linea temporale per gli strumenti audio: node tools/timeline-json.mjs > build/timeline.json
const tl = await import('../src/timeline.js');
console.log(JSON.stringify({ BPM: tl.BPM, BEAT: tl.BEAT, BAR: tl.BAR, DUR: tl.DUR, SHOTS: tl.SHOTS, SFX: tl.SFX, VO: tl.VO }, null, 1));
