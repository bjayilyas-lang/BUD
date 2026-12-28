'use strict';
// Single-owner, read-only Powens gateway. No provider credential or raw response reaches the browser.
const crypto=require('node:crypto');
const ORIGIN='https://bud-two.vercel.app',SESSION='__Host-budbank',FLOW='__Host-budbankflow';
const TTL=8*3600,STATE_TTL=1800;
const digest=value=>crypto.createHash('sha256').update(String(value)).digest('hex');
const eq=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;return crypto.timingSafeEqual(Buffer.from(digest(a),'hex'),Buffer.from(digest(b),'hex'))};
function configuration(env=process.env){
 const domain=String(env.POWENS_DOMAIN||'').trim().replace(/\.biapi\.pro$/,'');
 const mode=env.BUD_BANK_MODE;
 const key=env.BUD_BANK_ACCESS_KEY||'',secret=env.BUD_BANK_SESSION_SECRET||'';
 const client=String(env.POWENS_CLIENT_ID||''),token=String(env.POWENS_USER_TOKEN||'');
 const ready=['sandbox','production'].includes(mode)&&/^[a-z0-9][a-z0-9-]{0,62}$/.test(domain)&&/^\d+$/.test(client)&&token.length>=20&&/^[a-f0-9]{64}$/i.test(key)&&/^[a-f0-9]{64}$/i.test(secret)&&!eq(key,secret);
 return {ready,domain,mode,client,token,key,secret,connectors:String(env.POWENS_CONNECTOR_IDS||'').split(',').map(x=>x.trim()).filter(x=>/^\d+$/.test(x)).join(',')};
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
function normalize(c,rawAccounts,rawTx){
 const accountMap=new Map(),accounts=[];
 for(const a of rawAccounts){
  if(!Number.isSafeInteger(a?.id)||a.deleted||a.disabled||a.display===false)continue;
  const curr=typeof a.currency==='string'?a.currency:a.currency?.id;
  if(!/^[A-Z]{3}$/.test(curr||''))continue;
  const row={id:id(c.domain,'account',a.id),name:clean(a.name||a.original_name)||'Compte bancaire',currency:curr,balance:curr==='EUR'?cents(a.balance):null,lastUpdate:typeof a.last_update==='string'?a.last_update.slice(0,32):null,issue:Boolean(a.error)};
  accounts.push(row);accountMap.set(a.id,row);
 }
 const transactions=[],seen=new Set();
 for(const t of rawTx){
  const a=accountMap.get(t?.id_account),amount=cents(t?.value);
  if(!a||!Number.isSafeInteger(t.id)||!validDate(t.date)||t.deleted||t.active===false||amount===null||amount===0||a.currency!=='EUR')continue;
  const key=id(c.domain,'tx',t.id);if(seen.has(key))continue;seen.add(key);
  transactions.push({id:key,account:a.id,date:t.date,label:clean(t.simplified_wording||t.wording||t.original_wording,60)||'Opération bancaire',amount,pending:Boolean(t.coming),type:clean(t.type,30)});
 }
 transactions.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 return {accounts,transactions};
}
async function provider(c,path,fetcher=fetch){
 const base='https://'+c.domain+'.biapi.pro',url=new URL(path,base);
 if(url.origin!==base||!url.pathname.startsWith('/2.0/'))throw Error('provider_path');
 const res=await fetcher(url,{headers:{Authorization:'Bearer '+c.token,Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!res.ok){const e=Error('provider');e.status=res.status;throw e}
 return res.json();
}
async function snapshot(c,fetcher=fetch){
 const data=await provider(c,'/2.0/users/me/accounts',fetcher),accounts=Array.isArray(data.accounts)?data.accounts:[];
 const first=new Date();first.setUTCDate(first.getUTCDate()-90);const min=first.toISOString().slice(0,10);
 let path='/2.0/users/me/transactions?limit=500&filter=date&min_date='+min,tx=[],truncated=false;
 if(accounts.length){const visited=new Set();for(let i=0;path&&i<6;i++){
  if(visited.has(path)){truncated=true;break}visited.add(path);
  const page=await provider(c,path,fetcher).catch(e=>{if(e.status===409)return {transactions:[]};throw e});
  if(!Array.isArray(page.transactions))throw Error('provider_shape');
  tx.push(...page.transactions);
  const link=page._links?.next;path=typeof link==='string'?link:typeof link?.href==='string'?link.href:null;
  if(page.transactions.length===500&&!path)truncated=true;
  if(i===5&&path)truncated=true;
 }}
 return {...normalize(c,accounts,tx),truncated,fetchTime:new Date().toISOString(),mode:c.mode};
}
function webview(c,flow,code,state){
 const u=new URL('https://webview.powens.com/fr/'+flow);
 u.search=new URLSearchParams({domain:c.domain+'.biapi.pro',client_id:c.client,redirect_uri:ORIGIN+'/api/bank?action=callback',code,state});
 if(flow==='connect'){u.searchParams.set('connector_capabilities','bank');u.searchParams.set('account_types','checking');if(c.connectors)u.searchParams.set('connector_ids',c.connectors)}
 return u.href
}
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Pragma','no-cache');res.setHeader('Vary','Cookie');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');
 const c=configuration(),url=new URL(req.url,ORIGIN),action=url.searchParams.get('action')||'status',jar=cookies(req),authorized=c.ready&&valid(jar[SESSION],c,'session');
 if(req.method==='GET'&&action==='status')return send(res,200,{configured:c.ready,authenticated:authorized,mode:c.ready?c.mode:null});
 if(!c.ready)return send(res,503,{error:'Connexion bancaire non configurée.'});
 if(action==='callback'&&req.method==='GET'){
  res.setHeader('Set-Cookie',cookie(FLOW,'',0));
  const state=url.searchParams.get('state');
  if(!authorized||!valid(state,c,'flow')||!eq(jar[FLOW],state))return redirect(res,'expired');
  return redirect(res,url.searchParams.has('error')?'cancelled':'returned');
 }
 if(req.method==='POST'){
  if(req.headers.origin!==ORIGIN||!String(req.headers['content-type']||'').startsWith('application/json'))return send(res,403,{error:'Origine non autorisée.'});
  if(action==='unlock'){
   let body=req.body;try{if(typeof body==='string')body=JSON.parse(body)}catch{return send(res,400,{error:'Requête invalide.'})}
   if(!body||typeof body.key!=='string'||body.key.length!==64||!eq(body.key,c.key))return send(res,401,{error:'Code d’accès incorrect.'});
   res.setHeader('Set-Cookie',cookie(SESSION,signed(c.secret,'session',TTL),TTL));return send(res,200,{authenticated:true,mode:c.mode});
  }
  if(action==='lock'){res.setHeader('Set-Cookie',[cookie(SESSION,'',0),cookie(FLOW,'',0)]);return send(res,200,{authenticated:false})}
 }
 if(!authorized)return send(res,401,{error:'Déverrouille l’espace bancaire.'});
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return send(res,403,{error:'Origine non autorisée.'});
 try{
  if(action==='snapshot'&&req.method==='GET')return send(res,200,await snapshot(c));
  if(['connect','manage'].includes(action)&&req.method==='POST'){
   const temp=await provider(c,'/2.0/auth/token/code?type=singleAccess');if(typeof temp.code!=='string'||!temp.code)throw Error('provider_code');
   const state=signed(c.secret,'flow',STATE_TTL);res.setHeader('Set-Cookie',cookie(FLOW,state,STATE_TTL));
   return send(res,200,{url:webview(c,action,temp.code,state)});
  }
  return send(res,405,{error:'Action indisponible.'})
 }catch(e){return send(res,e.status===401||e.status===403?502:503,{error:'Le fournisseur bancaire ne répond pas ou nécessite une reconnexion. Réessaie ou gère la connexion.'})}
}
module.exports=handler;
module.exports._test={configuration,signed,valid,cents,normalize,snapshot,webview,provider};
