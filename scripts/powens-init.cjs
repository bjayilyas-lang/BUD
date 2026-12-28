'use strict';
// Run once on your own secure machine after creating a Powens client.
// Supply environment variables securely, not as command history arguments.
// Output is a permanent sensitive access token: keep it in Vercel secrets only.
(async()=>{
 const domain=String(process.env.POWENS_DOMAIN||'').trim().replace(/\.biapi\.pro$/,'');
 const client_id=process.env.POWENS_CLIENT_ID,client_secret=process.env.POWENS_CLIENT_SECRET;
 if(!/^[a-z0-9][a-z0-9-]{0,62}$/.test(domain)||!/^\d+$/.test(client_id||'')||!client_secret)throw Error('Configure POWENS_DOMAIN, POWENS_CLIENT_ID et POWENS_CLIENT_SECRET.');
 const res=await fetch('https://'+domain+'.biapi.pro/2.0/auth/init',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_id,client_secret}),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('Initialisation refusée par Powens.');
 const data=await res.json();if(typeof data.auth_token!=='string')throw Error('Jeton non disponible.');
 process.stdout.write(data.auth_token+'\n');
})().catch(err=>{process.stderr.write(err.message+'\n');process.exitCode=1});
