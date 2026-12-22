// ============================================================
// NEON QUARTERS — core game engine
// ============================================================
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const W = canvas.width, H = canvas.height;

// ---------- SAVE / PERSISTENCE ----------
const SAVE_KEY = 'neonquarters_save_v1';
function defaultSave(){
  return {
    coins: 0,
    bestScore: 0,
    bestWave: 0,
    totalRuns: 0,
    // gacha-unlocked permanent stuff
    ownedSkins: ['classic'],
    equippedSkin: 'classic',
    ownedRelics: [],     // array of relic ids, permanent stat boosts
    relicLevels: {},     // relicId -> count owned (stackable)
    // idle lab
    idle: {
      lastTick: Date.now(),
      level: 1,
      stored: 0,
      cap: 50,
      upgrades: { speed:0, capacity:0, yield:0 }
    },
    pityCounter: 0
  };
}
let save = loadSave();
function loadSave(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    return Object.assign(defaultSave(), parsed);
  }catch(e){ return defaultSave(); }
}
function writeSave(){
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

// ---------- RELIC DEFINITIONS (permanent, from gacha) ----------
const RELIC_DEFS = {
  thick_hide:   { name:'Thick Hide',     icon:'🛡', desc:'+10 max HP per stack', rarity:'common',  apply:(s,n)=>{ s.maxHpBonus += 10*n; } },
  quick_feet:   { name:'Quick Feet',     icon:'👟', desc:'+4% move speed per stack', rarity:'common', apply:(s,n)=>{ s.speedMult += 0.04*n; } },
  lucky_coin:   { name:'Lucky Coin',     icon:'🍀', desc:'+8% quarters earned per stack', rarity:'rare', apply:(s,n)=>{ s.coinMult += 0.08*n; } },
  sharp_rounds: { name:'Sharp Rounds',   icon:'🗡', desc:'+6% damage per stack', rarity:'rare', apply:(s,n)=>{ s.dmgMult += 0.06*n; } },
  fast_hands:   { name:'Fast Hands',     icon:'⚡', desc:'+5% fire rate per stack', rarity:'rare', apply:(s,n)=>{ s.fireRateMult += 0.05*n; } },
  vampiric:     { name:'Vampiric Core',  icon:'🩸', desc:'Heal 1 HP per 20 kills, per stack', rarity:'epic', apply:(s,n)=>{ s.lifestealStacks += n; } },
  second_wind:  { name:'Second Wind',    icon:'💫', desc:'Survive a fatal hit once per run, per stack (max 3)', rarity:'epic', apply:(s,n)=>{ s.extraLives += Math.min(n,3); } },
  golden_touch: { name:'Golden Touch',   icon:'👑', desc:'Start each run with +1 free reroll, per stack', rarity:'legendary', apply:(s,n)=>{ s.startRerolls += n; } },
  overclock:    { name:'Overclock Core', icon:'🔥', desc:'+3% all stats per stack', rarity:'legendary', apply:(s,n)=>{ s.dmgMult+=0.03*n; s.fireRateMult+=0.03*n; s.speedMult+=0.03*n; } },
};

// ---------- SKINS ----------
const SKIN_DEFS = {
  classic:  { name:'Classic Cyan',  rarity:'common', palette:{ body:'#08d9d6', dark:'#055f5d', glow:'#08d9d6' } },
  ember:    { name:'Ember Runner',  rarity:'rare',   palette:{ body:'#ff7b2e', dark:'#7a3300', glow:'#ff7b2e' } },
  violet:   { name:'Violet Wraith', rarity:'rare',   palette:{ body:'#b06bff', dark:'#4d1f7a', glow:'#b06bff' } },
  toxic:    { name:'Toxic Slime',   rarity:'epic',   palette:{ body:'#7CFF6B', dark:'#23661b', glow:'#7CFF6B' } },
  golden:   { name:'Golden Idol',   rarity:'legendary', palette:{ body:'#ffd700', dark:'#8a6d00', glow:'#ffd700' } },
  bloodmoon:{ name:'Blood Moon',    rarity:'legendary', palette:{ body:'#ff2e63', dark:'#7a0a26', glow:'#ff2e63' } },
};

// ---------- POWERUP (IN-RUN) DEFINITIONS ----------
// These are temporary, picked on level-up, reset each run.
const POWERUP_DEFS = [
  { id:'dmg_up',     name:'Power Surge',   icon:'⚔', rarity:'common', desc:'+15% damage', apply:p=>{ p.dmgMult*=1.15; } },
  { id:'fire_rate',  name:'Rapid Fire',    icon:'🔫', rarity:'common', desc:'+15% fire rate', apply:p=>{ p.fireRateMult*=1.15; } },
  { id:'move_speed', name:'Adrenaline',    icon:'👟', rarity:'common', desc:'+10% move speed', apply:p=>{ p.speedMult*=1.10; } },
  { id:'max_hp',     name:'Vitality',      icon:'❤', rarity:'common', desc:'+20 max HP, full heal', apply:p=>{ p.maxHp+=20; p.hp=p.maxHp; } },
  { id:'pierce',     name:'Piercing Shot', icon:'➤', rarity:'rare', desc:'Bullets pierce +1 enemy', apply:p=>{ p.pierce+=1; } },
  { id:'multishot',  name:'Multishot',     icon:'✦', rarity:'rare', desc:'+1 extra projectile', apply:p=>{ p.projectiles+=1; } },
  { id:'orbit',      name:'Orbit Drone',   icon:'☉', rarity:'rare', desc:'+1 orbiting drone (damages on touch)', apply:p=>{ p.orbiters+=1; } },
  { id:'magnet',     name:'Magnet Field',  icon:'🧲', rarity:'common', desc:'+50% pickup range', apply:p=>{ p.magnetRange*=1.5; } },
  { id:'regen',      name:'Regeneration',  icon:'♻', rarity:'rare', desc:'Heal 1 HP every 3s', apply:p=>{ p.regen+=1/3; } },
  { id:'crit',       name:'Critical Eye',  icon:'🎯', rarity:'epic', desc:'+10% crit chance (2x dmg)', apply:p=>{ p.critChance+=0.10; } },
  { id:'explosive',  name:'Explosive Rounds', icon:'💥', rarity:'epic', desc:'Bullets explode in small radius', apply:p=>{ p.explosive=true; } },
  { id:'thorns',     name:'Thorns',        icon:'🌵', rarity:'rare', desc:'Reflect 30% contact damage to enemies', apply:p=>{ p.thorns+=0.3; } },
  { id:'big_orbit',  name:'Drone Overcharge', icon:'☀', rarity:'epic', desc:'Orbit drones +50% size & damage', apply:p=>{ p.orbiterPower+=0.5; } },
  { id:'haste',      name:'Bullet Time',   icon:'⏱', rarity:'epic', desc:'+10% projectile speed & +10% fire rate', apply:p=>{ p.bulletSpeedMult*=1.1; p.fireRateMult*=1.1; } },
  { id:'lifesteal',  name:'Bloodthirst',   icon:'🩸', rarity:'epic', desc:'Heal 2 HP on kill (15% chance)', apply:p=>{ p.lifestealChance+=0.15; } },
];

function rollRarity(){
  const r = Math.random();
  if(r < 0.55) return 'common';
  if(r < 0.85) return 'rare';
  if(r < 0.97) return 'epic';
  return 'legendary';
}
function pickPowerupChoices(n=3){
  const pool = POWERUP_DEFS.slice();
  const choices = [];
  for(let i=0;i<n && pool.length>0;i++){
    const idx = Math.floor(Math.random()*pool.length);
    choices.push(pool[idx]);
    pool.splice(idx,1);
  }
  return choices;
}

// ============================================================
// SPRITE DRAWING (pixel-art style, drawn procedurally, no images)
// ============================================================
function drawPixelGrid(x, y, grid, size, palette){
  // grid: array of strings, each char maps to palette key or '.' for empty
  for(let row=0; row<grid.length; row++){
    for(let col=0; col<grid[row].length; col++){
      const ch = grid[row][col];
      if(ch === '.') continue;
      const color = palette[ch];
      if(!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + col*size), Math.round(y + row*size), size+0.5, size+0.5);
    }
  }
}

const PLAYER_GRID = [
  '..BB..',
  '.BCCB.',
  'BCCCCB',
  'BCDCCB',
  '.BCCB.',
  '..BB..',
];
function drawPlayer(p){
  const skin = SKIN_DEFS[save.equippedSkin] || SKIN_DEFS.classic;
  const pal = { B: skin.palette.dark, C: skin.palette.body, D:'#fff' };
  const size = 5;
  const gw = PLAYER_GRID[0].length*size;
  const gh = PLAYER_GRID.length*size;
  ctx.save();
  ctx.shadowColor = skin.palette.glow;
  ctx.shadowBlur = 14;
  drawPixelGrid(p.x-gw/2, p.y-gh/2, PLAYER_GRID, size, pal);
  ctx.restore();
}

const ENEMY_GRIDS = {
  grunt: ['.AA.','AAAA','ABBA','.AA.'],
  fast:  ['.A..','AAA.','.AB.','.A..'],
  tank:  ['AAAA','ABBA','ABBA','AAAA'],
};
function drawEnemy(e){
  const grid = ENEMY_GRIDS[e.type] || ENEMY_GRIDS.grunt;
  const colorMap = {
    grunt:{A:'#ff2e63', B:'#7a0a26'},
    fast: {A:'#ffae00', B:'#7a4d00'},
    tank: {A:'#9b2cff', B:'#3d0f66'},
  };
  const pal = colorMap[e.type] || colorMap.grunt;
  const size = e.type==='tank' ? 6 : 4.5;
  const gw = grid[0].length*size;
  const gh = grid.length*size;
  ctx.save();
  ctx.shadowColor = pal.A;
  ctx.shadowBlur = 8;
  drawPixelGrid(e.x-gw/2, e.y-gh/2, grid, size, pal);
  ctx.restore();
}

function drawBullet(b){
  ctx.save();
  ctx.fillStyle = '#08d9d6';
  ctx.shadowColor = '#08d9d6';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function drawOrbiter(o){
  ctx.save();
  ctx.fillStyle = '#ffd700';
  ctx.shadowColor = '#ffd700';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function drawXpGem(g){
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(Math.PI/4);
  ctx.fillStyle = '#08d9d6';
  ctx.shadowColor = '#08d9d6';
  ctx.shadowBlur = 6;
  ctx.fillRect(-3,-3,6,6);
  ctx.restore();
}

function drawCoinPickup(c){
  ctx.save();
  ctx.fillStyle = '#ffd700';
  ctx.shadowColor = '#ffd700';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 5, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = '#8a6d00';
  ctx.font = '6px monospace';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('$', c.x, c.y+1);
  ctx.restore();
}

// expose for game.js / gacha.js etc.
window.NQ = window.NQ || {};
Object.assign(window.NQ, {
  ctx, canvas, W, H,
  save, writeSave, loadSave,
  RELIC_DEFS, SKIN_DEFS, POWERUP_DEFS,
  rollRarity, pickPowerupChoices,
  drawPlayer, drawEnemy, drawBullet, drawOrbiter, drawXpGem, drawCoinPickup,
  drawPixelGrid,
});
