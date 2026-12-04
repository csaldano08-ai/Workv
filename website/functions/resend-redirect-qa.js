// Temporary preview-only A/B. No credentials, personal data or response bodies.
const HOST='mina-waitlist-preview-legal.getmina.pages.dev';
function name(e) { return /^[A-Za-z]{1,45}Error$|^Error$/.test(e?.name ?? '') ? e.name : 'Other'; }
function safe(e) {
  const m=String(e?.message ?? '');
  // Return only fixed descriptions, never raw exception text.
  if (/redirect/i.test(m) && /implement|support|invalid|enum|not a valid|not allowed/i.test(m)) return 'Redirect option unsupported or invalid';
  if (/redirect/i.test(m)) return 'Redirect-related exception';
  if (/abort/i.test(m)) return 'Request aborted';
  if (/network|fetch/i.test(m)) return 'Network/fetch exception';
  return m ? 'Other exception (message withheld)' : null;
}
async function probe(redirect) {
  const start=Date.now(), controller=new AbortController();
  let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;controller.abort();},10000);
  try {
    const r=await fetch('https://api.resend.com/emails',{
      method:'POST',headers:{'Content-Type':'application/json'},body:'{}',
      redirect,signal:controller.signal
    });
    const data={status:r.status, ms:Date.now()-start, exception:null,message:null,cause:null,
      aborted:controller.signal.aborted,timedOut,redirect:[301,302,303,307,308].includes(r.status)||r.redirected,hasLocation:r.headers.has('location')};
    if(r.body) r.body.cancel().catch(()=>{});
    return data;
  } catch(e) {
    return {status:null,ms:Date.now()-start,exception:name(e),message:safe(e),
      cause:e?.cause ? {name:name(e.cause),message:safe(e.cause)}:null,aborted:controller.signal.aborted,timedOut,redirect:null,hasLocation:null};
  } finally {clearTimeout(timer);}
}
export async function onRequest({request}) {
  if (new URL(request.url).origin!=='https://'+HOST || request.method!=='GET' ||
      !request.headers.get('Cf-Access-Authenticated-User-Email') ||
      !request.headers.get('Cf-Access-Jwt-Assertion')) return new Response('Not found',{status:404});
  const A=await probe('manual'), B=await probe('error');
  return Response.json({probe:'MINA redirect A/B',A,B},{headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
}
