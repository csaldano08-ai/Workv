/** Calcoli nel browser con i moduli della serie: node calc.cjs <file.js con il corpo di una funzione async> */
const fs = require('fs');
const { openEpisode } = require('./pw.cjs');
(async () => {
  const body = fs.readFileSync(process.argv[2], 'utf8');
  const { browser, page, errs } = await openEpisode('serie-v2/test-mani/mod.html');
  try {
    const r = await page.evaluate(`(async () => { ${body} })()`);
    console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
  } catch (e) { console.log('ERR', e.message.split('\n').slice(0, 4).join('\n')); }
  if (errs.length) console.log(errs.join('\n'));
  await browser.close();
})();
