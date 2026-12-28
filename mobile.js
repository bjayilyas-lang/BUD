'use strict';
// Mobile presentation only: existing records and calculation paths are unchanged.
const mobileQuery=matchMedia('(max-width:760px)');
let mobileQuickOpen=false,mobileLastPage=null,mobileGesture=null;
function mobileMenuSync(){
  const sidebar=document.getElementById('sidebar'),open=sidebar.classList.contains('open');
  sidebar.inert=mobileQuery.matches&&!open;
  document.body.classList.toggle('mobile-menu-open',mobileQuery.matches&&open);
  document.getElementById('mobile-more')?.setAttribute('aria-expanded',String(open&&mobileQuery.matches));
}
function mobileQuickSync(){
  document.body.classList.toggle('mobile-quick-open',mobileQuickOpen);
  const control=document.getElementById('mobile-quick-toggle');
  if(control){control.setAttribute('aria-expanded',String(mobileQuickOpen));control.querySelector('span').textContent=mobileQuickOpen?'Réduire':'Saisir';}
}
function mobileScrollQuick(){
  const panel=document.getElementById('quick-panel');if(!panel)return;
  mobileQuickOpen=true;mobileQuickSync();
  panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  document.getElementById('mobile-quick-toggle')?.focus({preventScroll:true});
}
function mobileAfterRender(){
  document.body.dataset.page=page;
  if(mobileLastPage!==page){mobileQuickOpen=Boolean(quickDraft?.amount||quickDraft?.label);mobileLastPage=page}
  mobileQuickSync();mobileMenuSync();
  document.querySelectorAll('.mobile-nav [data-page]').forEach(b=>{
    const active=b.dataset.page===page;b.classList.toggle('active',active);
    if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  const more=document.getElementById('mobile-more');
  more?.classList.toggle('active',!['overview','transactions','budgets'].includes(page));
  const deck=document.querySelector('.deck');
  if(deck&&state.cards.length){
    const cnt=state.cards.length,idx=Math.max(0,state.cards.findIndex(c=>c.id===activeCard));
    deck.insertAdjacentHTML('beforeend',`<div class="mobile-card-controls"><button type="button" class="icon-btn" data-mobile-card="-1" aria-label="Carte précédente" ${cnt<2?'disabled':''}>‹</button><span aria-live="polite">${idx+1} / ${cnt}</span><button type="button" class="icon-btn" data-mobile-card="1" aria-label="Carte suivante" ${cnt<2?'disabled':''}>›</button></div>`);
  }
}
function mobileChangeCard(step){
  if(state.cards.length<2)return;
  const idx=state.cards.findIndex(c=>c.id===activeCard);
  const next=state.cards[(idx+step+state.cards.length)%state.cards.length];
  const target=[...document.querySelectorAll('.deck-tabs [data-card-select]')].find(b=>b.dataset.cardSelect===next.id);
  target?.click();
}
function mobilePositionPicker(){
  if(!mobileQuery.matches)return;
  const pop=document.querySelector('.premium-picker.open .picker-pop');if(!pop)return;
  const trigger=pop.parentElement.querySelector('.picker-trigger'),r=trigger.getBoundingClientRect();
  const viewport=window.visualViewport;
  const leftEdge=(viewport?.offsetLeft||0)+12,rightEdge=(viewport?.offsetLeft||0)+(viewport?.width||innerWidth)-12;
  const bottom=(viewport?.offsetTop||0)+(viewport?.height||innerHeight)-12;
  const top=(viewport?.offsetTop||0)+12;
  pop.style.left='0px';pop.style.right='auto';pop.style.top='calc(100% + 8px)';pop.style.bottom='auto';
  const base=pop.getBoundingClientRect(),width=Math.min(pop.offsetWidth,rightEdge-leftEdge);
  pop.style.left=Math.max(leftEdge-base.left,Math.min(0,rightEdge-base.left-width))+'px';
  const below=bottom-r.bottom-8,above=r.top-top-8;
  if(below<Math.min(pop.scrollHeight,280)&&above>below){pop.style.top='auto';pop.style.bottom='calc(100% + 8px)';pop.style.maxHeight=Math.max(100,above)+'px'}
  else pop.style.maxHeight=Math.max(100,below)+'px';
}
document.addEventListener('click',e=>{
  if(e.target.closest('#mobile-close-menu')){closeMenu();document.getElementById('mobile-more')?.focus();return}
  if(e.target.closest('#mobile-more')){document.getElementById('menu-toggle').click();return}
  if(e.target.closest('#mobile-add')){
    if(!['overview','transactions'].includes(page))navigate('overview');
    mobileScrollQuick();return;
  }
  if(e.target.closest('#mobile-quick-toggle')){
    mobileQuickOpen=!mobileQuickOpen;mobileQuickSync();if(mobileQuickOpen)mobileScrollQuick();return;
  }
  const card=e.target.closest('[data-mobile-card]');if(card){mobileChangeCard(Number(card.dataset.mobileCard));return}
  if(e.target.closest('.picker-trigger,[data-pick-year]'))requestAnimationFrame(mobilePositionPicker);
});
document.addEventListener('touchstart',e=>{
  if(!mobileQuery.matches||!e.target.closest('.deck-card'))return;
  const t=e.changedTouches[0];mobileGesture={x:t.clientX,y:t.clientY};
},{passive:true});
document.addEventListener('touchend',e=>{
  if(!mobileGesture)return;const start=mobileGesture;mobileGesture=null;
  const t=e.changedTouches[0],x=t.clientX-start.x,y=t.clientY-start.y;
  if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4)mobileChangeCard(x<0?1:-1);
},{passive:true});
document.addEventListener('touchcancel',()=>{mobileGesture=null},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('mobile-menu-open')){closeMenu();document.getElementById('mobile-more')?.focus()}});
mobileQuery.addEventListener('change',()=>{closeMenu();mobileMenuSync();document.querySelectorAll('.picker-pop').forEach(p=>p.removeAttribute('style'))});
window.visualViewport?.addEventListener('resize',()=>{document.body.classList.toggle('mobile-keyboard',mobileQuery.matches&&innerHeight-window.visualViewport.height>130);mobilePositionPicker()});
