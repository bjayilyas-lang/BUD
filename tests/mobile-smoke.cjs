const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BUD_TEST_URL||'http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 const routes=['overview','transactions','cards','budgets','stats','pilot','subscriptions','projects','imports','settings'];
 for(const width of [320,375,390,430,768,1280]){
  await p.setViewportSize({width,height:844});
  for(const route of routes){
   await p.goto(base+'/#'+route);await p.locator('main h1').waitFor();
   const layout=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,wide:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2&&getComputedStyle(e).position!=='absolute'&&e.getBoundingClientRect().width>0).slice(0,8).map(e=>e.className)}));
   assert.ok(layout.scroll<=layout.width+1,`${width} ${route} ${JSON.stringify(layout)}`);
  }
 }
 await p.setViewportSize({width:390,height:844});await p.goto(base+'/#overview');
 assert.equal(await p.locator('#quick-form').isVisible(),false);
 const first=await p.locator('.deck-card.selected').getAttribute('data-card-select');
 await p.getByRole('button',{name:'Carte suivante'}).click();assert.notEqual(await p.locator('.deck-card.selected').getAttribute('data-card-select'),first);
 await p.locator('#mobile-add').click();assert.equal(await p.locator('#quick-form').isVisible(),true);
 await p.locator('#quick-amount').fill('12,34');assert.match(await p.locator('#quick-review').innerText(),/12,34/);
 await p.locator('[data-quick-cat]').first().click();assert.equal(await p.locator('#quick-form').isVisible(),true);
 await p.locator('#mobile-quick-toggle').click();assert.equal(await p.locator('#quick-form').isVisible(),false);
 await p.locator('.month-picker .picker-trigger').first().click();assert.equal(await p.locator('.month-picker .picker-pop').first().isVisible(),true);
 const box=await p.locator('.month-picker .picker-pop').first().boundingBox();assert.ok(box.x>=0&&box.x+box.width<=391,JSON.stringify(box));
 await p.locator('.picker-current').click();
 await p.locator('#mobile-more').click();assert.equal(await p.locator('#sidebar').evaluate(e=>e.inert),false);
 await p.locator('#sidebar [data-page="stats"]').click();assert.match(await p.locator('main h1').innerText(),/Statistiques/);
 await p.locator('.mobile-nav [data-page="budgets"]').click();
 await p.locator('.pocket-panel [data-action^="deposit:"]').first().click();
 await p.locator('[data-amount="25"]').click();assert.equal(await p.locator('#amount').inputValue(),'25');
 await p.locator('#close-modal').click();
 await p.locator('#mobile-more').click();await p.locator('#sidebar [data-page="imports"]').click();
 await p.getByRole('button',{name:'Ticket de caisse'}).click();await p.locator('textarea').fill('CARREFOUR\n28/12/2026\nTOTAL TTC 24,50');
 await p.getByRole('button',{name:'Extraire les informations'}).click();await p.getByRole('button',{name:'Préremplir la transaction express'}).click();
 assert.equal(await p.locator('#quick-form').isVisible(),true);assert.match(await p.locator('#quick-review').innerText(),/24,50/);
 await p.setViewportSize({width:1280,height:900});await p.goto(base+'/#overview');assert.equal(await p.locator('#quick-form').isVisible(),true);assert.equal(await p.locator('.mobile-nav').isVisible(),false);
 assert.deepEqual(errs,[]);await browser.close();
 console.log('60 contrôles de largeur, navigation tactile, carrousel, saisie, calendrier, pochette, ticket et bureau : OK');
})().catch(err=>{console.error(err);process.exit(1)});
