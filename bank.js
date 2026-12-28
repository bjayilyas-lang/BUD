'use strict';
// Bank feed is read-only. Data stay in memory until the user chooses to add them to BUD.
let bankStatus=null,bankData=null,bankBusy=false,bankError='',bankAuto=false,bankCutoff='',bankSelection=new Set(),bankLimit=40,bankFilter='all',bankTimer=null,bankOptions=[],bankChoice='';
function bankCandidate(t,data,auto=false,cutoff=''){
 if(!t||t.pending||!Number.isSafeInteger(t.amount)||!t.amount||!pilotDate(t.date))return 'En attente / invalide';
 if((Array.isArray(data.bankImported)&&data.bankImported.includes(t.id))||data.transactions.some(x=>['powens','enable-banking'].includes(x.source)&&x.bankId===t.id))return 'Déjà intégré';
 if(data.transactions.some(x=>x.source!=='enable-banking'&&x.date===t.date&&x.amount===t.amount))return 'Doublon possible';
 if(auto&&(/transfer|virement/i.test(t.type+' '+t.label)||t.date<cutoff))return 'À vérifier manuellement';
 return '';
}
function bankAddRows(rows,data,makeId,auto=false,cutoff=''){
 let count=0;
 for(const t of rows){if(bankCandidate(t,data,auto,cutoff))continue;
  data.transactions.push({id:makeId(),source:'enable-banking',bankId:t.id,bankAccount:t.account,label:t.label,date:t.date,amount:t.amount,category:pilotCategory(t.label,t.amount),card:''});if(!Array.isArray(data.bankImported))data.bankImported=[];data.bankImported.push(t.id);count++;
 }
 return count;
}
function bankMoney(n){return n===null?'—':money(n)}
function bankStatusMessage(){
 if(bankError)return `<p class="bank-error" role="alert">${esc(bankError)}</p>`;
 if(bankBusy)return '<p class="pilot-help" role="status">Synchronisation en cours…</p>';
 return '';
}
function bankPage(){
 const ready=bankStatus?.configured,auth=bankStatus?.authenticated,mode=bankStatus?.mode;
 return `<div class="pilot-page bank-page">${head('Mes banques','Retrouve tes opérations Revolut et Crédit Agricole en lecture seule.',`<button class="btn" data-page="imports">${icon('arrow-down')} Importer un CSV</button>`)}
 <section class="panel bank-hero"><div><span class="pilot-badge good">${icon('shield')} Lecture seule</span><h2>Connecter mes banques</h2><p>Les identifiants bancaires sont saisis dans le parcours officiel du fournisseur, jamais dans BUD. Aucun virement ni paiement possible.</p></div><div class="bank-brands"><div><span class="bank-brand-r">R</span><strong>Revolut</strong><small>Connexion via Enable Banking</small></div><div><span class="bank-brand-ca">${icon('home')}</span><strong>Crédit Agricole</strong><small>Choisis ta caisse régionale</small></div></div></section>
 <div id="bank-content">${bankBody()}</div></div>`;
}
function bankBody(){
 const ready=bankStatus?.configured,auth=bankStatus?.authenticated,mode=bankStatus?.mode;
 if(!bankStatus)return `<section class="panel"><h2>État de la connexion</h2>${bankStatusMessage()}<button class="btn" data-bank="status">Vérifier la disponibilité</button></section>`;
 if(!ready)return `<section class="panel bank-setup"><div class="panel-head"><div><h2>Connexion à configurer</h2><p>Aucun compte bancaire connecté.</p></div>${pilotBadge('Non activée','amber')}</div><p>Le module est prêt à être configuré avec Enable Banking. Crée une application personnelle restreinte et associe uniquement tes propres comptes dans la console du fournisseur.</p><div class="bank-setup-actions"><a class="btn primary" href="https://enablebanking.com/sign-in/" target="_blank" rel="noopener noreferrer">Ouvrir la console Enable Banking ${icon('arrow-right')}</a><button class="btn" data-bank="status">${icon('arrows')} Vérifier la configuration</button></div><p class="pilot-help">En attendant, l’import CSV reste disponible. Ne renseigne jamais tes identifiants de banque dans BUD.</p>${bankStatusMessage()}</section>`;
 if(!auth)return `<section class="panel bank-unlock"><h2>Déverrouiller l’espace bancaire</h2><p>Accès personnel BUD. Utilise le code d’accès dédié configuré sur le serveur, pas ton mot de passe bancaire. Utilise un code unique et long conservé dans ton gestionnaire de mots de passe.</p><form id="bank-access-form"><div class="field"><label for="bank-access-key">Code d’accès BUD</label><input id="bank-access-key" name="key" type="password" maxlength="128" required autocomplete="current-password"></div><button class="btn primary" type="submit" ${bankBusy?'disabled':''}>Déverrouiller</button></form>${bankStatusMessage()}</section>`;
 const d=bankData,rows=d?.transactions||[],accounts=d?.accounts||[],production=mode==='production',shown=rows.filter(t=>bankFilter==='all'||t.account===bankFilter).slice(0,bankLimit);
 const labelFor=t=>accounts.find(a=>a.id===t.account)?.name||'Compte';
 return `<section class="panel bank-connected"><div class="panel-head"><div><h2>Connexions bancaires</h2><p>${production?'Données du fournisseur bancaire':'Environnement de test — aucune opération ajoutée aux budgets'}</p></div>${pilotBadge(production?'Production':'Bac à sable',production?'good':'amber')}</div><div class="bank-setup-actions"><button class="btn primary" data-bank="choose" ${bankBusy?'disabled':''}>${icon('plus')} Relier une banque</button><a class="btn" href="https://enablebanking.com/" target="_blank" rel="noopener noreferrer">Console fournisseur</a><button class="btn" data-bank="refresh" ${bankBusy?'disabled':''}>${icon('arrows')} Actualiser</button><button class="btn" data-bank="lock">Verrouiller</button></div>${bankOptions.length?`<div class="bank-setup-actions"><div class="field"><label for="bank-choice">Choisir ta banque</label><select id="bank-choice">${opts([['','Sélectionner…'],...bankOptions.map((a,i)=>[String(i),a.name+' · '+a.country])],bankChoice)}</select></div><button class="btn primary" data-bank="connect" ${bankChoice===''||bankBusy?'disabled':''}>Continuer vers la banque</button></div>`:''}
 ${(d?.connections||[]).map(x=>`<div class="bank-setup-actions"><strong>${esc(x.bank)}</strong><small>${x.issue?'Reconnexion nécessaire':'Consentement actif'}</small><button class="btn" data-bank-disconnect="${esc(x.bank)}">Révoquer la connexion</button></div>`).join('')}
 ${bankStatusMessage()}<p class="pilot-help">${d?'Flux consulté le '+esc(new Date(d.fetchTime).toLocaleString('fr-FR'))+'. ':''}Actualisation toutes les 5 minutes quand BUD est ouvert et visible. Le fournisseur décide de la fraîcheur des données bancaires.</p></section>
 ${accounts.length?`<div class="bank-account-grid">${accounts.map(a=>`<article class="panel bank-account"><span class="pilot-module-icon">${icon('wallet')}</span><strong>${esc(a.name)}</strong><small>${esc(a.currency)} · ${a.issue?'Connexion à vérifier':'Solde communiqué par la banque'}</small><b class="money">${bankMoney(a.balance)}</b><small>${a.lastUpdate?'Dernière mise à jour : '+esc(a.lastUpdate.slice(0,10)):'Date de mise à jour indisponible'}</small></article>`).join('')}</div>`:'<section class="panel pilot-empty"><strong>Aucun compte disponible</strong><small>Relie une banque ou attends la fin de la première synchronisation. Les connexions sont conservées sur cet appareil.</small></section>'}
 ${accounts.length?`<section class="panel bank-flow"><div class="panel-head"><div><h2>Opérations bancaires</h2><p>90 derniers jours disponibles · euros uniquement</p></div><span class="count">${rows.length}</span></div>${d?.truncated?'<p class="pilot-help">Historique partiel : limite de récupération atteinte.</p>':''}
 <div class="bank-filter-row"><label for="bank-filter">Compte</label><select id="bank-filter">${opts([['all','Tous les comptes'],...accounts.map(a=>[a.id,a.name])],bankFilter)}</select></div>
 ${production?`<div class="bank-auto-box"><div><strong>Intégrer automatiquement les nouvelles opérations</strong><small>À partir du jour choisi, pendant cette session. Les virements et doublons possibles restent à vérifier. Les soldes BUD existants ne sont pas remplacés.</small></div><label class="bank-auto-toggle"><input type="checkbox" id="bank-auto" ${bankAuto?'checked':''}> Activer</label><label for="bank-cutoff">À partir du</label><input id="bank-cutoff" type="date" value="${esc(bankCutoff||today)}" max="${today}" ${bankAuto?'disabled':''}></div>`:'<p class="pilot-help">Import bloqué en mode test pour ne pas mélanger de données fictives à ton budget.</p>'}
 <div class="bank-tx-list">${shown.length?shown.map(t=>{const reason=bankCandidate(t,state);return `<article class="bank-tx"><input type="checkbox" data-bank-select="${esc(t.id)}" aria-label="Sélectionner ${esc(t.label)}" ${bankSelection.has(t.id)?'checked':''} ${!production||reason?'disabled':''}><div><strong>${esc(t.label)}</strong><small>${esc(labelFor(t))} · ${esc(dateLabel(t.date))}${reason?' · '+esc(reason):''}</small></div><b class="money ${state.hide?'':t.amount<0?'negative':'positive'}">${money(t.amount)}</b></article>`}).join(''):'<p class="pilot-help">Aucune opération disponible.</p>'}</div>
 <div class="bank-setup-actions">${shown.length<rows.filter(t=>bankFilter==='all'||t.account===bankFilter).length?'<button class="btn" data-bank="more">Afficher plus</button>':''}${production?'<button class="btn" data-bank="select">Sélectionner les opérations affichées</button><button class="btn primary" data-bank="import" '+(bankSelection.size?'':'disabled')+'>Intégrer la sélection ('+bankSelection.size+')</button>':''}</div>
 <p class="pilot-help">Les opérations en attente, devises non prises en charge et montants identiques à une transaction manuelle sont exclus de l’import automatique. Les cartes ne sont pas déduites des numéros bancaires. Le solde bancaire reste distinct du solde suivi par BUD.</p></section>`:''}`;
}
function bankPaint(){
 if(page!=='banks')return;
 const el=$('#bank-content');if(!el)return;el.innerHTML=bankBody();enhanceSelects(el);
}
async function bankRequest(action,method='GET',body){
 const res=await fetch('/api/bank?action='+encodeURIComponent(action),{method,credentials:'same-origin',cache:'no-store',headers:method==='POST'?{'Content-Type':'application/json'}:{},...(method==='POST'?{body:JSON.stringify(body||{})}:{})});
 let d;try{d=await res.json()}catch{throw Error('Le service bancaire n’est pas encore accessible.')}
 if(!res.ok){if(res.status===401&&action!=='unlock'){bankStatus={...bankStatus,authenticated:false};bankData=null;bankAuto=false;bankSelection.clear()}throw Error(d.error||'Connexion bancaire indisponible.')}
 return d
}
async function bankStatusCheck(){if(bankBusy)return;bankBusy=true;bankError='';bankPaint();try{bankStatus=await bankRequest('status');if(!bankStatus.authenticated){bankData=null;bankAuto=false;bankSelection.clear()}}catch(e){bankError=e.message;bankStatus={configured:false,authenticated:false}}finally{bankBusy=false;bankPaint()}if(bankStatus.authenticated)bankRefresh()}
async function bankRefresh(){
 if(bankBusy||!bankStatus?.authenticated)return;bankBusy=true;bankError='';bankPaint();
 try{
  const snapshot=await bankRequest('snapshot');if(!bankStatus?.authenticated)return;bankData=snapshot;const valid=new Set(bankData.transactions.map(t=>t.id));bankSelection=new Set([...bankSelection].filter(id=>valid.has(id)));
  if(bankAuto&&bankData.mode==='production'){const count=bankAddRows(bankData.transactions,state,uid,true,bankCutoff);if(count){const ok=store();if(page!=='banks')render();if(ok)toast(count+' opération(s) bancaire(s) intégrée(s).')}}
 }catch(e){bankError=e.message}finally{bankBusy=false;bankPaint()}
}
async function bankUnlock(key){if(bankBusy)return;bankBusy=true;bankError='';bankPaint();try{const d=await bankRequest('unlock','POST',{key});bankStatus={configured:true,...d}}catch(e){bankError=e.message}finally{bankBusy=false;bankPaint()}if(bankStatus.authenticated)bankRefresh()}
async function bankChoose(){if(bankBusy)return;bankBusy=true;bankError='';bankPaint();try{const d=await bankRequest('banks');bankOptions=d.banks||[];bankChoice='';if(!bankOptions.length)bankError='Aucune banque disponible dans cette application.'}catch(e){bankError=e.message}finally{bankBusy=false;bankPaint()}}
async function bankLink(){if(bankBusy||bankChoice==='')return;const bank=bankOptions[Number(bankChoice)];if(!bank)return;bankBusy=true;bankError='';bankPaint();try{const d=await bankRequest('connect','POST',{name:bank.name,country:bank.country});const u=new URL(d.url);if(u.origin!=='https://auth.enablebanking.com')throw Error('Lien de connexion invalide.');location.replace(u.href)}catch(e){bankError=e.message;bankBusy=false;bankPaint()}}
async function bankDisconnect(bank){if(bankBusy||!confirm('Révoquer l’accès bancaire à '+bank+' ? Les anciennes opérations importées resteront dans BUD.'))return;bankBusy=true;bankError='';bankPaint();try{await bankRequest('disconnect','POST',{bank});bankData=null;bankSelection.clear()}catch(e){bankError=e.message}finally{bankBusy=false;bankPaint()}await bankRefresh()}
async function bankLock(){try{await bankRequest('lock','POST')}catch(e){bankError=e.message;bankPaint();return}bankStatus={...bankStatus,authenticated:false};bankData=null;bankAuto=false;bankOptions=[];bankChoice='';bankSelection.clear();bankPaint()}
function bankAfterRender(){if(page==='banks'&&!bankStatus&&!bankBusy)bankStatusCheck()}
document.addEventListener('submit',e=>{if(e.target.id!=='bank-access-form')return;e.preventDefault();const key=e.target.elements.key.value;e.target.elements.key.value='';bankUnlock(key)});
document.addEventListener('change',e=>{
 if(e.target.id==='bank-choice'){bankChoice=e.target.value;bankPaint()}
 if(e.target.id==='bank-filter'){bankFilter=e.target.value;bankLimit=40;bankPaint()}
 if(e.target.id==='bank-cutoff')bankCutoff=e.target.value;
 if(e.target.id==='bank-auto'){
  const enabled=e.target.checked;bankCutoff=$('#bank-cutoff').value||today;
  if(enabled&&(!pilotDate(bankCutoff)||bankCutoff>today)){bankError='Choisis une date valide.';bankPaint();return}
  bankAuto=enabled;bankPaint();if(enabled)bankRefresh()
 }
 if(e.target.matches('[data-bank-select]')){const id=e.target.dataset.bankSelect;if(e.target.checked)bankSelection.add(id);else bankSelection.delete(id);const b=$('[data-bank="import"]');if(b){b.disabled=!bankSelection.size;b.textContent='Intégrer la sélection ('+bankSelection.size+')'}}
});
document.addEventListener('click',e=>{
 const rev=e.target.closest('[data-bank-disconnect]');if(rev){bankDisconnect(rev.dataset.bankDisconnect);return}const b=e.target.closest('[data-bank]');if(!b)return;
 const a=b.dataset.bank;
 if(a==='status')bankStatusCheck();else if(a==='refresh')bankRefresh();else if(a==='choose')bankChoose();else if(a==='connect')bankLink();else if(a==='lock')bankLock();
 else if(a==='more'){bankLimit+=40;bankPaint()}
 else if(a==='select'&&bankData?.mode==='production'){
  bankData.transactions.filter(t=>bankFilter==='all'||t.account===bankFilter).slice(0,bankLimit).filter(t=>!bankCandidate(t,state)).forEach(t=>bankSelection.add(t.id));bankPaint()
 }else if(a==='import'&&bankStatus?.authenticated&&bankData?.mode==='production'){
  const count=bankAddRows(bankData.transactions.filter(t=>bankSelection.has(t.id)),state,uid);bankSelection.clear();if(count&&store())toast(count+' opération(s) intégrée(s).');bankPaint()
 }
});
if(typeof window!=='undefined'){
 bankTimer=setInterval(()=>{if(bankStatus?.authenticated&&!document.hidden)bankRefresh()},300000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&bankStatus?.authenticated)bankRefresh()});
 window.addEventListener('DOMContentLoaded',()=>{const p=new URLSearchParams(location.search),result=p.get('bank');if(result){p.delete('bank');history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash);if(result==='returned')toast('Retour du fournisseur : vérifie la connexion.');else toast('Connexion interrompue ou session expirée.');}})
}
