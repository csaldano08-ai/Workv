// Temporary read-only reachability test. No auth headers, secrets, email, or response bodies.
const HOST='mina-waitlist-preview-legal.getmina.pages.dev';
export async function onRequest({request}) {
  const u=new URL(request.url);
  if(u.origin!=='https://'+HOST || request.method!=='GET' ||
     !request.headers.get('Cf-Access-Authenticated-User-Email') ||
     !request.headers.get('Cf-Access-Jwt-Assertion')) return new Response('Not found',{status:404});
  async function check(url){
    const c=new AbortController(), timeout=setTimeout(()=>c.abort(),6500), start=Date.now();
    try {
      const r=await fetch(url,{method:'GET',redirect:'manual',signal:c.signal,headers:{Accept:'application/json'}});
      if(r.body)await r.body.cancel().catch(()=>{});
      return {http:r.status,ms:Date.now()-start};
    } catch(err) {
      const message=String(err?.message||'').toLowerCase();
      return {error:c.signal.aborted?'timeout':/dns|resolve/.test(message)?'dns':/tls|ssl|certificate/.test(message)?'tls':/refus|blocked|denied/.test(message)?'connection_denied':/network|fetch/.test(message)?'network':'runtime',ms:Date.now()-start};
    } finally { clearTimeout(timeout); }
  }
  const [resend,control]=await Promise.all([check('https://api.resend.com/emails'),check('https://www.cloudflare.com/cdn-cgi/trace')]);
  return Response.json({probe:'MINA reachability',resend,control},{headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
}
