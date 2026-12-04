// Temporary preview-only dry run; no email, authorization or response body.
async function postJson(url, headers, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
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
export async function onRequest({request}) {
  if (new URL(request.url).origin!=='https://mina-waitlist-preview-legal.getmina.pages.dev' ||
      request.method!=='GET'||!request.headers.get('Cf-Access-Authenticated-User-Email') ||
      !request.headers.get('Cf-Access-Jwt-Assertion')) return new Response('Not found',{status:404});
  const started=Date.now();
  let result;
  try {
    const r=await postJson('https://api.resend.com/emails',{'Content-Type':'application/json'},{});
    result={status:r.status,ms:Date.now()-started,redirect:r.redirected,hasLocation:r.headers.has('location')};
    if(r.body)r.body.cancel().catch(()=>{});
  } catch(e) {result={status:null,ms:Date.now()-started,error:e?.name==='TypeError'?'TypeError':e?.name==='AbortError'?'AbortError':'Other'};}
  return Response.json({probe:'MINA corrected request',...result},{headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
}
