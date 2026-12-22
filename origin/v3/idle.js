// NEON ARCADE V3 — Idle Lab (fixed)
'use strict';
(function(){
const NQ=window.NQ;
let tickInterval=null;

const UPGRADES=[
  {key:'upgSpeed',  name:'Reactor Speed',    desc:'+20% gen rate/level', base:30, mult:1.5},
  {key:'upgCap',    name:'Storage Tank',     desc:'+50 max stored/level', base:25, mult:1.45},
  {key:'upgYield',  name:'Refinement Yield', desc:'+18% output/level',   base:40, mult:1.6},
];
function upCost(key){ return Math.round(UPGRADES.find(u=>u.key===key).base * Math.pow(UPGRADES.find(u=>u.key===key).mult, NQ.save.idle[key]||0)); }

function renderIdleTab(){
  const el=document.getElementById('tab-idle'); if(!el) return;
  // tick offline time on render
  NQ.idleTick();
  const s=NQ.save;
  const stored=s.idle.stored, cap=NQ.idleCap(), rate=NQ.idleRate(), yld=NQ.idleYield();
  const pct=Math.min(100,(stored/cap)*100);

  el.innerHTML=`
    <div class="tp-header">
      <div class="tp-title pixel" style="font-size:13px;">⏱ IDLE LAB</div>
      <div style="font-size:12px;color:var(--gold);">QUARTERS: <span id="idle-coins">${s.coins}</span></div>
    </div>
    <div style="font-size:10px;color:var(--dim);margin-bottom:12px;line-height:1.7;">
      Reactor drips quarters passively — even offline. Upgrade to increase rate and storage.
      Rate: <span style="color:var(--cyan)">${(rate*yld).toFixed(2)}Q/s</span> · Cap: <span style="color:var(--cyan)">${cap}Q</span>
    </div>
    <div style="background:#000;border:2px solid #3a3260;border-radius:8px;padding:18px;text-align:center;margin-bottom:12px;font-size:40px;">⚛</div>
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
      <span style="font-size:9px;color:var(--dim);white-space:nowrap;">STORED</span>
      <div style="flex:1;height:14px;background:#000;border:1px solid #3a3260;border-radius:7px;overflow:hidden;">
        <div id="idle-fill" style="height:100%;background:linear-gradient(90deg,var(--gold),#ff7b2e);width:${pct}%;transition:width .4s;"></div>
      </div>
      <span id="idle-stored" style="font-size:9px;color:var(--gold);white-space:nowrap;">${Math.floor(stored)}/${cap}</span>
    </div>
    <button class="btn cyan" id="idle-collect" style="width:100%;margin-bottom:16px;">COLLECT ${Math.floor(stored)}Q</button>
    <div class="section-label">UPGRADES</div>
    <div id="idle-upgrades"></div>
  `;

  const wrap=document.getElementById('idle-upgrades');
  UPGRADES.forEach(u=>{
    const level=NQ.save.idle[u.key]||0, cost=upCost(u.key);
    const row=document.createElement('div');
    row.className='upgrade-row';
    row.innerHTML=`
      <div class="ur-info">
        <div class="ur-name">${u.name} — Lv.${level}</div>
        <div class="ur-desc">${u.desc}</div>
      </div>
      <button class="btn gold" ${s.coins<cost?'disabled':''}>BUY ${cost}Q</button>
    `;
    row.querySelector('button').onclick=()=>{
      const c2=upCost(u.key);
      if(NQ.save.coins<c2) return;
      NQ.save.coins-=c2;
      NQ.save.idle[u.key]=(NQ.save.idle[u.key]||0)+1;
      NQ.writeSave();
      if(window.NQ.refreshCoinHud) window.NQ.refreshCoinHud();
      renderIdleTab();
    };
    wrap.appendChild(row);
  });

  document.getElementById('idle-collect').onclick=()=>{
    const amt=NQ.idleCollect();
    document.getElementById('idle-coins').textContent=NQ.save.coins;
    document.getElementById('idle-fill').style.width='0%';
    document.getElementById('idle-stored').textContent=`0/${NQ.idleCap()}`;
    document.getElementById('idle-collect').textContent=`COLLECT 0Q`;
    if(window.NQ.refreshCoinHud) window.NQ.refreshCoinHud();
  };

  // live tick while tab open — single interval, replace on re-render
  if(tickInterval) clearInterval(tickInterval);
  tickInterval=setInterval(()=>{
    NQ.idleTick();
    const st=NQ.save.idle.stored, cp=NQ.idleCap();
    const f=document.getElementById('idle-fill'), stEl=document.getElementById('idle-stored'), cb=document.getElementById('idle-collect');
    if(f) f.style.width=Math.min(100,(st/cp)*100)+'%';
    if(stEl) stEl.textContent=`${Math.floor(st)}/${cp}`;
    if(cb) cb.textContent=`COLLECT ${Math.floor(st)}Q`;
  },1000);
}

window.NQ.renderIdleTab=renderIdleTab;
window.NQ.idleTickOffline=NQ.idleTick;
})();
