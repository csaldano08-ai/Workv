import { readFileSync } from 'node:fs';
const SOURCE=readFileSync(new URL('../functions/resend-qa.js',import.meta.url),'utf8');
const SCHEMA=readFileSync(new URL('./mina-confirmation.sql',import.meta.url),'utf8');

import { DatabaseSync } from 'node:sqlite';
import { strict as assert } from 'node:assert';
const {onRequest} = await import('data:text/javascript;base64,'+Buffer.from(SOURCE).toString('base64'));
const origin='https://'+SOURCE.match(/const HOST = '([^']+)'/)[1];
const email='sample@example.invalid', operator='operator@example.invalid', secret='synthetic-resend-sentinel', brevo='synthetic-brevo-sentinel';
let clock=1700000000000;
const realNow=Date.now;
Date.now=()=>clock;
const sql=new DatabaseSync(':memory:');sql.exec(SCHEMA);
const db={prepare(q){return {bind(...params){return {async run(){return {meta:{changes:Number(sql.prepare(q).run(...params).changes)}}},async first(){return sql.prepare(q).get(...params)??null}}}}}};
const env={MINA_QA_CONFIRM_DB:db,MINA_RESEND_QA:'true',MINA_QA_OPERATOR:operator,MINA_QA_EMAIL_IT:email,MINA_QA_EMAIL_EN:'other@example.invalid',MINA_QA_TOKEN_KEY:Buffer.alloc(32,42).toString('base64url'),MINA_QA_RESEND_KEY:secret,MINA_QA_BREVO_KEY:brevo,MINA_QA_BREVO_LIST:'42'};
let link, creates=0, lookups=0, sends=0, mode='ok', pause, records=new Map(), headersSent;
const calls=[];
globalThis.fetch=async (url, opts)=>{
 assert.equal(opts.redirect,'manual');
 if(url==='https://api.resend.com/emails'){
   sends++; const payload=JSON.parse(opts.body); link=payload.text.split(' ').at(-1); headersSent=opts.headers;
   assert.equal(payload.to[0],email); return Response.json({id:'simulated'});
 }
 if(url.startsWith('https://api.brevo.com/v3/contacts/')){
   lookups++; const id=new URL(url).pathname.split('/').at(-1);
   const p=Array.from(records.values()).find(p=>p.ext_id===id);
   return p ? Response.json({listIds:p.listIds,emailBlacklisted:false}) : new Response(null,{status:404});
 }
 assert.equal(url,'https://api.brevo.com/v3/contacts'); creates++;
 const p=JSON.parse(opts.body); assert.equal(p.updateEnabled,false); assert.equal(p.forceMerge,false);assert.deepEqual(p.listIds,[42]);
 if(pause) await pause;
 if(mode==='reject')return new Response(null,{status:429});
 if(mode==='before')throw new DOMException('synthetic timeout','AbortError');
 if(records.has(p.email)) return new Response(null,{status:400});
 records.set(p.email,p);
 if(mode==='after')throw new DOMException('synthetic timeout','AbortError');
 return Response.json({id:1},{status:201});
};
function request(path, fields) {
 const headers={'Cf-Access-Authenticated-User-Email':operator,'Cf-Access-Jwt-Assertion':'synthetic'};
 if(fields){headers.Origin=origin;headers['Content-Type']='application/x-www-form-urlencoded';}
 return onRequest({request:new Request(origin+path,{method:fields?'POST':'GET',headers,body:fields?new URLSearchParams(fields):undefined}),env});
}
async function issue(){
 const r=await request('/resend-qa?lang=it',{lang:'it',email,consent:'yes'});assert.equal(r.status,200);
 const u=new URL(link);assert.equal(u.searchParams.has('t'),false);assert.ok(u.hash);
 return {token:u.hash.slice(1),path:u.pathname+u.search};
}
const confirm=token=>request('/resend-qa',{token});
const reset=()=>{records.clear();mode='ok';pause=null;creates=lookups=sends=0;clock+=16*60*1000;};
let passed=0;
async function test(label,fn){reset();try{await fn();process.stdout.write('PASS '+label+'\n');passed++;}catch(e){process.stdout.write('FAIL '+label+' '+e.name+'\n');process.exitCode=1;}}
const safeConsole=Object.fromEntries(['log','info','warn','error','debug'].map(k=>[k,console[k]]));
for(const k of Object.keys(safeConsole)) console[k]=(...args)=>calls.push(args.map(x=>typeof x==='string'?x:'object').join(' '));
await test('01 valid',async()=>{const {token}=await issue();assert.equal((await confirm(token)).status,200);assert.equal(creates,1);assert.equal(records.size,1);});
await test('02 expiry at 15 min',async()=>{const {token}=await issue();clock+=900000;assert.notEqual((await confirm(token)).status,200);assert.equal(creates,0);});
await test('03 altered token',async()=>{const {token}=await issue();assert.notEqual((await confirm((token[0]==='A'?'B':'A')+token.slice(1))).status,200);assert.equal(creates,0);});
await test('04 already used and contact removed',async()=>{const {token}=await issue();assert.equal((await confirm(token)).status,200);assert.equal((await confirm(token)).status,409);records.clear();assert.equal((await confirm(token)).status,409);assert.equal(creates,1);});
await test('05 concurrent confirmation',async()=>{const {token}=await issue();let resolve;pause=new Promise(r=>resolve=r);const p=confirm(token);
 for(let i=0;i<200 && creates===0;i++) await new Promise(r=>setImmediate(r));
 assert.equal(creates,1);const concurrent=await confirm(token);assert.equal(concurrent.status,409);resolve();assert.equal((await p).status,200);assert.equal(creates,1);});
await test('06 temporary provider rejection and explicit retry',async()=>{const {token}=await issue();mode='reject';assert.equal((await confirm(token)).status,503);assert.equal(records.size,0);
 clock+=21000;mode='ok';assert.equal((await confirm(token)).status,200);assert.equal(records.size,1);});
await test('07a timeout after commit reconciles without second write',async()=>{const {token}=await issue();mode='after';assert.equal((await confirm(token)).status,503);assert.equal(records.size,1);
 clock+=21000;mode='ok';assert.equal((await confirm(token)).status,200);assert.equal(creates,1);assert.equal(lookups,1);});
await test('07b timeout before commit and fresh opt-in',async()=>{const {token}=await issue();mode='before';assert.equal((await confirm(token)).status,503);
 clock+=21000;mode='ok';assert.equal((await confirm(token)).status,503);assert.equal(creates,1);clock+=900000;
 assert.notEqual((await confirm(token)).status,200);const fresh=await issue();assert.equal((await confirm(fresh.token)).status,200);assert.equal(records.size,1);});
await test('08 unique email and no update to existing',async()=>{const one=await issue(),two=await issue();assert.equal((await confirm(one.token)).status,200);
 assert.equal((await confirm(two.token)).status,409);assert.equal(records.size,1);assert.equal(creates,2);});
await test('09 scanner GET does not confirm or send',async()=>{const {path,token}=await issue();const r=await request(path);assert.equal(r.status,200);
 assert.ok((await r.text()).includes('disabled'));assert.equal(creates,0);assert.equal(sends,1);assert.equal((await confirm(token)).status,200);});
await test('10 no secrets, token or personal data in app logs or SQL',async()=>{const {token}=await issue();mode='after';await confirm(token);
 assert.equal(calls.length,0);const data=JSON.stringify(sql.prepare('SELECT * FROM mina_qa_confirmation').all());
 for (const x of [email,operator,token,secret,brevo,env.MINA_QA_TOKEN_KEY]) assert.equal(data.includes(x),false);
 assert.equal(headersSent.Authorization,'Bearer '+secret);});
await test('11 expired state cleanup',async()=>{const {token}=await issue();await confirm(token);clock+=960000;await issue();
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM mina_qa_confirmation WHERE expires<=?').get(clock).n,0);assert.notEqual((await confirm(token)).status,200);});
await test('12 revoked membership after uncertain result stays blocked',async()=>{const {token}=await issue();mode='after';await confirm(token);
 records.get(email).listIds=[];clock+=21000;mode='ok';assert.equal((await confirm(token)).status,409);records.clear();assert.equal((await confirm(token)).status,409);assert.equal(creates,1);});
for(const k of Object.keys(safeConsole)) console[k]=safeConsole[k];Date.now=realNow;
process.stdout.write(passed+' / 13 passed\n');
