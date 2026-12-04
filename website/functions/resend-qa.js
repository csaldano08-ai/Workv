// Isolated MINA QA harness. Never enable on the production domain.
const HOST = 'mina-waitlist-preview-legal.getmina.pages.dev';
const HOME = '/resend-qa';
const SENDER = 'MINA <conferma@mail.mina-app.it>';
const htmlHeaders = {
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
  'Referrer-Policy': 'strict-origin', 'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const page = (lang, title, body, status = 200) => new Response(
  '<!doctype html><html lang="' + lang + '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
  esc(title) + '</title><main><h1>' + esc(title) + '</h1>' + body + '</main></html>',
  {status, headers:htmlHeaders});

const TTL = 15 * 60 * 1000;
const LEASE = 45 * 1000;
const QUIET = 20 * 1000;
const CLEANUP_GRACE = 60 * 1000;
const privatePolicy = "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
const sql = {
  sweep: 'DELETE FROM mina_qa_confirmation WHERE expires <= ?',
  issue: "INSERT INTO mina_qa_confirmation(digest,expires,state) VALUES (?,?,'ready')",
  claim: "UPDATE mina_qa_confirmation SET state='busy',lease=?,owner=?,attempts=attempts+1 WHERE digest=? AND expires>? AND (state='ready' OR (state IN ('busy','retry','reconcile') AND lease<=?)) RETURNING attempts,uncertain",
  state: 'SELECT state FROM mina_qa_confirmation WHERE digest=?',
  finish: "UPDATE mina_qa_confirmation SET state=?,lease=?,owner=NULL,uncertain=? WHERE digest=? AND owner=? AND state='busy'",
};
const digest = async id => b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(id))));
const sweep = (db, now) => db.prepare(sql.sweep).bind(now-CLEANUP_GRACE).run();
function form(lang, token, intro='') {
  return intro+'<form method="post" action="'+HOME+'"><input type="hidden" name="token" value="'+esc(token)+'"><button>'+esc(labels[lang].confirm)+'</button></form>';
}
function landing(lang) {
  const nonce = b64(crypto.getRandomValues(new Uint8Array(18)));
  const body='<main><h1>'+esc(labels[lang].confirm)+'</h1><p id="missing" hidden>Link non disponibile / Link unavailable</p>'+
    '<form method="post" action="'+HOME+'"><input type="hidden" name="token" id="token"><button id="confirm" disabled>'+esc(labels[lang].confirm)+'</button></form></main>'+
    '<script nonce="'+nonce+'">(()=>{const t=location.hash.slice(1);history.replaceState(null,"",location.pathname+location.search);'+
    'if(/^[\\w-]{16}\\.[\\w-]{20,600}$/.test(t)){document.getElementById("token").value=t;document.getElementById("confirm").disabled=false;}'+
    'else document.getElementById("missing").hidden=false;})();</script>';
  return new Response('<!doctype html><html lang="'+lang+'"><meta charset="utf-8"><title>'+esc(labels[lang].confirm)+'</title>'+body+'</html>',
    {headers:{...htmlHeaders,'Content-Security-Policy':privatePolicy+"; script-src 'nonce-"+nonce+"'"}});
}
const credentials = env => ({'api-key':env.MINA_QA_BREVO_KEY,'Content-Type':'application/json'});
async function lookup(env, id) {
  return providerFetch('https://api.brevo.com/v3/contacts/'+encodeURIComponent(id)+'?identifierType=ext_id',
    {method:'GET',headers:credentials(env)}, async r => {
  if(r.status===404){ if(r.body)r.body.cancel().catch(()=>{}); return 'absent'; }
  if(!r.ok){ if(r.body)r.body.cancel().catch(()=>{}); return 'retry'; }
  const row=await r.json();
  if(!Array.isArray(row.listIds)) return 'retry';
  return row.emailBlacklisted===true || !row.listIds.includes(Number(env.MINA_QA_BREVO_LIST)) ? 'blocked' : 'used';
  });
}
async function enroll(env, p, claim, db, hash, owner) {
  // A random pseudonymous identity lets us reconcile without logging the address in a URL.
  const id='mina-qa-'+hash;
  if(claim.uncertain){
    const seen=await lookup(env,id);
    // An ambiguous prior write is NEVER repeated by this token. Without proof,
    // the participant can opt in again with a fresh link after expiry.
    return seen==='used' || seen==='blocked' ? seen : 'reconcile';
  }
  if(Date.now()>=p.exp) return 'blocked';
  // Save the write intent before network I/O; after a crash only reconcile.
  const marked=await db.prepare("UPDATE mina_qa_confirmation SET uncertain=1 WHERE digest=? AND owner=? AND state='busy' AND expires>?")
    .bind(hash,owner,Date.now()).run();
  if(marked.meta?.changes!==1) return 'reconcile';
  const r=await postJson('https://api.brevo.com/v3/contacts',credentials(env),
    {email:p.email,ext_id:id,listIds:[Number(env.MINA_QA_BREVO_LIST)],updateEnabled:false,forceMerge:false});
  if(r.body)r.body.cancel().catch(()=>{});
  if(r.ok) return 'used';
  if(r.status===429 || r.status===401 || r.status===403) return 'retry'; // explicit rejection, no mutation
  if(r.status===400 || r.status===409){
    const after=await lookup(env,id);
    return after==='absent' ? 'blocked' : after==='retry'?'reconcile':after;
  }
  return 'reconcile';
}

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = b => btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const un64 = b => Uint8Array.from(atob(b.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0));
const key = (env, use) => crypto.subtle.importKey('raw',un64(env.MINA_QA_TOKEN_KEY),'AES-GCM',false,[use]);
async function seal(env, p) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(HOST)},await key(env,'encrypt'),enc.encode(JSON.stringify(p)));
  return b64(iv) + '.' + b64(new Uint8Array(ct));
}
async function open(env, token) {
  if (!/^[\w-]{16}\.[\w-]{20,600}$/.test(token)) return null;
  try {
    const [iv,ct] = token.split('.').map(un64);
    const p = JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(HOST)},await key(env,'decrypt'),ct)));
    if (!Number.isSafeInteger(p.exp) || p.exp <= Date.now() ||
        typeof p.id !== 'string' || !/^[\w-]{43}$/.test(p.id) ||
        !['it','en'].includes(p.lang) || p.email !== env['MINA_QA_EMAIL_'+p.lang.toUpperCase()]) return null;
    return p;
  } catch { return null; }
}
const labels = {
  it:{test:'MINA | Prova di conferma',confirm:'Conferma iscrizione',copy:'Ci siamo quasi. Conferma il tuo indirizzo per ricevere l’avviso di lancio di MINA.',sent:'Controlla la tua casella di posta',done:'Iscrizione di prova confermata',fail:'Prova non completata',consent:'Accetto di ricevere questa email di prova.'},
  en:{test:'MINA | Confirmation test',confirm:'Confirm subscription',copy:'Almost there. Confirm your email to receive the MINA launch notice.',sent:'Check your inbox',done:'Test subscription confirmed',fail:'Test not completed',consent:'I agree to receive this test email.'},
};
function postJson(url,headers,payload) {return providerFetch(url,{method:'POST',headers,body:JSON.stringify(payload)});}
async function providerFetch(url, options, inspect) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    // Older Pages compatibility dates reject the 'error' mode before any HTTP request.
    const response = await fetch(url, {...options,redirect:'manual',signal:controller.signal});
    // Never follow a redirect with provider credentials and never use its Location.
    if (response.type==='opaqueredirect' || response.redirected || (response.status>=300 && response.status<400)) {
      if (response.body) response.body.cancel().catch(()=>{});
      throw new TypeError('Unexpected provider redirect');
    }
    return inspect ? await inspect(response) : response;
  }
  finally {clearTimeout(timer);}
}
export async function onRequest({request,env}) {
  const u = new URL(request.url);
  const auth = request.headers.get('Cf-Access-Authenticated-User-Email')?.toLowerCase();
  if (u.origin !== 'https://'+HOST || env.MINA_RESEND_QA !== 'true' ||
      !env.MINA_QA_OPERATOR || auth !== env.MINA_QA_OPERATOR.toLowerCase() ||
      !request.headers.get('Cf-Access-Jwt-Assertion')) return new Response('Not found',{status:404});
  if (!env.MINA_QA_CONFIRM_DB?.prepare || !env.MINA_QA_RESEND_KEY || !env.MINA_QA_BREVO_KEY || !/^[\w-]{43}$/.test(env.MINA_QA_TOKEN_KEY||'') ||
      !/^[1-9]\d{0,8}$/.test(env.MINA_QA_BREVO_LIST||'') ||
      !env.MINA_QA_EMAIL_IT || !env.MINA_QA_EMAIL_EN) return page('it','Prova non configurata','',503);
  const l = u.searchParams.get('lang') === 'en' ? 'en' : 'it';
  const labelsFor = labels[l];
  const fail = (lang = l, status = 400, step = 'input') => page(lang,labels[lang].fail,'<p>QA: '+step+'</p>',status);
  if (request.method === 'GET') {
    if (u.searchParams.get('confirm')==='1') return landing(l);
    return page(l,labelsFor.test,'<nav><a href="'+HOME+'?lang=it">Italiano</a> | <a href="'+HOME+'?lang=en">English</a></nav>'+
      '<form method="post" action="'+HOME+'"><input type="hidden" name="lang" value="'+l+'"><label>Email <input required type="email" name="email" maxlength="254"></label>'+
      '<p><label><input required name="consent" type="checkbox" value="yes"> '+esc(labelsFor.consent)+'</label></p><button>Invia / Send</button></form>');
  }
  if (request.method !== 'POST' || request.headers.get('Origin') !== u.origin ||
      !request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return fail(l,403,'request');
  const reader = request.body?.getReader();
  if (!reader) return fail(l,400,'body');
  const bytes = new Uint8Array(2000);
  let used = 0, data;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (used + value.length > bytes.length) {
        await reader.cancel();
        return fail(l,413,'body-size');
      }
      bytes.set(value,used); used += value.length;
    }
    if (!used) return fail(l,400,'body-empty');
    data = new URLSearchParams(dec.decode(bytes.subarray(0,used)));
  } catch { return fail(l,400,'body-read'); }
  let step = 'confirm-token';
  try {
    if(data.has('token')) {
      const token=String(data.get('token'));
      const p=await open(env,token);
      if(!p) return fail();
      const db=env.MINA_QA_CONFIRM_DB;
      const hash=await digest(p.id), owner=crypto.randomUUID(), now=Date.now();
      const claim=await db.prepare(sql.claim).bind(now+LEASE,owner,hash,now,now).first();
      if(!claim){
        const row=await db.prepare(sql.state).bind(hash).first();
        if (row?.state==='busy' || row?.state==='retry' || row?.state==='reconcile')
          return page(p.lang,labels[p.lang].fail,form(p.lang,token,'<p>Attendi e riprova / Wait and retry.</p>'),409);
        return fail(p.lang,409,'link-unavailable');
      }
      let outcome;
      try { outcome=await enroll(env,p,claim,db,hash,owner); }
      catch { outcome='reconcile'; }
      const finalized=await db.prepare(sql.finish).bind(outcome,['retry','reconcile'].includes(outcome)?Date.now()+QUIET:0,outcome==='reconcile'?1:0,hash,owner).run();
      if(finalized.meta?.changes!==1) return fail(p.lang,503,'confirmation-pending');
      if(outcome==='retry' || outcome==='reconcile')
        return page(p.lang,labels[p.lang].fail,form(p.lang,token,'<p>Attendi e riprova. Se il link scade, chiedine uno nuovo. / Wait and retry. If the link expires, request a new one.</p>'),503);
      return outcome==='used' ? page(p.lang,labels[p.lang].done,'') : fail(p.lang,409,'link-unavailable');
    }
    const lang=data.get('lang');
    if(lang!=='it' && lang!=='en') return fail();
    const tx=labels[lang], email=String(data.get('email')||'').trim().toLowerCase();
    if(data.get('consent')!=='yes'||email!==env['MINA_QA_EMAIL_'+lang.toUpperCase()]) return fail(lang,403,'test-address');
    const time=Date.now();
    step = 'generate-link';
    const db=env.MINA_QA_CONFIRM_DB, id=b64(crypto.getRandomValues(new Uint8Array(32))), exp=time+TTL;
    await sweep(db,time);
    const t=await seal(env,{email,lang,exp,id});
    const issued=await db.prepare(sql.issue).bind(await digest(id),exp).run();
    if(issued.meta?.changes!==1) return fail(lang,503,'token-store');
    const link='https://'+HOST+HOME+'?confirm=1&lang='+lang+'#'+t;
    step = 'resend-network';
    const r=await postJson('https://api.resend.com/emails',
      {Authorization:'Bearer '+env.MINA_QA_RESEND_KEY,'Content-Type':'application/json'},
      {from:SENDER,to:[email],subject:tx.test,
        text:tx.copy+'\n\n'+tx.confirm+': '+link,
        html:'<h1>MINA</h1><p>'+esc(tx.copy)+'</p><p><a href="'+esc(link)+'">'+esc(tx.confirm)+'</a></p>'});
    return r.ok ? page(lang,tx.sent,'') : fail(lang,502,'resend-'+r.status);
  } catch {return fail(l,502,step);}
}
