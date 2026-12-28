'use strict';
// Single-owner, read-only Enable Banking gateway. No provider credential or raw response reaches the browser.
const crypto=require('node:crypto');
const ORIGIN='https://bud-two.vercel.app',SESSION='__Host-budbank',FLOW='__Host-budbankflow',LINKS='__Host-budbanklinks';
const TTL=8*3600,STATE_TTL=1800,LINK_TTL=90*86400;
const digest=value=>crypto.createHash('sha256').update(String(value)).digest('hex');
const eq=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;return crypto.timingSafeEqual(Buffer.from(digest(a),'hex'),Buffer.from(digest(b),'hex'))};
const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
function configuration(env=process.env){
 const mode=env.BUD_BANK_MODE,prod=mode==='production';
 const app=String((prod?env.ENABLE_BANKING_PRODUCTION_APP_ID:env.ENABLE_BANKING_APP_ID)||''),key=(prod?env.BUD_BANK_PRODUCTION_ACCESS_KEY:env.BUD_BANK_ACCESS_KEY)||'',secret=(prod?env.BUD_BANK_PRODUCTION_SESSION_SECRET:env.BUD_BANK_SESSION_SECRET)||'';
 let privateKey;try{privateKey=crypto.createPrivateKey(String((prod?env.ENABLE_BANKING_PRODUCTION_PRIVATE_KEY:env.ENABLE_BANKING_PRIVATE_KEY)||'').replace(/\\n/g,'\n'));if(privateKey.asymmetricKeyType!=='rsa'||privateKey.asymmetricKeyDetails.modulusLength<2048)privateKey=null}catch{}
 const ready=Boolean(['sandbox','production'].includes(mode)&&uuid(app)&&privateKey&&(/^[a-f0-9]{64}$/i.test(key)||(prod&&/^[!-~]{32,128}$/.test(key)&&/[A-Z]/.test(key)&&/[a-z]/.test(key)&&/[0-9]/.test(key)&&/[^A-Za-z0-9]/.test(key)&&new Set(key).size>=16))&&/^[a-f0-9]{64}$/i.test(secret)&&!eq(key,secret));
 return {ready,app,mode,key,secret,privateKey};
}
function signed(secret,kind,ttl,now=Date.now()){
 const payload=Buffer.from(JSON.stringify({kind,exp:Math.floor(now/1000)+ttl,nonce:crypto.randomBytes(24).toString('hex')})).toString('base64url');
 return payload+'.'+crypto.createHmac('sha256',secret).update(payload).digest('base64url');
}
function valid(value,c,kind,now=Date.now()){
 if(typeof value!=='string'||value.length>500)return false;
 const [body,signature,extra]=value.split('.');if(!body||!signature||extra)return false;
 const expected=crypto.createHmac('sha256',c.secret).update(body).digest('base64url');if(!eq(signature,expected))return false;
 try{const p=JSON.parse(Buffer.from(body,'base64url').toString('utf8'));return p.kind===kind&&Number.isInteger(p.exp)&&p.exp>Math.floor(now/1000)}catch{return false}
}
const cookie=(name,value,maxAge)=>name+'='+value+'; Path=/; Max-Age='+maxAge+'; HttpOnly; Secure; SameSite=Lax';
function cookies(req){return Object.fromEntries(String(req.headers.cookie||'').split(';').map(s=>s.trim().split(/=(.*)/s).slice(0,2)).filter(a=>a.length===2))}
function send(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data))}
function redirect(res,status){res.statusCode=303;res.setHeader('Location',ORIGIN+'/?bank='+status+'#banks');res.end()}
function clean(s,max=80){return String(s??'').replace(/[A-Z]{2}\d{2}(?:[A-Z0-9][ ]?){10,32}/gi,'••••').replace(/(?:\d[ -]?){12,34}/g,'••••').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,max)}
function id(domain,kind,val){return digest(domain+':'+kind+':'+val).slice(0,32)}
function cents(n){if(n==null||n===''||typeof n==='boolean')return null;const t=String(n);if(!/^-?\d{1,10}(?:\.\d{1,2})?$/.test(t))return null;const [whole,fraction='']=t.replace(/^-/,'').split('.'),v=Number(whole)*100+Number(fraction.padEnd(2,'0'));return Number.isSafeInteger(v)?(t.startsWith('-')?-v:v):null}
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s}
function jwt(c,now=Date.now()){
 const iat=Math.floor(now/1000),enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const claim=enc({typ:'JWT',alg:'RS256',kid:c.app})+'.'+enc({iss:'enablebanking.com',aud:'api.enablebanking.com',iat,exp:iat+300});
 return claim+'.'+crypto.sign('RSA-SHA256',Buffer.from(claim),c.privateKey).toString('base64url');
}
function seal(c,links){
 const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',Buffer.from(c.secret,'hex'),iv);
 cipher.setAAD(Buffer.from(c.app+':'+c.mode));
 const body=Buffer.concat([cipher.update(JSON.stringify(links),'utf8'),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url');
}
function unseal(c,value){try{
 if(!value||value.length>3500)return [];
 const b=Buffer.from(value,'base64url'),cipher=crypto.createDecipheriv('aes-256-gcm',Buffer.from(c.secret,'hex'),b.subarray(0,12));
 cipher.setAAD(Buffer.from(c.app+':'+c.mode));cipher.setAuthTag(b.subarray(12,28));
 const ls=JSON.parse(Buffer.concat([cipher.update(b.subarray(28)),cipher.final()]).toString('utf8'));
 return Array.isArray(ls)?ls.filter(x=>uuid(x?.session)&&typeof x.bank==='string'&&x.bank.length<=100&&Date.parse(x.until)>Date.now()).slice(0,8):[];
 }catch{return []}}
async function provider(c,path,fetcher=fetch,method='GET',body){
 const base='https://api.enablebanking.com',url=new URL(path,base);
 // Only account information and consent operations; strictly no payment APIs.
 if(url.origin!==base||!(method==='GET'&&/^\/(aspsps|application|sessions\/[a-f0-9-]+|accounts\/[a-f0-9-]+\/(details|balances|transactions))$/i.test(url.pathname)||method==='POST'&&['/auth','/sessions'].includes(url.pathname)||method==='DELETE'&&/^\/sessions\/[a-f0-9-]+$/i.test(url.pathname)))throw Error('provider_path');
 const res=await fetcher(url,{method,headers:{Authorization:'Bearer '+jwt(c),Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000)});
 if(!res.ok){const e=Error('provider');e.status=res.status;throw e}
 return res.json();
}
async function banks(c,fetcher=fetch){
 const x=await provider(c,c.mode==='production'?'/aspsps?country=FR&psu_type=personal&service=AIS':'/aspsps?psu_type=personal&service=AIS',fetcher);
 return (Array.isArray(x.aspsps)?x.aspsps:[]).filter(a=>typeof a.name==='string'&&a.name.length<=100&&/^[A-Z]{2}$/.test(a.country)&&(c.mode==='sandbox'||/revolut|cr[eé]dit agricole/i.test(a.name))).map(a=>({name:a.name,country:a.country,validity:Number(a.maximum_consent_validity)||86400})).slice(0,100);
}
function normalize(c,account,balances,rawTx,bank){
 if(!uuid(account?.uid)||typeof account.identification_hash!=='string'||!account.identification_hash||account.usage==='ORGA'||!(/^[A-Z]{3}$/.test(account.currency||'')))return null;
 const aid=id(c.app,'account',account.identification_hash),curr=account.currency;
 const bs=(Array.isArray(balances)?balances:[]).filter(b=>b.balance_amount?.currency===curr);
 const bal=bs.find(b=>b.balance_type==='CLBD')||bs.find(b=>b.balance_type==='ITBD')||bs.find(b=>b.balance_type==='CLAV')||bs[0];
 const row={id:aid,name:clean(bank+' · '+(account.name||account.product||'Compte courant')),currency:curr,balance:curr==='EUR'?cents(bal?.balance_amount?.amount):null,lastUpdate:clean(bal?.reference_date||bal?.last_change_date_time,32)||null,issue:false};
 const seen=new Set(),transactions=[];
 for(const t of rawTx){
 const raw=cents(t?.transaction_amount?.amount),date=t?.booking_date||t?.transaction_date||t?.value_date;
 if(curr!=='EUR'||t?.transaction_amount?.currency!=='EUR'||raw===null||raw===0||!validDate(date)||!['CRDT','DBIT'].includes(t.credit_debit_indicator)||typeof t.entry_reference!=='string'||!t.entry_reference)continue;
 const amount=Math.abs(raw)*(t.credit_debit_indicator==='DBIT'?-1:1),key=id(c.app,'tx',aid+':'+t.entry_reference);
 if(seen.has(key))continue;seen.add(key);
 transactions.push({id:key,account:aid,date,label:clean((Array.isArray(t.remittance_information)?t.remittance_information.join(' '):'')||(amount<0?t.creditor?.name:t.debtor?.name),60)||'Opération bancaire',amount,pending:t.status!=='BOOK',type:clean(t.bank_transaction_code?.description,30)});
 }
 return {row,transactions};
}
async function snapshot(c,links,fetcher=fetch){
 const first=new Date();first.setUTCDate(first.getUTCDate()-90);const min=first.toISOString().slice(0,10),accounts=[],transactions=[],connections=[];
 let truncated=false;
 for(const link of links){
 let session;try{session=await provider(c,'/sessions/'+link.session,fetcher)}catch{connections.push({bank:clean(link.bank),issue:true});continue}
 const live=session.status==='AUTHORIZED';connections.push({bank:clean(link.bank),issue:!live,until:link.until});if(!live)continue;
 const ids=(Array.isArray(session.accounts)?session.accounts:[]).filter(uuid);if(ids.length>6)truncated=true;
 const items=await Promise.all(ids.slice(0,6).map(async uid=>{try{
 const detail=await provider(c,'/accounts/'+uid+'/details',fetcher);
 if(detail.cash_account_type&&detail.cash_account_type!=='CACC')return null;
 const balance=await provider(c,'/accounts/'+uid+'/balances',fetcher);
 let tx=[],next=null;const visited=new Set();
 for(let i=0;i<3;i++){const q=new URLSearchParams({date_from:min,transaction_status:'BOOK'});if(next)q.set('continuation_key',next);
 const p=await provider(c,'/accounts/'+uid+'/transactions?'+q,fetcher);
 if(!Array.isArray(p.transactions))throw Error('provider_shape');
 tx.push(...p.transactions);next=typeof p.continuation_key==='string'?p.continuation_key:null;
 if(!next)break;if(visited.has(next)||i===2){truncated=true;break}visited.add(next)}
 return normalize(c,{...detail,uid},balance.balances,tx,link.bank);
 }catch{truncated=true;return null}}));
 for(const item of items.filter(Boolean)){if(accounts.some(a=>a.id===item.row.id))continue;accounts.push(item.row);transactions.push(...item.transactions)}
 }
 transactions.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 return {accounts,transactions,connections,truncated,fetchTime:new Date().toISOString(),mode:c.mode};
}
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Pragma','no-cache');res.setHeader('Vary','Cookie');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');
 const c=configuration(),url=new URL(req.url,ORIGIN),action=url.searchParams.get('action')||(url.searchParams.has('state')&&(url.searchParams.has('code')||url.searchParams.has('error'))?'callback':'status'),jar=cookies(req),authorized=c.ready&&valid(jar[SESSION],c,'session');
 if(req.method==='GET'&&action==='status')return send(res,200,{configured:c.ready,authenticated:authorized,mode:c.ready?c.mode:null});
 if(!c.ready)return send(res,503,{error:'Connexion bancaire non configurée.'});
 if(action==='callback'&&req.method==='GET'){
  res.setHeader('Set-Cookie',cookie(FLOW,'',0));
  const state=url.searchParams.get('state');
  if(!authorized||!valid(state,c,'flow')||!eq(jar[FLOW],state))return redirect(res,'expired');
  const code=url.searchParams.get('code');if(!code||url.searchParams.has('error')||code.length>2048)return redirect(res,'cancelled');
  try{const data=await provider(c,'/sessions',fetch,'POST',{code});
   if(!uuid(data.session_id)||data.psu_type!=='personal'||typeof data.aspsp?.name!=='string'||!Date.parse(data.access?.valid_until))return redirect(res,'cancelled');
   const bank=data.aspsp.name.slice(0,100);if(c.mode==='production'&&!/revolut|cr[eé]dit agricole/i.test(bank))return redirect(res,'cancelled');
   const ls=unseal(c,jar[LINKS]).filter(x=>x.bank!==bank);ls.push({session:data.session_id,bank,until:data.access.valid_until});
   res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(LINKS,seal(c,ls.slice(-8)),LINK_TTL)]);
   return redirect(res,'returned');
  }catch{return redirect(res,'cancelled')}
 }
 if(req.method==='POST'){
  if(req.headers.origin!==ORIGIN||!String(req.headers['content-type']||'').startsWith('application/json'))return send(res,403,{error:'Origine non autorisée.'});
  if(action==='unlock'){
   let body=req.body;try{if(typeof body==='string')body=JSON.parse(body)}catch{return send(res,400,{error:'Requête invalide.'})}
   if(!body||typeof body.key!=='string'||body.key.length!==c.key.length||!eq(body.key,c.key))return send(res,401,{error:'Code d’accès incorrect.'});
   res.setHeader('Set-Cookie',cookie(SESSION,signed(c.secret,'session',TTL),TTL));return send(res,200,{authenticated:true,mode:c.mode});
  }
  if(action==='lock'){res.setHeader('Set-Cookie',[cookie(SESSION,'',0),cookie(FLOW,'',0)]);return send(res,200,{authenticated:false})}
 }
 if(!authorized)return send(res,401,{error:'Déverrouille l’espace bancaire.'});
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return send(res,403,{error:'Origine non autorisée.'});
 try{
  const links=unseal(c,jar[LINKS]);
  if(action==='snapshot'&&req.method==='GET')return send(res,200,await snapshot(c,links));
  if(action==='banks'&&req.method==='GET')return send(res,200,{banks:await banks(c)});
  if(action==='connect'&&req.method==='POST'){
   let body=req.body;if(typeof body==='string')body=JSON.parse(body);
   const options=await banks(c),bank=options.find(x=>x.name===body?.name&&x.country===body?.country);
   if(!bank)return send(res,400,{error:'Choisis une banque disponible.'});
   const state=signed(c.secret,'flow',STATE_TTL);
   const data=await provider(c,'/auth',fetch,'POST',{access:{valid_until:new Date(Date.now()+Math.min(90*86400,bank.validity)*1000-60000).toISOString()},aspsp:{name:bank.name,country:bank.country},state,redirect_url:ORIGIN+'/api/bank',psu_type:'personal',language:'fr'});
   const u=new URL(data.url);if(u.origin!=='https://auth.enablebanking.com')throw Error('provider_url');
   res.setHeader('Set-Cookie',cookie(FLOW,state,STATE_TTL));return send(res,200,{url:u.href});
  }
  if(action==='disconnect'&&req.method==='POST'){
   let body=req.body;if(typeof body==='string')body=JSON.parse(body);
   const link=links.find(x=>x.bank===body?.bank);if(!link)return send(res,400,{error:'Connexion introuvable.'});
   await provider(c,'/sessions/'+link.session,fetch,'DELETE');
   res.setHeader('Set-Cookie',cookie(LINKS,seal(c,links.filter(x=>x.session!==link.session)),LINK_TTL));return send(res,200,{ok:true});
  }
  return send(res,405,{error:'Action indisponible.'})
 }catch(e){return send(res,e.status===401||e.status===403?502:503,{error:'Le fournisseur bancaire ne répond pas ou nécessite une reconnexion. Réessaie ou gère la connexion.'})}
}
module.exports=handler;
module.exports._test={configuration,signed,valid,cents,normalize,snapshot,provider,jwt,seal,unseal,banks};
