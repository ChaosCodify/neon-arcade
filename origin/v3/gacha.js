// NEON ARCADE V3 — Gacha tab
'use strict';
(function(){
const NQ=window.NQ;
const P1=50, P10=450;
const CAT_ICONS={body:'◈',hat:'▲',aura:'○',trail:'~',glow:'◉',enemyTheme:'☠',relic:'◆'};
const CAT_NAMES={body:'Body Skin',hat:'Hat',aura:'Aura',trail:'Trail',glow:'Glow FX',enemyTheme:'Enemy Theme',relic:'Relic'};

function renderGachaTab(){
  const el=document.getElementById('tab-gacha'); if(!el) return;
  const s=NQ.save;
  el.innerHTML=`
    <div class="tp-header">
      <div class="tp-title pixel" style="font-size:13px;">🎰 GACHA MACHINE</div>
      <div style="font-size:12px;color:var(--gold);">QUARTERS: <span id="gc-coins">${s.coins}</span></div>
    </div>
    <div style="font-size:10px;color:var(--dim);margin-bottom:12px;line-height:1.7;">
      Drops: Body · Hat · Aura · Trail · Glow FX · Enemy Themes · Relics<br>
      Pity: Epic+ guaranteed every 20 pulls. Streak: <span style="color:var(--cyan)">${s.pity}/20</span>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
      <button class="btn gold" id="gc-p1">PULL ×1 — ${P1}Q</button>
      <button class="btn gold" id="gc-p10">PULL ×10 — ${P10}Q</button>
    </div>
    <div id="gc-results" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;"></div>
    <div class="section-label">RATES</div>
    <div style="font-size:10px;color:var(--dim);line-height:2;">
      <span style="color:#9a9ac0">■ Common 50%</span> &nbsp;
      <span style="color:var(--cyan)">■ Rare 30%</span> &nbsp;
      <span style="color:#b06bff">■ Epic 16%</span> &nbsp;
      <span style="color:var(--gold)">■ Legendary 4%</span>
    </div>
  `;
  document.getElementById('gc-p1').onclick=()=>pull(1);
  document.getElementById('gc-p10').onclick=()=>pull(10);
}

function pull(n){
  const s=NQ.save;
  const cost=n===1?P1:P10;
  if(s.coins<cost){ flashInsuff(); return; }
  s.coins-=cost;
  const results=[];
  for(let i=0;i<n;i++) results.push(NQ.doPull());
  NQ.writeSave();
  document.getElementById('gc-coins').textContent=s.coins;
  if(window.NQ.refreshCoinHud) window.NQ.refreshCoinHud();
  const wrap=document.getElementById('gc-results'); wrap.innerHTML='';
  const RARITY_COLORS={common:'#6c6c8a',rare:'#08d9d6',epic:'#b06bff',legendary:'#ffd700'};
  results.forEach(({item,isNew,rarity})=>{
    const card=document.createElement('div');
    const col=RARITY_COLORS[rarity]||'#6c6c8a';
    card.style.cssText=`width:110px;background:var(--panel2);border:2px solid ${col};border-radius:8px;padding:8px;text-align:center;animation:popIn .3s ease;box-shadow:0 0 ${rarity==='legendary'?'16px':'6px'} ${col}55;`;
    const icon=item.def?.icon||(CAT_ICONS[item.kind]||'?');
    card.innerHTML=`
      <div style="font-size:8px;color:var(--dim);margin-bottom:2px;">${CAT_ICONS[item.kind]||''} ${CAT_NAMES[item.kind]||item.kind}</div>
      <div style="font-size:26px;">${icon}</div>
      <div style="font-size:9px;color:#eaeaea;font-weight:bold;margin:3px 0;">${item.def?.name||item.id}</div>
      <div style="font-size:7px;color:${col};text-transform:uppercase;">${rarity}</div>
      <div style="font-size:8px;color:${isNew?'#ffd700':'var(--dim)'};">${isNew?'★ NEW':'duplicate'}</div>
    `;
    wrap.appendChild(card);
  });
}

function flashInsuff(){
  const b=document.getElementById('gc-p1'); if(!b) return;
  b.style.opacity='0.5'; b.textContent='NOT ENOUGH Q!';
  setTimeout(()=>{ b.style.opacity=''; b.textContent=`PULL ×1 — ${P1}Q`; },700);
}

window.NQ.renderGachaTab=renderGachaTab;
})();
