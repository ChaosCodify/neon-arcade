// NEON ARCADE V3 — Collection tab
'use strict';
(function(){
const NQ=window.NQ;
const SECTIONS=[
  {kind:'body',       label:'Body Skins',   defs:NQ.BODY_DEFS,  slot:'body'},
  {kind:'hat',        label:'Hats',          defs:NQ.HAT_DEFS,   slot:'hat'},
  {kind:'aura',       label:'Auras',         defs:NQ.AURA_DEFS,  slot:'aura'},
  {kind:'trail',      label:'Trails',        defs:NQ.TRAIL_DEFS, slot:'trail'},
  {kind:'glow',       label:'Glow FX',       defs:NQ.GLOW_DEFS,  slot:'glow'},
  {kind:'enemyTheme', label:'Enemy Themes',  defs:NQ.ENEMY_DEFS, slot:'enemyTheme'},
  {kind:'relic',      label:'Relics',        defs:NQ.RELIC_DEFS, slot:null},
];
const RARITY_COLORS={common:'#6c6c8a',rare:'#08d9d6',epic:'#b06bff',legendary:'#ffd700'};

function isOwned(kind,id){
  if(kind==='relic') return (NQ.save.relicLevels[id]||0)>0;
  const arr=NQ.save.owned[kind]; return arr&&arr.includes(id);
}
function previewCol(kind,id,def){
  if(kind==='body') return def.pal?.A||'#08d9d6';
  if(kind==='glow') return '#08d9d6';
  return null;
}
function previewIcon(kind,id,def){
  if(kind==='body'){const c=def.pal?.A||'#08d9d6';return `<div style="font-size:22px;color:${c}">◈</div>`;}
  if(kind==='hat') return `<div style="font-size:22px;">▲</div>`;
  if(kind==='aura') return `<div style="font-size:22px;color:#b06bff">○</div>`;
  if(kind==='trail'){const c=def.color&&def.color!=='cycle'&&def.color!=='usa'&&def.color!=='prism'?def.color:'#ffd700';return `<div style="font-size:22px;color:${c}">~</div>`;}
  if(kind==='glow') return `<div style="font-size:22px;color:var(--cyan)">◉</div>`;
  if(kind==='enemyTheme') return `<div style="font-size:22px;">☠</div>`;
  if(kind==='relic') return `<div style="font-size:22px;">${def.icon||'◆'}</div>`;
  return '<div style="font-size:22px;">?</div>';
}

function renderCollectionTab(){
  const el=document.getElementById('tab-collection'); if(!el) return;
  const s=NQ.save;
  el.innerHTML=`
    <div class="tp-header">
      <div class="tp-title pixel" style="font-size:13px;">📜 COLLECTION</div>
      <div style="font-size:10px;color:var(--dim);">Runs: ${s.stats.totalRuns} · Best Wave: ${s.stats.bestSurgeWave}</div>
    </div>
  `;
  SECTIONS.forEach(sec=>{
    const total=Object.keys(sec.defs).length;
    const owned=Object.keys(sec.defs).filter(id=>isOwned(sec.kind,id)).length;
    const hdr=document.createElement('div');
    hdr.className='section-label';
    hdr.textContent=`${sec.label} — ${owned}/${total}`;
    el.appendChild(hdr);
    const grid=document.createElement('div');
    grid.className='item-grid';
    for(const id in sec.defs){
      const def=sec.defs[id];
      const own=isOwned(sec.kind,id);
      const equip=sec.slot&&s.equipped[sec.slot]===id;
      const rc=RARITY_COLORS[def.rarity]||'#6c6c8a';
      const card=document.createElement('div');
      card.className='item-card'+(own?` owned`:' locked');
      card.style.borderColor=own?rc:'#2a2040';
      let extra='';
      if(sec.kind==='relic'&&own){ const lv=s.relicLevels[id]||0; extra=`<div style="color:var(--gold);font-size:8px;">×${lv} stacks</div><div style="color:var(--dim);font-size:7px;margin-top:2px;line-height:1.3">${def.desc}</div>`; }
      else if(own&&sec.slot){ extra=`<button style="margin-top:4px;font-size:7px;padding:3px 8px;background:${equip?'var(--cyan)':''};color:${equip?'#000':'var(--text)'};border:1px solid ${equip?'var(--cyan)':'#3a3260'};border-radius:4px;cursor:pointer;">${equip?'EQUIPPED':'EQUIP'}</button>`; }
      else if(!own){ extra=`<div style="font-size:8px;color:var(--dim);margin-top:4px;">LOCKED</div>`; }
      card.innerHTML=`${previewIcon(sec.kind,id,def)}<div style="font-size:8px;color:#eaeaea;font-weight:bold;margin:2px 0;">${def.name}</div><div style="font-size:7px;color:${rc};text-transform:uppercase;letter-spacing:.5px;">${def.rarity}</div>${extra}`;
      if(own&&sec.slot){
        card.querySelector('button')?.addEventListener('click',()=>{
          s.equipped[sec.slot]=id; NQ.writeSave(); renderCollectionTab();
        });
      }
      grid.appendChild(card);
    }
    el.appendChild(grid);
  });
}

window.NQ.renderCollectionTab=renderCollectionTab;
})();
