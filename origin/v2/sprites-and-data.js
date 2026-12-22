// ============================================================
// NEON QUARTERS — sprites, data, definitions
// ============================================================
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const W = canvas.width, H = canvas.height;

// ── SAVE ──────────────────────────────────────────────────
const SAVE_KEY = 'neonquarters_save_v2';
function defaultSave(){
  return {
    coins:0, bestScore:0, bestWave:0, totalRuns:0,
    // cosmetic slots
    equipped:{ body:'classic', hat:'none', aura:'none', trail:'none', glow:'classic_glow', gridTheme:'void_trance', enemyTheme:'default' },
    // owned collections
    ownedBody:['classic'], ownedHat:['none'], ownedAura:['none'], ownedTrail:['none'],
    ownedGlow:['classic_glow'], ownedGridTheme:['void_trance'], ownedEnemyTheme:['default'],
    // relics
    ownedRelics:[], relicLevels:{},
    // idle
    idle:{ lastTick:Date.now(), stored:0, upgrades:{speed:0, capacity:0, yield:0, autocollect:0} },
    pityCounter:0
  };
}
let save = loadSave();
function loadSave(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return defaultSave();
    const d = defaultSave();
    const p = JSON.parse(raw);
    // deep merge equipped + owned arrays
    d.coins = p.coins||0; d.bestScore = p.bestScore||0; d.bestWave = p.bestWave||0; d.totalRuns = p.totalRuns||0;
    if(p.equipped) Object.assign(d.equipped, p.equipped);
    if(p.ownedBody)      d.ownedBody      = p.ownedBody;
    if(p.ownedHat)       d.ownedHat       = p.ownedHat;
    if(p.ownedAura)      d.ownedAura      = p.ownedAura;
    if(p.ownedTrail)     d.ownedTrail     = p.ownedTrail;
    if(p.ownedGlow)      d.ownedGlow      = p.ownedGlow;
    if(p.ownedGridTheme) d.ownedGridTheme = p.ownedGridTheme;
    if(p.ownedEnemyTheme)d.ownedEnemyTheme= p.ownedEnemyTheme;
    if(p.ownedRelics)    d.ownedRelics    = p.ownedRelics;
    if(p.relicLevels)    d.relicLevels    = p.relicLevels;
    if(p.idle)           Object.assign(d.idle, p.idle);
    d.pityCounter = p.pityCounter||0;
    return d;
  }catch(e){ return defaultSave(); }
}
function writeSave(){ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }

// ── RELICS ────────────────────────────────────────────────
const RELIC_DEFS = {
  thick_hide:    { name:'Thick Hide',       icon:'🛡', desc:'+10 max HP/stack',           rarity:'common',    apply:(s,n)=>{ s.maxHpBonus+=10*n; }},
  quick_feet:    { name:'Quick Feet',       icon:'👟', desc:'+4% move speed/stack',       rarity:'common',    apply:(s,n)=>{ s.speedMult+=0.04*n; }},
  iron_fist:     { name:'Iron Fist',        icon:'✊', desc:'+5 base damage/stack',        rarity:'common',    apply:(s,n)=>{ s.baseDmgBonus+=5*n; }},
  lucky_coin:    { name:'Lucky Coin',       icon:'🍀', desc:'+8% quarters/stack',          rarity:'rare',      apply:(s,n)=>{ s.coinMult+=0.08*n; }},
  sharp_rounds:  { name:'Sharp Rounds',     icon:'🗡', desc:'+6% damage/stack',            rarity:'rare',      apply:(s,n)=>{ s.dmgMult+=0.06*n; }},
  fast_hands:    { name:'Fast Hands',       icon:'⚡', desc:'+5% fire rate/stack',         rarity:'rare',      apply:(s,n)=>{ s.fireRateMult+=0.05*n; }},
  scavenger:     { name:'Scavenger',        icon:'🧺', desc:'+20% magnet range/stack',     rarity:'rare',      apply:(s,n)=>{ s.magnetBonus+=0.20*n; }},
  cold_blood:    { name:'Cold Blood',       icon:'🧊', desc:'+8% crit chance/stack',       rarity:'rare',      apply:(s,n)=>{ s.critBonus+=0.08*n; }},
  vampiric:      { name:'Vampiric Core',    icon:'🩸', desc:'Heal on kill counter/stack',  rarity:'epic',      apply:(s,n)=>{ s.lifestealStacks+=n; }},
  second_wind:   { name:'Second Wind',      icon:'💫', desc:'Extra life/stack (max 3)',     rarity:'epic',      apply:(s,n)=>{ s.extraLives+=Math.min(n,3); }},
  berserker:     { name:'Berserker',        icon:'😤', desc:'+1% dmg per 10% hp missing',  rarity:'epic',      apply:(s,n)=>{ s.berserkerStacks+=n; }},
  temporal_lens: { name:'Temporal Lens',    icon:'🔮', desc:'-8% cooldown base/stack',     rarity:'epic',      apply:(s,n)=>{ s.cdReduction+=0.08*n; }},
  golden_touch:  { name:'Golden Touch',     icon:'👑', desc:'+1 free reroll/stack',        rarity:'legendary', apply:(s,n)=>{ s.startRerolls+=n; }},
  overclock:     { name:'Overclock Core',   icon:'🔥', desc:'+3% all stats/stack',         rarity:'legendary', apply:(s,n)=>{ s.dmgMult+=0.03*n; s.fireRateMult+=0.03*n; s.speedMult+=0.03*n; }},
  singularity:   { name:'Singularity',      icon:'🌀', desc:'Bullets home 15%/stack',      rarity:'legendary', apply:(s,n)=>{ s.homingStr+=0.15*n; }},
  deaths_door:   { name:"Death's Door",     icon:'☠', desc:'Below 20% HP: +40% all dmg',  rarity:'legendary', apply:(s,n)=>{ s.deathsDoor+=n; }},
};

// ── BODY SKINS ────────────────────────────────────────────
const BODY_DEFS = {
  classic:   { name:'Classic Cyan',    rarity:'common',    palette:{ body:'#08d9d6', dark:'#055f5d', glow:'#08d9d6' }},
  ember:     { name:'Ember Runner',    rarity:'rare',      palette:{ body:'#ff7b2e', dark:'#7a3300', glow:'#ff7b2e' }},
  violet:    { name:'Violet Wraith',   rarity:'rare',      palette:{ body:'#b06bff', dark:'#4d1f7a', glow:'#b06bff' }},
  toxic:     { name:'Toxic Slime',     rarity:'epic',      palette:{ body:'#7CFF6B', dark:'#23661b', glow:'#7CFF6B' }},
  golden:    { name:'Golden Idol',     rarity:'legendary', palette:{ body:'#ffd700', dark:'#8a6d00', glow:'#ffd700' }},
  bloodmoon: { name:'Blood Moon',      rarity:'legendary', palette:{ body:'#ff2e63', dark:'#7a0a26', glow:'#ff2e63' }},
  arctic:    { name:'Arctic White',    rarity:'rare',      palette:{ body:'#e0f7ff', dark:'#5a8fa0', glow:'#b0eeff' }},
  shadow:    { name:'Shadow Step',     rarity:'epic',      palette:{ body:'#444466', dark:'#111122', glow:'#8888cc' }},
  sakura:    { name:'Sakura Pink',     rarity:'rare',      palette:{ body:'#ff9ec8', dark:'#8a3058', glow:'#ff9ec8' }},
  obsidian:  { name:'Obsidian Core',   rarity:'epic',      palette:{ body:'#2a2a3a', dark:'#0a0a12', glow:'#6644ff' }},
};

// ── HATS ─────────────────────────────────────────────────
const HAT_DEFS = {
  none:       { name:'No Hat',         rarity:'common',    draw:(p,t)=>{} },
  cap:        { name:'Pixel Cap',      rarity:'common',    draw:(p,t)=>{ drawHatCap(p,'#cc4400','#882200'); }},
  halo:       { name:'Halo',           rarity:'rare',      draw:(p,t)=>{ drawHatHalo(p,'#ffd700',t); }},
  crown:      { name:'Crown',          rarity:'epic',      draw:(p,t)=>{ drawHatCrown(p,'#ffd700','#ff9900'); }},
  wizard:     { name:'Wizard Hat',     rarity:'rare',      draw:(p,t)=>{ drawHatWizard(p,'#7700cc','#220044'); }},
  cowboy:     { name:'Cowboy Hat',     rarity:'rare',      draw:(p,t)=>{ drawHatCowboy(p,'#8B6914','#5a3e00'); }},
  party:      { name:'Party Hat',      rarity:'common',    draw:(p,t)=>{ drawHatParty(p,'#ff2e63','#ffd700'); }},
  tophat:     { name:'Top Hat',        rarity:'epic',      draw:(p,t)=>{ drawHatTop(p,'#111133','#08d9d6'); }},
  halo_usa:   { name:'Star Halo',      rarity:'legendary', draw:(p,t)=>{ drawHatHalo(p, usaCycle(t), t); }},
  devil:      { name:'Devil Horns',    rarity:'legendary', draw:(p,t)=>{ drawHatDevil(p,'#ff2e63','#880000'); }},
};

// ── AURAS ─────────────────────────────────────────────────
const AURA_DEFS = {
  none:       { name:'No Aura',        rarity:'common',    draw:(p,t)=>{} },
  pulse:      { name:'Cyan Pulse',     rarity:'common',    draw:(p,t)=>{ drawAuraPulse(p,'#08d9d6',t); }},
  flame:      { name:'Flame Ring',     rarity:'rare',      draw:(p,t)=>{ drawAuraFlame(p,'#ff7b2e',t); }},
  void_ring:  { name:'Void Ring',      rarity:'rare',      draw:(p,t)=>{ drawAuraPulse(p,'#6644ff',t); }},
  holy:       { name:'Holy Light',     rarity:'epic',      draw:(p,t)=>{ drawAuraHoly(p,'#ffffaa',t); }},
  toxic_mist: { name:'Toxic Mist',     rarity:'rare',      draw:(p,t)=>{ drawAuraFlame(p,'#7CFF6B',t); }},
  storm:      { name:'Storm Static',   rarity:'epic',      draw:(p,t)=>{ drawAuraStorm(p,t); }},
  rainbow:    { name:'Prism Aura',     rarity:'legendary', draw:(p,t)=>{ drawAuraPrism(p,t); }},
  usa_aura:   { name:'Star-Spangled',  rarity:'legendary', draw:(p,t)=>{ drawAuraUSA(p,t); }},
  black_hole:  { name:'Black Hole',    rarity:'legendary', draw:(p,t)=>{ drawAuraBlackhole(p,t); }},
};

// ── TRAILS ────────────────────────────────────────────────
const TRAIL_DEFS = {
  none:       { name:'No Trail',       rarity:'common',    color:null },
  cyan_dust:  { name:'Cyan Dust',      rarity:'common',    color:'#08d9d6' },
  fire_trail: { name:'Fire Trail',     rarity:'rare',      color:'#ff7b2e' },
  void_trail: { name:'Void Smoke',     rarity:'rare',      color:'#6644ff' },
  gold_trail: { name:'Gold Glitter',   rarity:'epic',      color:'#ffd700' },
  blood_trail:{ name:'Blood Drops',    rarity:'epic',      color:'#ff2e63' },
  toxic_trail:{ name:'Toxic Drip',     rarity:'rare',      color:'#7CFF6B' },
  star_trail: { name:'Stardust',       rarity:'legendary', color:'cycle' },
  usa_trail:  { name:'Red White Blue', rarity:'legendary', color:'usa' },
  rainbow_trail:{ name:'Prism Trail',  rarity:'legendary', color:'prism' },
};

// ── GLOW EFFECTS (bullets + orbiters) ─────────────────────
const GLOW_DEFS = {
  classic_glow:  { name:'Arcade Cyan',    rarity:'common',    bulletColor:(t)=>'#08d9d6', glowColor:(t)=>'#08d9d6' },
  hot_pink:      { name:'Hot Pink',        rarity:'common',    bulletColor:(t)=>'#ff2e63', glowColor:(t)=>'#ff2e63' },
  void_purple:   { name:'Void Purple',     rarity:'rare',      bulletColor:(t)=>'#9b2cff', glowColor:(t)=>'#9b2cff' },
  solar_gold:    { name:'Solar Gold',      rarity:'rare',      bulletColor:(t)=>'#ffd700', glowColor:(t)=>'#ffaa00' },
  toxic_green:   { name:'Toxic Green',     rarity:'rare',      bulletColor:(t)=>'#7CFF6B', glowColor:(t)=>'#7CFF6B' },
  ice_white:     { name:'Ice White',       rarity:'epic',      bulletColor:(t)=>'#e0f7ff', glowColor:(t)=>'#aaeeff' },
  inferno:       { name:'Inferno',         rarity:'epic',      bulletColor:(t)=>heatCycle(t), glowColor:(t)=>heatCycle(t) },
  color_cycle:   { name:'Chromatic',       rarity:'epic',      bulletColor:(t)=>chromaCycle(t,0), glowColor:(t)=>chromaCycle(t,0.3) },
  usa_glow:      { name:'American Dream',  rarity:'legendary', bulletColor:(t)=>usaCycle(t), glowColor:(t)=>usaCycle(t) },
  ghost_white:   { name:'Ghost White',     rarity:'legendary', bulletColor:(t)=>'#ffffff', glowColor:(t)=>'rgba(255,255,255,0.4)' },
};

// ── GRID THEMES ───────────────────────────────────────────
const GRID_THEME_DEFS = {
  void_trance:  { name:'Void Trance',   rarity:'common',    colors:['#0d0a2a','#08204a','#0a2a1a','#1a0a2a'] },
  ember_drift:  { name:'Ember Drift',   rarity:'rare',      colors:['#1a0500','#2a0d00','#1a0a00','#0d0000'] },
  deep_ocean:   { name:'Deep Ocean',    rarity:'rare',      colors:['#000d1a','#001a2a','#00152a','#000a1a'] },
  toxic_wave:   { name:'Toxic Wave',    rarity:'rare',      colors:['#001a00','#001000','#0a1a00','#001a08'] },
  midnight:     { name:'Midnight',      rarity:'epic',      colors:['#050010','#100020','#080010','#030015'] },
  blood_fields: { name:'Blood Fields',  rarity:'epic',      colors:['#1a0005','#200008','#150003','#1a000a'] },
  arcade_floor: { name:'Arcade Floor',  rarity:'epic',      colors:['#08001a','#001a18','#0a0a00','#1a0008'] },
  usa_grid:     { name:'Stars & Grid',  rarity:'legendary', colors:['#0a001a','#1a0000','#00001a','#0a0000'] },
  ice_palace:   { name:'Ice Palace',    rarity:'legendary', colors:['#00101a','#001a1a','#0a0a1a','#001520'] },
  void_black:   { name:'Pure Void',     rarity:'legendary', colors:['#030008','#050005','#030005','#040008'] },
};

// ── ENEMY THEMES ──────────────────────────────────────────
const ENEMY_THEME_DEFS = {
  default:    { name:'Default',      rarity:'common',
    colorMap:{ grunt:{A:'#ff2e63',B:'#7a0a26'}, fast:{A:'#ffae00',B:'#7a4d00'}, tank:{A:'#9b2cff',B:'#3d0f66'} }},
  cyber:      { name:'Cyber Corp',   rarity:'rare',
    colorMap:{ grunt:{A:'#00ffcc',B:'#006644'}, fast:{A:'#00aaff',B:'#004488'}, tank:{A:'#ff00aa',B:'#660044'} }},
  lava:       { name:'Lava Spawn',   rarity:'rare',
    colorMap:{ grunt:{A:'#ff4400',B:'#660000'}, fast:{A:'#ffaa00',B:'#664400'}, tank:{A:'#ff7700',B:'#441100'} }},
  void_spawn: { name:'Void Spawn',   rarity:'epic',
    colorMap:{ grunt:{A:'#8800ff',B:'#220044'}, fast:{A:'#4400ff',B:'#110033'}, tank:{A:'#cc00ff',B:'#440055'} }},
  undead:     { name:'Undead Horde', rarity:'epic',
    colorMap:{ grunt:{A:'#88cc44',B:'#223300'}, fast:{A:'#aabb55',B:'#334400'}, tank:{A:'#66aa33',B:'#112200'} }},
  gold_army:  { name:'Gold Army',    rarity:'legendary',
    colorMap:{ grunt:{A:'#ffd700',B:'#665500'}, fast:{A:'#ffaa00',B:'#664400'}, tank:{A:'#ff8800',B:'#442200'} }},
  usa_forces: { name:'Star Force',   rarity:'legendary',
    colorMap:{ grunt:{A:'#cc2222',B:'#660000'}, fast:{A:'#2244cc',B:'#001166'}, tank:{A:'#dddddd',B:'#555555'} }},
};

// ── POWERUPS (in-run) ─────────────────────────────────────
const POWERUP_DEFS = [
  { id:'dmg_up',       name:'Power Surge',      icon:'⚔',  rarity:'common',    desc:'+15% damage',                apply:p=>{ p.dmgMult*=1.15; }},
  { id:'fire_rate',    name:'Rapid Fire',        icon:'🔫', rarity:'common',    desc:'+15% fire rate',             apply:p=>{ p.fireRateMult*=1.15; }},
  { id:'move_speed',   name:'Adrenaline',        icon:'👟', rarity:'common',    desc:'+10% move speed',            apply:p=>{ p.speedMult*=1.10; }},
  { id:'max_hp',       name:'Vitality',          icon:'❤',  rarity:'common',    desc:'+25 max HP, full heal',      apply:p=>{ p.maxHp+=25; p.hp=p.maxHp; }},
  { id:'magnet',       name:'Magnet Field',      icon:'🧲', rarity:'common',    desc:'+50% pickup range',          apply:p=>{ p.magnetRange*=1.5; }},
  { id:'pierce',       name:'Piercing Shot',     icon:'▶',  rarity:'rare',      desc:'Bullets pierce +1 enemy',   apply:p=>{ p.pierce+=1; }},
  { id:'multishot',    name:'Multishot',         icon:'◈',  rarity:'rare',      desc:'+1 extra projectile',        apply:p=>{ p.projectiles+=1; }},
  { id:'orbit',        name:'Orbit Drone',       icon:'○',  rarity:'rare',      desc:'+1 orbiting drone',          apply:p=>{ p.orbiters+=1; }},
  { id:'regen',        name:'Regeneration',      icon:'⟳',  rarity:'rare',      desc:'Heal 1 HP/3s',              apply:p=>{ p.regen+=1/3; }},
  { id:'thorns',       name:'Thorns',            icon:'◆',  rarity:'rare',      desc:'Reflect 30% contact dmg',   apply:p=>{ p.thorns+=0.3; }},
  { id:'haste',        name:'Bullet Time',       icon:'⏩', rarity:'rare',      desc:'+10% proj speed & fire rate',apply:p=>{ p.bulletSpeedMult*=1.1; p.fireRateMult*=1.1; }},
  { id:'crit',         name:'Critical Eye',      icon:'◉',  rarity:'epic',      desc:'+10% crit (2x dmg)',         apply:p=>{ p.critChance+=0.10; }},
  { id:'explosive',    name:'Explosive Rounds',  icon:'💥', rarity:'epic',      desc:'Bullets explode AoE',        apply:p=>{ p.explosive=true; }},
  { id:'big_orbit',    name:'Drone Overcharge',  icon:'◎',  rarity:'epic',      desc:'Drones +50% size & dmg',     apply:p=>{ p.orbiterPower+=0.5; }},
  { id:'lifesteal',    name:'Bloodthirst',       icon:'⬟',  rarity:'epic',      desc:'Heal 2 HP on kill (15%)',    apply:p=>{ p.lifestealChance+=0.15; }},
  { id:'chain',        name:'Chain Lightning',   icon:'⚡', rarity:'epic',      desc:'Bullets arc to 1 near enemy',apply:p=>{ p.chain+=1; }},
  { id:'gravity',      name:'Gravity Well',      icon:'◐',  rarity:'epic',      desc:'Pull enemies toward you',    apply:p=>{ p.gravityPull+=60; }},
  { id:'double_tap',   name:'Double Tap',        icon:'⬡',  rarity:'legendary', desc:'30% chance: fire twice',     apply:p=>{ p.doubleTapChance+=0.30; }},
  { id:'shield',       name:'Shield Bubble',     icon:'◯',  rarity:'legendary', desc:'Block 1 hit every 8s',       apply:p=>{ p.shieldCooldown=8; p.shieldTimer=0; }},
  { id:'warp',         name:'Phase Warp',        icon:'⬢',  rarity:'legendary', desc:'Teleport to cursor every 5s (or L2)', apply:p=>{ p.warpCooldown=5; p.warpTimer=0; }},
];

function rollRarity(){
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
