// Temporary no-send database smoke check for the protected preview.
export async function onRequest({request,env}) {
  if (new URL(request.url).origin!=='https://mina-waitlist-preview-legal.getmina.pages.dev' ||
      request.method!=='GET'||!request.headers.get('Cf-Access-Authenticated-User-Email') ||
      !request.headers.get('Cf-Access-Jwt-Assertion')) return new Response('Not found',{status:404});
  try {
    const row=await env.MINA_QA_CONFIRM_DB.prepare("SELECT COUNT(*) AS n FROM mina_qa_confirmation").first();
    return Response.json({probe:'MINA D1 readiness',ready:true,empty:row.n===0},{headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
  } catch {return Response.json({probe:'MINA D1 readiness',ready:false},{status:503,headers:{'Cache-Control':'no-store'}});}
}
