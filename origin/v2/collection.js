// ============================================================
// NEON QUARTERS — collection tab (8 categories)
// ============================================================
'use strict';
(function(){
const { save, writeSave, BODY_DEFS, HAT_DEFS, AURA_DEFS, TRAIL_DEFS,
        GLOW_DEFS, GRID_THEME_DEFS, ENEMY_THEME_DEFS, RELIC_DEFS,
        isOwned, ownedArray } = window.NQ;

const SECTIONS = [
  { key:'body',       label:'Body Skins',   defs:BODY_DEFS,        slot:'body',       equippable:true  },
  { key:'hat',        label:'Hats',          defs:HAT_DEFS,         slot:'hat',        equippable:true  },
  { key:'aura',       label:'Auras',         defs:AURA_DEFS,        slot:'aura',       equippable:true  },
  { key:'trail',      label:'Trails',        defs:TRAIL_DEFS,       slot:'trail',      equippable:true  },
  { key:'glow',       label:'Glow FX',       defs:GLOW_DEFS,        slot:'glow',       equippable:true  },
  { key:'gridTheme',  label:'Grid Themes',   defs:GRID_THEME_DEFS,  slot:'gridTheme',  equippable:true  },
  { key:'enemyTheme', label:'Enemy Themes',  defs:ENEMY_THEME_DEFS, slot:'enemyTheme', equippable:true  },
  { key:'relic',      label:'Relics',        defs:RELIC_DEFS,       slot:null,         equippable:false },
];

// preview icon per category
function previewIcon(kind, id, def){
  if(kind==='body'){
    const col=def.palette?.body||'#08d9d6';
    return `<div class="ic-icon" style="color:${col}">◈</div>`;
  }
  if(kind==='hat')        return `<div class="ic-icon">▲</div>`;
  if(kind==='aura')       return `<div class="ic-icon" style="color:#b06bff">○</div>`;
  if(kind==='trail')      return `<div class="ic-icon" style="color:${def.color&&def.color!=='cycle'&&def.color!=='usa'&&def.color!=='prism'?def.color:'#ffd700'}">~</div>`;
  if(kind==='glow')       return `<div class="ic-icon">◉</div>`;
  if(kind==='gridTheme')  return `<div class="ic-icon">▦</div>`;
  if(kind==='enemyTheme') return `<div class="ic-icon">☠</div>`;
  if(kind==='relic')      return `<div class="ic-icon">${def.icon||'◆'}</div>`;
  return `<div class="ic-icon">?</div>`;
}

function renderCollectionTab(){
  const el=document.getElementById('tab-collection');
  el.innerHTML=`
    <div class="tp-header">
      <div class="tp-title pixel">📜 COLLECTION</div>
      <div class="tp-coins">RUNS: ${save.totalRuns} · BEST WAVE: ${save.bestWave}</div>
    </div>
  `;

  SECTIONS.forEach(sec=>{
    const totalCount=Object.keys(sec.defs).length;
    const ownedCount=Object.keys(sec.defs).filter(id=>isOwned(sec.key,id)).length;

    const header=document.createElement('div');
    header.className='section-label';
    header.textContent=`${sec.label} — ${ownedCount}/${totalCount}`;
    el.appendChild(header);

    const grid=document.createElement('div');
    grid.className='item-grid';

    for(const id in sec.defs){
      const def=sec.defs[id];
      const owned=isOwned(sec.key,id);
      const equipped=sec.equippable&&save.equipped[sec.slot]===id;
      const level=sec.key==='relic'?(save.relicLevels[id]||0):0;

      const card=document.createElement('div');
      card.className=`item-card ${owned?'owned rarity-'+def.rarity:'locked'}`;

      let extraInfo='';
      if(sec.key==='relic'&&owned) extraInfo=`<div class="ic-stack">×${level} stacks</div><div style="font-size:7px;color:var(--dim);margin-top:3px;line-height:1.3">${def.desc}</div>`;
      else if(owned&&sec.equippable){
        extraInfo=`<button class="btn ${equipped?'cyan':''}" style="font-size:7px;padding:3px 8px;margin-top:5px;">${equipped?'EQUIPPED':'EQUIP'}</button>`;
      } else if(!owned){
        extraInfo='<div style="font-size:8px;color:var(--dim);margin-top:5px;">LOCKED</div>';
      }

      card.innerHTML=`
        ${previewIcon(sec.key, id, def)}
        <div class="ic-name">${def.name}</div>
        <div style="font-size:7px;color:var(--dim);text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px;">${def.rarity}</div>
        ${extraInfo}
      `;

      if(owned&&sec.equippable){
        const btn=card.querySelector('button');
        if(btn) btn.onclick=()=>{
          save.equipped[sec.slot]=id;
          writeSave();
          renderCollectionTab();
        };
      }
      grid.appendChild(card);
    }
    el.appendChild(grid);
  });
}

window.NQ.renderCollectionTab=renderCollectionTab;
})();
