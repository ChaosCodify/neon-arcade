// ============================================================
// NEON QUARTERS — gacha system
// ============================================================
'use strict';
(function(){
const { save, writeSave, rollRarity, buildGachaPool, grantItem, CATEGORY_LABELS } = window.NQ;

const PULL_COST   = 50;
const PULL10_COST = 450;

function poolByRarity(rarity){
  return buildGachaPool().filter(i=>i.rarity===rarity);
}

function doSinglePull(){
  save.pityCounter=(save.pityCounter||0)+1;
  let rarity;
  if(save.pityCounter>=20){ rarity=Math.random()<0.8?'epic':'legendary'; save.pityCounter=0; }
  else { rarity=rollRarity(); if(rarity==='epic'||rarity==='legendary') save.pityCounter=0; }
  let candidates=poolByRarity(rarity);
  if(!candidates.length) candidates=poolByRarity('common');
  const item=candidates[Math.floor(Math.random()*candidates.length)];
  const isNew=grantItem(item.kind, item.id);
  return {item, isNew};
}

const CAT_ICONS = {
  body:'◈', hat:'▲', aura:'○', trail:'~', glow:'◉', gridTheme:'▦', enemyTheme:'☠', relic:'◆'
};

function renderPullCard(result){
  const {item,isNew}=result;
  const card=document.createElement('div');
  card.className=`pull-result rarity-${item.rarity}`;
  const catLabel=CATEGORY_LABELS[item.kind]||item.kind;
  const icon=item.icon||(CAT_ICONS[item.kind]||'?');
  card.innerHTML=`
    <div class="pr-cat">${CAT_ICONS[item.kind]||''} ${catLabel}</div>
    <div class="pr-icon">${icon}</div>
    <div class="pr-name">${item.name}</div>
    <div class="pr-rarity">${item.rarity}</div>
    <div class="pr-new">${isNew?'★ NEW':'duplicate'}</div>
  `;
  if(!isNew) card.querySelector('.pr-new').style.color='var(--dim)';
  return card;
}

function renderGachaTab(){
  const el=document.getElementById('tab-gacha');
  el.innerHTML=`
    <div class="tp-header">
      <div class="tp-title pixel">🎰 GACHA MACHINE</div>
      <div class="tp-coins">QUARTERS: <span id="gacha-coin-display">${save.coins}</span></div>
    </div>
    <div style="font-size:10px;color:var(--dim);margin-bottom:12px;line-height:1.7;">
      Pulls drop Body skins · Hats · Auras · Trails · Glow FX · Grid Themes · Enemy Themes · Relics.<br>
      Pity: guaranteed Epic+ every 20 pulls. Current streak: <span style="color:var(--cyan)">${save.pityCounter||0}/20</span>
    </div>
    <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap;">
      <button class="btn gold" id="btn-pull1">PULL ×1 — ${PULL_COST}q</button>
      <button class="btn gold" id="btn-pull10">PULL ×10 — ${PULL10_COST}q</button>
    </div>
    <div class="gacha-row" id="gacha-results"></div>
    <div class="section-label">DROP RATES</div>
    <div style="font-size:10px;color:var(--dim);line-height:1.9;">
      <span style="color:#9a9ac0">■ Common 50%</span> &nbsp;
      <span style="color:var(--cyan)">■ Rare 30%</span> &nbsp;
      <span style="color:#b06bff">■ Epic 16%</span> &nbsp;
      <span style="color:var(--gold)">■ Legendary 4%</span>
    </div>
  `;

  function syncCoins(){
    const el2=document.getElementById('gacha-coin-display');
    if(el2) el2.textContent=save.coins;
    if(window.NQ.refreshCoinHud) window.NQ.refreshCoinHud();
  }

  document.getElementById('btn-pull1').onclick=()=>{
    if(save.coins<PULL_COST){ flashBtn(); return; }
    save.coins-=PULL_COST;
    const res=doSinglePull(); writeSave();
    const re=document.getElementById('gacha-results'); re.innerHTML='';
    re.appendChild(renderPullCard(res));
    syncCoins();
  };
  document.getElementById('btn-pull10').onclick=()=>{
    if(save.coins<PULL10_COST){ flashBtn(); return; }
    save.coins-=PULL10_COST;
    const re=document.getElementById('gacha-results'); re.innerHTML='';
    for(let i=0;i<10;i++) re.appendChild(renderPullCard(doSinglePull()));
    writeSave(); syncCoins();
  };
  function flashBtn(){
    const b=document.getElementById('btn-pull1');
    b.textContent='NOT ENOUGH Q'; b.style.opacity='0.6';
    setTimeout(()=>{ b.textContent=`PULL ×1 — ${PULL_COST}q`; b.style.opacity=''; },800);
  }
}

window.NQ.renderGachaTab=renderGachaTab;
})();
