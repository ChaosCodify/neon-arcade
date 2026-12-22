// ============================================================
// NEON QUARTERS — gacha system
// ============================================================
'use strict';
(function(){
const { save, writeSave, RELIC_DEFS, SKIN_DEFS, rollRarity } = window.NQ;

const PULL_COST = 50;
const PULL10_COST = 450; // slight discount

// build a flat pool of pullable items: skins + relics
function buildPool(){
  const pool = [];
  for(const id in SKIN_DEFS){
    pool.push({ kind:'skin', id, ...SKIN_DEFS[id] });
  }
  for(const id in RELIC_DEFS){
    pool.push({ kind:'relic', id, ...RELIC_DEFS[id] });
  }
  return pool;
}

function poolByRarity(rarity){
  return buildPool().filter(i=>i.rarity===rarity);
}

function doSinglePull(){
  save.pityCounter = (save.pityCounter||0) + 1;
  let rarity;
  // soft pity: guarantee epic+ every 20 pulls
  if(save.pityCounter >= 20){
    rarity = Math.random()<0.8 ? 'epic' : 'legendary';
    save.pityCounter = 0;
  } else {
    rarity = rollRarity();
    if(rarity==='epic' || rarity==='legendary') save.pityCounter = 0;
  }
  let candidates = poolByRarity(rarity);
  if(candidates.length===0) candidates = poolByRarity('common');
  const item = candidates[Math.floor(Math.random()*candidates.length)];

  let isNew = false;
  if(item.kind==='skin'){
    if(!save.ownedSkins.includes(item.id)){
      save.ownedSkins.push(item.id);
      isNew = true;
    }
  } else {
    save.relicLevels[item.id] = (save.relicLevels[item.id]||0) + 1;
    isNew = (save.relicLevels[item.id]===1);
    if(!save.ownedRelics.includes(item.id)) save.ownedRelics.push(item.id);
  }
  return { item, isNew };
}

function renderPullResult(result){
  const { item, isNew } = result;
  const card = document.createElement('div');
  card.className = `pull-result rarity-${item.rarity}`;
  card.innerHTML = `
    <div class="pr-icon">${item.kind==='skin' ? '✦' : item.icon}</div>
    <div class="pr-name">${item.name}</div>
    <div class="pr-rarity">${item.rarity}${item.kind==='relic'?' relic':' skin'}</div>
    ${isNew ? '<div class="pr-new">★ NEW</div>' : '<div class="pr-new" style="color:var(--dim)">duplicate</div>'}
  `;
  return card;
}

function renderGachaTab(){
  const el = document.getElementById('tab-gacha');
  el.innerHTML = `
    <div class="tp-header">
      <div class="tp-title pixel">🎰 GACHA MACHINE</div>
      <div class="tp-coins">QUARTERS: <span id="gacha-coin-display">${save.coins}</span></div>
    </div>
    <div style="font-size:10px; color:var(--dim); margin-bottom:14px; line-height:1.6;">
      Pull for permanent relics (stat boosts that apply to every future run) and cosmetic skins.
      Pity: guaranteed Epic+ every 20 pulls without one. Current pity: ${save.pityCounter||0}/20.
    </div>
    <div style="display:flex; gap:10px; margin-bottom:18px;">
      <button class="btn gold" id="btn-pull1">PULL x1 — ${PULL_COST}q</button>
      <button class="btn gold" id="btn-pull10">PULL x10 — ${PULL10_COST}q</button>
    </div>
    <div class="gacha-row" id="gacha-results"></div>
    <div class="tp-title pixel" style="font-size:12px; margin-bottom:10px;">DROP RATES</div>
    <div style="font-size:10px; color:var(--dim); line-height:1.8;">
      <span style="color:#9a9ac0">Common 55%</span> ·
      <span style="color:var(--cyan)">Rare 30%</span> ·
      <span style="color:#b06bff">Epic 12%</span> ·
      <span style="color:var(--gold)">Legendary 3%</span>
    </div>
  `;
  document.getElementById('btn-pull1').onclick = ()=>{
    if(save.coins < PULL_COST) return flashInsufficient();
    save.coins -= PULL_COST;
    const result = doSinglePull();
    writeSave();
    const resultsEl = document.getElementById('gacha-results');
    resultsEl.innerHTML='';
    resultsEl.appendChild(renderPullResult(result));
    syncHeaderOnly();
  };
  document.getElementById('btn-pull10').onclick = ()=>{
    if(save.coins < PULL10_COST) return flashInsufficient();
    save.coins -= PULL10_COST;
    const resultsEl = document.getElementById('gacha-results');
    resultsEl.innerHTML='';
    for(let i=0;i<10;i++){
      const result = doSinglePull();
      resultsEl.appendChild(renderPullResult(result));
    }
    writeSave();
    syncHeaderOnly();
  };
  function syncHeaderOnly(){
    document.getElementById('gacha-coin-display').textContent = save.coins;
    const pityLine = el.querySelector('div[style*="line-height:1.6"]');
    if(pityLine){
      pityLine.innerHTML = `Pull for permanent relics (stat boosts that apply to every future run) and cosmetic skins.
      Pity: guaranteed Epic+ every 20 pulls without one. Current pity: ${save.pityCounter||0}/20.`;
    }
    if(window.NQ.refreshCoinHud) window.NQ.refreshCoinHud();
  }
  function flashInsufficient(){
    const btn1 = document.getElementById('btn-pull1');
    btn1.style.background = '#ff2e63';
    setTimeout(()=>{ btn1.style.background=''; }, 300);
  }
}

window.NQ.renderGachaTab = renderGachaTab;
})();
