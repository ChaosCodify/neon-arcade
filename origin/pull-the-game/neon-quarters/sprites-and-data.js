// ============================================================
// NEON QUARTERS — sprites, data, definitions
// ============================================================
'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const W = canvas.width, H = canvas.height;

// ── SAVE ──────────────────────────────────────────────────
// save is defined globally in merged.html
let save = window.save || {};
// NQ namespace
const NQ = window.NQ = window.NQ || {};function rollRarity(){
  const r = Math.random();
  if(r<0.50) return 'common';
  if(r<0.80) return 'rare';
  if(r<0.96) return 'epic';
  return 'legendary';
}
function pickPowerupChoices(n=3){
  const pool = POWERUP_DEFS.slice();
  const out = [];
  for(let i=0;i<n && pool.length>0;i++){
    const idx = Math.floor(Math.random()*pool.length);
    out.push(pool.splice(idx,1)[0]);
  }
  return out;
}

// ── COLOR HELPERS ─────────────────────────────────────────
function hslStr(h,s,l){ return `hsl(${h},${s}%,${l}%)`; }
function chromaCycle(t, offset=0){
  return hslStr(((t*40+offset*360)%360),100,55);
}
function heatCycle(t){
  const v = (Math.sin(t*1.8)+1)/2;
  return `rgb(255,${Math.round(v*120)},0)`;
}
function usaCycle(t){
  const phase = Math.floor(t*1.5)%3;
  return ['#cc2222','#ffffff','#2244cc'][phase];
}
// exported so run.js can call for trail particles
window._chromaCycle = chromaCycle;
window._usaCycle = usaCycle;
window._heatCycle = heatCycle;

// ── SPRITE HELPERS ────────────────────────────────────────
function drawPixelGrid(x, y, grid, size, palette){
  for(let row=0;row<grid.length;row++){
    for(let col=0;col<grid[row].length;col++){
      const ch = grid[row][col];
      if(ch==='.') continue;
      const color = palette[ch];
      if(!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x+col*size), Math.round(y+row*size), size+0.5, size+0.5);
    }
  }
}

// ── PLAYER DRAW ───────────────────────────────────────────
const PLAYER_GRID = [
  '..BB..',
  '.BCCB.',
  'BCCCCB',
  'BCDCCB',
  '.BCCB.',
  '..BB..',
];
function drawPlayer(p, t){
  const body = BODY_DEFS[save.equipped.body] || BODY_DEFS.classic;
  const pal = { B:body.palette.dark, C:body.palette.body, D:'#fff' };
  const size = 5;
  const gw = PLAYER_GRID[0].length*size, gh = PLAYER_GRID.length*size;
  const px = p.x-gw/2, py = p.y-gh/2;
  ctx.save();
  ctx.shadowColor = body.palette.glow;
  ctx.shadowBlur = 14;
  drawPixelGrid(px, py, PLAYER_GRID, size, pal);
  ctx.restore();
  // aura
  const auraDef = AURA_DEFS[save.equipped.aura];
  if(auraDef) auraDef.draw(p, t);
  // hat
  const hatDef = HAT_DEFS[save.equipped.hat];
  if(hatDef) hatDef.draw(p, t);
}

// ── ENEMY DRAW ────────────────────────────────────────────
const ENEMY_GRIDS = {
  grunt: ['.AA.','.AAA','AABB','AABB','.AA.'],
  fast:  ['..A.','AAAA','.AB.','.A..'],
  tank:  ['AABBA','ABBBA','ABBBA','AABBA'],
};
function drawEnemy(e, t){
  const theme = ENEMY_THEME_DEFS[save.equipped.enemyTheme] || ENEMY_THEME_DEFS.default;
  const pal = theme.colorMap[e.type] || theme.colorMap.grunt;
  const grid = ENEMY_GRIDS[e.type] || ENEMY_GRIDS.grunt;
  const size = e.type==='tank' ? 6 : 4.5;
  const gw = grid[0].length*size, gh = grid.length*size;
  ctx.save();
  ctx.shadowColor = pal.A;
  ctx.shadowBlur = 8;
  drawPixelGrid(e.x-gw/2, e.y-gh/2, grid, size, {A:pal.A, B:pal.B});
  ctx.restore();
}

// ── BULLET ────────────────────────────────────────────────
function drawBullet(b, t){
  const gd = GLOW_DEFS[save.equipped.glow] || GLOW_DEFS.classic_glow;
  const col = gd.bulletColor(t);
  const glow = gd.glowColor(t);
  ctx.save();
  ctx.fillStyle = col;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 10;
  // diamond shape instead of circle/cross
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - b.r*1.6);
  ctx.lineTo(b.x + b.r, b.y);
  ctx.lineTo(b.x, b.y + b.r*1.6);
  ctx.lineTo(b.x - b.r, b.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ── ORBITER ───────────────────────────────────────────────
function drawOrbiter(o, t){
  const gd = GLOW_DEFS[save.equipped.glow] || GLOW_DEFS.classic_glow;
  const col = gd.glowColor(t);
  ctx.save();
  ctx.fillStyle = col;
  ctx.shadowColor = col;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
}

// ── XP GEM — diamond shape ────────────────────────────────
function drawXpGem(g){
  ctx.save();
  ctx.fillStyle = '#08d9d6';
  ctx.shadowColor = '#08d9d6';
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(g.x,   g.y-5);
  ctx.lineTo(g.x+4, g.y);
  ctx.lineTo(g.x,   g.y+5);
  ctx.lineTo(g.x-4, g.y);
  ctx.closePath();
  ctx.fill();
  // inner highlight
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.moveTo(g.x, g.y-3); ctx.lineTo(g.x+2, g.y); ctx.lineTo(g.x, g.y+1); ctx.lineTo(g.x-2, g.y);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ── COIN PICKUP ───────────────────────────────────────────
function drawCoinPickup(c){
  ctx.save();
  ctx.fillStyle = '#ffd700';
  ctx.shadowColor = '#ffd700';
  ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#8a6d00';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('Q', c.x, c.y+0.5);
  ctx.restore();
}

// ── GRID DRAW ─────────────────────────────────────────────
function drawGrid(t){
  const theme = GRID_THEME_DEFS[save.equipped.gridTheme] || GRID_THEME_DEFS.void_trance;
  const cols = theme.colors;
  const period = 8; // seconds per full cycle
  const waveSpeed = W / period; // px per second the wave travels
  const spacing = 40;

  ctx.lineWidth = 1;
  // draw vertical lines
  for(let x=0; x<=W; x+=spacing){
    const wavePhase = (x - t*waveSpeed) / W; // 0..1 cycling
    const ci = Math.floor(((wavePhase % 1 + 1) % 1) * cols.length);
    const ci2 = (ci+1) % cols.length;
    const frac = (((wavePhase%1+1)%1)*cols.length) % 1;
    ctx.strokeStyle = lerpColor(cols[ci], cols[ci2], frac);
    ctx.globalAlpha = 0.18 + 0.07*Math.sin(t*0.7 + x*0.04);
    ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke();
  }
  // horizontal lines
  for(let y=0; y<=H; y+=spacing){
    const wavePhase = (y - t*waveSpeed*0.7) / H;
    const ci = Math.floor(((wavePhase%1+1)%1)*cols.length);
    const ci2 = (ci+1)%cols.length;
    const frac = (((wavePhase%1+1)%1)*cols.length)%1;
    ctx.strokeStyle = lerpColor(cols[ci], cols[ci2], frac);
    ctx.globalAlpha = 0.18 + 0.07*Math.sin(t*0.5 + y*0.05);
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function lerpColor(a, b, t){
  const pa = parseHex(a), pb = parseHex(b);
  const r = Math.round(pa[0]+(pb[0]-pa[0])*t);
  const g = Math.round(pa[1]+(pb[1]-pa[1])*t);
  const bv= Math.round(pa[2]+(pb[2]-pa[2])*t);
  return `rgb(${r},${g},${bv})`;
}
const _hexCache = {};
function parseHex(hex){
  if(_hexCache[hex]) return _hexCache[hex];
  const h = hex.replace('#','');
  const v = [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
  _hexCache[hex]=v; return v;
}

// ── HAT DRAW HELPERS ──────────────────────────────────────
function drawHatCap(p, col, dark){
  const x=p.x, y=p.y-20;
  ctx.fillStyle=dark; ctx.fillRect(x-10,y,20,4);
  ctx.fillStyle=col;  ctx.fillRect(x-7, y-6,14,7); ctx.fillRect(x-12,y,4,4);
}
function drawHatHalo(p, col, t){
  ctx.save();
  ctx.strokeStyle=col; ctx.lineWidth=3;
  ctx.shadowColor=col; ctx.shadowBlur=12;
  ctx.globalAlpha=0.85+0.15*Math.sin(t*3);
  ctx.beginPath(); ctx.ellipse(p.x, p.y-26, 13, 4, 0, 0, Math.PI*2); ctx.stroke();
  ctx.restore();
}
function drawHatCrown(p, col, acc){
  const x=p.x, y=p.y-22;
  ctx.fillStyle=col;
  ctx.fillRect(x-9,y,18,5);
  [[x-9,y-7],[x,y-9],[x+9,y-7]].forEach(([cx,cy])=>{
    ctx.fillRect(cx-2,cy,4,7);
  });
  ctx.fillStyle=acc;
  [[x-5,y+1],[x+3,y+1]].forEach(([dx,dy])=>{ ctx.fillRect(dx,dy,3,2); });
}
function drawHatWizard(p, col, dark){
  const x=p.x, y=p.y-20;
  ctx.fillStyle=dark; ctx.fillRect(x-11,y,22,3);
  ctx.fillStyle=col;
  ctx.beginPath(); ctx.moveTo(x-9,y); ctx.lineTo(x,y-18); ctx.lineTo(x+9,y); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#ffd700'; ctx.fillRect(x-3,y-12,6,3);
}
function drawHatCowboy(p, col, dark){
  const x=p.x, y=p.y-20;
  ctx.fillStyle=dark; ctx.fillRect(x-14,y+1,28,3);
  ctx.fillStyle=col;
  ctx.beginPath(); ctx.moveTo(x-8,y); ctx.lineTo(x-8,y-6); ctx.lineTo(x+8,y-6); ctx.lineTo(x+8,y); ctx.closePath(); ctx.fill();
  ctx.fillRect(x-10,y-2,20,3);
}
function drawHatParty(p, col1, col2){
  const x=p.x, y=p.y-20;
  ctx.fillStyle=col1;
  ctx.beginPath(); ctx.moveTo(x-7,y); ctx.lineTo(x,y-14); ctx.lineTo(x+7,y); ctx.closePath(); ctx.fill();
  [col2,'#fff',col1].forEach((c,i)=>{ ctx.fillStyle=c; ctx.fillRect(x-6+i*4, y-2, 4, 3); });
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(x,y-14,2,0,Math.PI*2); ctx.fill();
}
function drawHatTop(p, col, trim){
  const x=p.x, y=p.y-20;
  ctx.fillStyle=col;   ctx.fillRect(x-8,y-14,16,14); ctx.fillRect(x-11,y,22,3);
  ctx.fillStyle=trim;  ctx.fillRect(x-8,y-2,16,2);
}
function drawHatDevil(p, col, dark){
  const x=p.x, y=p.y-22;
  [[x-7,y],[x+7,y]].forEach(([hx,hy])=>{
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.moveTo(hx-3,hy); ctx.lineTo(hx,hy-10); ctx.lineTo(hx+3,hy); ctx.closePath(); ctx.fill();
    ctx.fillStyle=dark; ctx.beginPath(); ctx.arc(hx,hy+2,3,0,Math.PI*2); ctx.fill();
  });
}

// ── AURA DRAW HELPERS ─────────────────────────────────────
function drawAuraPulse(p, col, t){
  const r = 26 + 6*Math.sin(t*3);
  ctx.save();
  ctx.strokeStyle=col; ctx.lineWidth=2;
  ctx.shadowColor=col; ctx.shadowBlur=16;
  ctx.globalAlpha=0.4+0.2*Math.sin(t*3);
  ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.stroke();
  ctx.restore();
}
function drawAuraFlame(p, col, t){
  ctx.save();
  ctx.globalAlpha=0.5;
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2+t*2;
    const r=22+4*Math.sin(t*5+i);
    ctx.fillStyle=col; ctx.shadowColor=col; ctx.shadowBlur=8;
    ctx.beginPath(); ctx.arc(p.x+Math.cos(a)*r, p.y+Math.sin(a)*r, 3+Math.sin(t*4+i)*1.5, 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
function drawAuraHoly(p, col, t){
  ctx.save();
  ctx.strokeStyle=col; ctx.lineWidth=1.5;
  ctx.shadowColor=col; ctx.shadowBlur=20;
  [20,28,36].forEach((r,i)=>{
    ctx.globalAlpha=(0.15+0.1*Math.sin(t*2+i));
    ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.stroke();
  });
  ctx.restore();
}
function drawAuraStorm(p, t){
  ctx.save();
  ctx.globalAlpha=0.6;
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2+t*4;
    const r=24; const ex=p.x+Math.cos(a)*r, ey=p.y+Math.sin(a)*r;
    ctx.strokeStyle='#e0f7ff'; ctx.lineWidth=1.5; ctx.shadowColor='#aaeeff'; ctx.shadowBlur=6;
    ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(ex,ey); ctx.stroke();
  }
  ctx.restore();
}
function drawAuraPrism(p, t){
  ctx.save();
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2+t;
    const col=chromaCycle(t,i/12);
    const r=26+4*Math.sin(t*2+i);
    ctx.fillStyle=col; ctx.shadowColor=col; ctx.shadowBlur=8; ctx.globalAlpha=0.5;
    ctx.beginPath(); ctx.arc(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,2.5,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
function drawAuraUSA(p, t){
  const cols=['#cc2222','#ffffff','#2244cc'];
  ctx.save();
  cols.forEach((col,i)=>{
    const r=20+i*8+3*Math.sin(t*2+i);
    ctx.strokeStyle=col; ctx.lineWidth=2; ctx.shadowColor=col; ctx.shadowBlur=10; ctx.globalAlpha=0.45;
    ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.stroke();
  });
  ctx.restore();
}
function drawAuraBlackhole(p, t){
  ctx.save();
  ctx.globalCompositeOperation='multiply';
  const grad=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,40);
  grad.addColorStop(0,'rgba(0,0,0,0.8)');
  grad.addColorStop(0.5,'rgba(40,0,60,0.4)');
  grad.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=grad; ctx.beginPath(); ctx.arc(p.x,p.y,40,0,Math.PI*2); ctx.fill();
  ctx.restore();
  // ring
  ctx.save(); ctx.strokeStyle='#6600aa'; ctx.lineWidth=2; ctx.shadowColor='#9900ff'; ctx.shadowBlur=12;
  ctx.globalAlpha=0.6+0.3*Math.sin(t*5);
  ctx.beginPath(); ctx.arc(p.x,p.y,32,0,Math.PI*2); ctx.stroke(); ctx.restore();
}

// ── POOL BUILDER (for gacha) ──────────────────────────────
function buildGachaPool(){
  const pool = [];
  const add = (kind, id, def) => pool.push({kind,id,...def});
  for(const id in BODY_DEFS)         add('body',      id, BODY_DEFS[id]);
  for(const id in HAT_DEFS)          add('hat',       id, HAT_DEFS[id]);
  for(const id in AURA_DEFS)         add('aura',      id, AURA_DEFS[id]);
  for(const id in TRAIL_DEFS)        add('trail',     id, TRAIL_DEFS[id]);
  for(const id in GLOW_DEFS)         add('glow',      id, GLOW_DEFS[id]);
  for(const id in GRID_THEME_DEFS)   add('gridTheme', id, GRID_THEME_DEFS[id]);
  for(const id in ENEMY_THEME_DEFS)  add('enemyTheme',id, ENEMY_THEME_DEFS[id]);
  for(const id in RELIC_DEFS)        add('relic',     id, RELIC_DEFS[id]);
  return pool;
}

const CATEGORY_LABELS = {
  body:'Body', hat:'Hat', aura:'Aura', trail:'Trail',
  glow:'Glow FX', gridTheme:'Grid Theme', enemyTheme:'Enemy Theme', relic:'Relic'
};

// ── OWNED HELPERS ─────────────────────────────────────────
function ownedArray(kind){
  if(kind==='body')       return save.ownedBody;
  if(kind==='hat')        return save.ownedHat;
  if(kind==='aura')       return save.ownedAura;
  if(kind==='trail')      return save.ownedTrail;
  if(kind==='glow')       return save.ownedGlow;
  if(kind==='gridTheme')  return save.ownedGridTheme;
  if(kind==='enemyTheme') return save.ownedEnemyTheme;
  return null;
}
function isOwned(kind, id){
  if(kind==='relic') return (save.relicLevels[id]||0)>0;
  const arr = ownedArray(kind);
  return arr ? arr.includes(id) : false;
}
function grantItem(kind, id){
  if(kind==='relic'){
    save.relicLevels[id]=(save.relicLevels[id]||0)+1;
    if(!save.ownedRelics.includes(id)) save.ownedRelics.push(id);
    return save.relicLevels[id]===1;
  }
  const arr=ownedArray(kind);
  if(arr && !arr.includes(id)){ arr.push(id); return true; }
  return false;
}

// ── PERMANENT STATS ───────────────────────────────────────
function buildPermanentStats(){
  const s={
    maxHpBonus:0, speedMult:1, coinMult:1, dmgMult:1, fireRateMult:1,
    lifestealStacks:0, extraLives:0, startRerolls:0, baseDmgBonus:0,
    magnetBonus:0, critBonus:0, berserkerStacks:0, cdReduction:0,
    homingStr:0, deathsDoor:0,
  };
  for(const id of Object.keys(save.relicLevels||{})){
    const def=RELIC_DEFS[id]; const n=save.relicLevels[id];
    if(def&&n>0) def.apply(s,n);
  }
  return s;
}

// ── EXPOSE ────────────────────────────────────────────────
window.NQ = window.NQ || {};
Object.assign(window.NQ, {
  ctx, canvas, W, H,
  save, writeSave, loadSave,
  RELIC_DEFS, BODY_DEFS, HAT_DEFS, AURA_DEFS, TRAIL_DEFS,
  GLOW_DEFS, GRID_THEME_DEFS, ENEMY_THEME_DEFS, POWERUP_DEFS,
  CATEGORY_LABELS,
  rollRarity, pickPowerupChoices,
  buildGachaPool, isOwned, grantItem, ownedArray, buildPermanentStats,
  drawPlayer, drawEnemy, drawBullet, drawOrbiter, drawXpGem, drawCoinPickup,
  drawPixelGrid, drawGrid,
  chromaCycle, usaCycle, heatCycle, lerpColor,
});
