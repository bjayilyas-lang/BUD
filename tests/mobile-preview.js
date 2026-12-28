
const routes=['overview','transactions','cards','budgets','stats','pilot','subscriptions','projects','imports','settings'];
const width=document.getElementById('width'),results=document.getElementById('results'),run=document.getElementById('run');let preview;
document.getElementById('open').onclick=()=>{preview=window.open('../#overview','bud-mobile-test','popup,width='+width.value+',height=800');run.disabled=!preview;results.textContent=preview?'Fenêtre ouverte.':'Fenêtre bloquée par le navigateur.'};
run.onclick=async()=>{if(!preview||preview.closed)return;run.disabled=true;let failures=[],checks=0;
try{
 for(const r of routes){preview.location.hash=r;await new Promise(resolve=>setTimeout(resolve,150));
  const doc=preview.document,actual=preview.innerWidth,scroll=doc.documentElement.scrollWidth;
  checks++;if(!doc.querySelector('main h1')||doc.body.dataset.page!==r||scroll>actual+1)failures.push(r+' : '+scroll+' / '+actual+' px, page '+doc.body.dataset.page);
 }
 results.textContent=checks+' vérifications à '+preview.innerWidth+' px · '+(failures.length?failures.length+' anomalies\n'+failures.join('\n'):'aucun débordement horizontal détecté.');
} catch(e){results.textContent='Échec : '+e.message} finally{run.disabled=false;try{preview.location.hash='overview'}catch{}}
};
