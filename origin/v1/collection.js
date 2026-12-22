// ============================================================
// NEON QUARTERS — collection tab
// ============================================================
'use strict';
(function(){
const { save, writeSave, SKIN_DEFS, RELIC_DEFS } = window.NQ;

function renderCollectionTab(){
  const el = document.getElementById('tab-collection');
  el.innerHTML = `
    <div class="tp-header">
      <div class="tp-title pixel">📜 COLLECTION</div>
      <div class="tp-coins">RUNS: ${save.totalRuns} · BEST WAVE: ${save.bestWave}</div>
    </div>

    <div style="font-size:11px; color:var(--cyan); margin-bottom:8px; font-weight:bold;">SKINS</div>
    <div class="item-grid" id="skin-grid" style="margin-bottom:22px;"></div>

    <div style="font-size:11px; color:var(--cyan); margin-bottom:8px; font-weight:bold;">RELICS (permanent, stack across runs)</div>
    <div class="item-grid" id="relic-grid"></div>
  `;

  const skinGrid = document.getElementById('skin-grid');
  for(const id in SKIN_DEFS){
    const def = SKIN_DEFS[id];
    const owned = save.ownedSkins.includes(id);
    const card = document.createElement('div');
    card.className = `item-card ${owned?'owned rarity-'+def.rarity:'locked'}`;
    card.innerHTML = `
      <div class="ic-icon" style="color:${def.palette.body}">●</div>
      <div class="ic-name">${def.name}</div>
      <div style="color:var(--dim); text-transform:uppercase; font-size:8px;">${def.rarity}</div>
      ${owned ? `<button class="btn ${save.equippedSkin===id?'cyan':''}" data-id="${id}" style="margin-top:6px;">${save.equippedSkin===id?'EQUIPPED':'EQUIP'}</button>` : '<div style="font-size:8px; color:var(--dim); margin-top:6px;">LOCKED</div>'}
    `;
    if(owned){
      card.querySelector('button').onclick = ()=>{
        save.equippedSkin = id;
        writeSave();
        renderCollectionTab();
      };
    }
    skinGrid.appendChild(card);
  }

  const relicGrid = document.getElementById('relic-grid');
  for(const id in RELIC_DEFS){
    const def = RELIC_DEFS[id];
    const level = save.relicLevels[id]||0;
    const owned = level>0;
    const card = document.createElement('div');
    card.className = `item-card ${owned?'owned rarity-'+def.rarity:'locked'}`;
    card.innerHTML = `
      <div class="ic-icon">${def.icon}</div>
      <div class="ic-name">${def.name}</div>
      <div style="color:var(--dim); text-transform:uppercase; font-size:8px;">${def.rarity}</div>
      ${owned ? `<div class="ic-stack">x${level} stacks</div><div style="font-size:8px; color:var(--dim); margin-top:4px;">${def.desc}</div>` : '<div style="font-size:8px; color:var(--dim); margin-top:6px;">LOCKED</div>'}
    `;
    relicGrid.appendChild(card);
  }
}

window.NQ.renderCollectionTab = renderCollectionTab;
})();
