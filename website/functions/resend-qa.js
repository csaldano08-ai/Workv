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
    if (!Number.isFinite(p.exp) || p.exp <= Date.now() ||
        !['it','en'].includes(p.lang) || p.email !== env['MINA_QA_EMAIL_'+p.lang.toUpperCase()]) return null;
    return p;
  } catch { return null; }
}
const labels = {
  it:{test:'MINA | Prova di conferma',confirm:'Conferma iscrizione',copy:'Ci siamo quasi. Conferma il tuo indirizzo per ricevere l’avviso di lancio di MINA.',sent:'Controlla la tua casella di posta',done:'Iscrizione di prova confermata',fail:'Prova non completata',consent:'Accetto di ricevere questa email di prova.'},
  en:{test:'MINA | Confirmation test',confirm:'Confirm subscription',copy:'Almost there. Confirm your email to receive the MINA launch notice.',sent:'Check your inbox',done:'Test subscription confirmed',fail:'Test not completed',consent:'I agree to receive this test email.'},
};
async function postJson(url, headers, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    // Older Pages compatibility dates reject the 'error' mode before any HTTP request.
    const response = await fetch(url, {method:'POST', redirect:'manual', signal:controller.signal, headers, body:JSON.stringify(payload)});
    // Never follow a redirect with provider credentials and never use its Location.
    if (response.type==='opaqueredirect' || response.redirected || (response.status>=300 && response.status<400)) {
      if (response.body) response.body.cancel().catch(()=>{});
      throw new TypeError('Unexpected provider redirect');
    }
    return response;
  }
  finally {clearTimeout(timer);}
}
export async function onRequest({request,env}) {
  const u = new URL(request.url);
  const auth = request.headers.get('Cf-Access-Authenticated-User-Email')?.toLowerCase();
  if (u.origin !== 'https://'+HOST || env.MINA_RESEND_QA !== 'true' ||
      !env.MINA_QA_OPERATOR || auth !== env.MINA_QA_OPERATOR.toLowerCase() ||
      !request.headers.get('Cf-Access-Jwt-Assertion')) return new Response('Not found',{status:404});
  if (!env.MINA_QA_RESEND_KEY || !env.MINA_QA_BREVO_KEY || !/^[\w-]{43}$/.test(env.MINA_QA_TOKEN_KEY||'') ||
      !/^[1-9]\d{0,8}$/.test(env.MINA_QA_BREVO_LIST||'') ||
      !env.MINA_QA_EMAIL_IT || !env.MINA_QA_EMAIL_EN) return page('it','Prova non configurata','',503);
  const l = u.searchParams.get('lang') === 'en' ? 'en' : 'it';
  const labelsFor = labels[l];
  const fail = (lang = l, status = 400, step = 'input') => page(lang,labels[lang].fail,'<p>QA: '+step+'</p>',status);
  if (request.method === 'GET') {
    const token = u.searchParams.get('t');
    if (token) {
      const p=await open(env,token);
      if (!p) return fail();
      return page(p.lang,labels[p.lang].confirm,
        '<form method="post" action="'+HOME+'"><input type="hidden" name="token" value="'+esc(token)+'"><button>'+esc(labels[p.lang].confirm)+'</button></form>');
    }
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
      const p=await open(env,String(data.get('token')));
      if(!p) return fail();
      step = 'brevo-network';
      const r=await postJson('https://api.brevo.com/v3/contacts',
        {'api-key':env.MINA_QA_BREVO_KEY,'Content-Type':'application/json'},
        {email:p.email,listIds:[Number(env.MINA_QA_BREVO_LIST)],updateEnabled:true});
      return r.ok ? page(p.lang,labels[p.lang].done,'') : fail(p.lang,502,'brevo-'+r.status);
    }
    const lang=data.get('lang');
    if(lang!=='it' && lang!=='en') return fail();
    const tx=labels[lang], email=String(data.get('email')||'').trim().toLowerCase();
    if(data.get('consent')!=='yes'||email!==env['MINA_QA_EMAIL_'+lang.toUpperCase()]) return fail(lang,403,'test-address');
    const time=Date.now();
    step = 'generate-link';
    const t=await seal(env,{email,lang,exp:time+15*60*1000});
    const link='https://'+HOST+HOME+'?t='+t;
    step = 'resend-network';
    const r=await postJson('https://api.resend.com/emails',
      {Authorization:'Bearer '+env.MINA_QA_RESEND_KEY,'Content-Type':'application/json'},
      {from:SENDER,to:[email],subject:tx.test,
        text:tx.copy+'\n\n'+tx.confirm+': '+link,
        html:'<h1>MINA</h1><p>'+esc(tx.copy)+'</p><p><a href="'+esc(link)+'">'+esc(tx.confirm)+'</a></p>'});
    return r.ok ? page(lang,tx.sent,'') : fail(lang,502,'resend-'+r.status);
  } catch {return fail(l,502,step);}
}
