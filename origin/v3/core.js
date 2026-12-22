// ============================================================
// NEON ARCADE V3 — core: save, defs, sprites, cosmetics
// ============================================================
'use strict';

// ── SAVE ──────────────────────────────────────────────────
const SAVE_KEY = 'neonarcade_v3';
function defaultSave(){
  return {
    coins:0,
    stats:{ bestSurgeScore:0, bestSurgeWave:0, totalRuns:0, ballDropBest:0, reflexBest:0, gridBreakerBest:0 },
    equipped:{ body:'classic', hat:'none', aura:'none', trail:'none', glow:'classic_glow', enemyTheme:'default' },
    owned:{ body:['classic'], hat:['none'], aura:['none'], trail:['none'], glow:['classic_glow'], enemyTheme:['default'] },
    relicLevels:{},
    idle:{ lastTick:Date.now(), stored:0, upgSpeed:0, upgCap:0, upgYield:0 },
    pity:0
  };
}
let save = (()=>{
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw) return defaultSave();
    const d=defaultSave(), p=JSON.parse(raw);
    d.coins=p.coins||0;
    if(p.stats)    Object.assign(d.stats,   p.stats);
    if(p.equipped) Object.assign(d.equipped,p.equipped);
    if(p.owned){
      for(const k in d.owned) if(p.owned[k]) d.owned[k]=p.owned[k];
    }
    if(p.relicLevels) d.relicLevels=p.relicLevels;
    if(p.idle){
      d.idle.stored   = p.idle.stored||0;
      d.idle.lastTick = p.idle.lastTick||Date.now();
      d.idle.upgSpeed = p.idle.upgSpeed||0;
      d.idle.upgCap   = p.idle.upgCap||0;
      d.idle.upgYield = p.idle.upgYield||0;
    }
    d.pity=p.pity||0;
    return d;
  }catch(e){ return defaultSave(); }
})();
function writeSave(){ localStorage.setItem(SAVE_KEY,JSON.stringify(save)); }

// ── IDLE MATH (fixed) ─────────────────────────────────────
function idleRate(){ return (0.25)*(1+save.idle.upgSpeed*0.20); }
function idleCap(){  return 60   + save.idle.upgCap*50; }
function idleYield(){ return 1   + save.idle.upgYield*0.18; }
function idleTick(){
  const now=Date.now();
  const dt=Math.max(0,(now-save.idle.lastTick)/1000);
  save.idle.lastTick=now;
  const gain=Math.min(idleCap()-save.idle.stored, dt*idleRate()*idleYield());
  save.idle.stored=Math.max(0,save.idle.stored+gain);
  writeSave();
  return gain;
}
function idleCollect(){
  const amt=Math.floor(save.idle.stored);
  if(amt<=0) return 0;
  save.coins+=amt;
  save.idle.stored-=amt;
  save.idle.lastTick=Date.now();
  writeSave();
  return amt;
}

// ── RELICS ────────────────────────────────────────────────
const RELIC_DEFS = {
  thick_hide:   {name:'Thick Hide',    icon:'🛡',desc:'+12 max HP/stack',       rarity:'common',   apply:(s,n)=>{s.maxHpBonus+=12*n;}},
  quick_feet:   {name:'Quick Feet',    icon:'👟',desc:'+5% move speed/stack',   rarity:'common',   apply:(s,n)=>{s.speedMult+=0.05*n;}},
  iron_fist:    {name:'Iron Fist',     icon:'✊',desc:'+5 base dmg/stack',      rarity:'common',   apply:(s,n)=>{s.baseDmgBonus+=5*n;}},
  lucky_coin:   {name:'Lucky Coin',    icon:'🍀',desc:'+8% quarters/stack',     rarity:'rare',     apply:(s,n)=>{s.coinMult+=0.08*n;}},
  sharp_rounds: {name:'Sharp Rounds',  icon:'🗡',desc:'+7% damage/stack',       rarity:'rare',     apply:(s,n)=>{s.dmgMult+=0.07*n;}},
  fast_hands:   {name:'Fast Hands',    icon:'⚡',desc:'+6% fire rate/stack',    rarity:'rare',     apply:(s,n)=>{s.fireRateMult+=0.06*n;}},
  scavenger:    {name:'Scavenger',     icon:'🧲',desc:'+20% pickup range/stack',rarity:'rare',     apply:(s,n)=>{s.magnetBonus+=0.20*n;}},
  cold_blood:   {name:'Cold Blood',    icon:'🧊',desc:'+8% crit/stack',         rarity:'rare',     apply:(s,n)=>{s.critBonus+=0.08*n;}},
  vampiric:     {name:'Vampiric Core', icon:'🩸',desc:'Kill-heal stacks',       rarity:'epic',     apply:(s,n)=>{s.lifestealStacks+=n;}},
  second_wind:  {name:'Second Wind',   icon:'💫',desc:'+1 extra life (max 3)',   rarity:'epic',     apply:(s,n)=>{s.extraLives+=Math.min(n,3);}},
  berserker:    {name:'Berserker',     icon:'😤',desc:'+1%dmg/10%HP missing',   rarity:'epic',     apply:(s,n)=>{s.berserkerStacks+=n;}},
  temporal_lens:{name:'Temporal Lens', icon:'🔮',desc:'-8% cooldowns/stack',    rarity:'epic',     apply:(s,n)=>{s.cdReduction+=0.08*n;}},
  golden_touch: {name:'Golden Touch',  icon:'👑',desc:'+1 reroll/stack',        rarity:'legendary',apply:(s,n)=>{s.startRerolls+=n;}},
  overclock:    {name:'Overclock',     icon:'🔥',desc:'+3% all stats/stack',    rarity:'legendary',apply:(s,n)=>{s.dmgMult+=0.03*n;s.fireRateMult+=0.03*n;s.speedMult+=0.03*n;}},
  singularity:  {name:'Singularity',   icon:'🌀',desc:'Bullets home/stack',     rarity:'legendary',apply:(s,n)=>{s.homingStr+=0.12*n;}},
  deaths_door:  {name:"Death's Door",  icon:'☠', desc:'<20% HP: +40% dmg',     rarity:'legendary',apply:(s,n)=>{s.deathsDoor+=n;}},
};

// ── BODY SKINS ────────────────────────────────────────────
const BODY_DEFS = {
  classic:  {name:'Classic Cyan',  rarity:'common',   pal:{A:'#08d9d6',B:'#055f5d',C:'#ffffff'}},
  ember:    {name:'Ember Runner',  rarity:'rare',     pal:{A:'#ff7b2e',B:'#7a3300',C:'#ffcc88'}},
  violet:   {name:'Violet Wraith',rarity:'rare',     pal:{A:'#b06bff',B:'#4d1f7a',C:'#ddbfff'}},
  toxic:    {name:'Toxic Slime',  rarity:'epic',     pal:{A:'#7CFF6B',B:'#23661b',C:'#ccffcc'}},
  golden:   {name:'Golden Idol',  rarity:'legendary',pal:{A:'#ffd700',B:'#8a6d00',C:'#ffffff'}},
  bloodmoon:{name:'Blood Moon',   rarity:'legendary',pal:{A:'#ff2e63',B:'#7a0a26',C:'#ffaaaa'}},
  arctic:   {name:'Arctic White', rarity:'rare',     pal:{A:'#e0f7ff',B:'#5a8fa0',C:'#ffffff'}},
  shadow:   {name:'Shadow Step',  rarity:'epic',     pal:{A:'#6655bb',B:'#111122',C:'#aaaaff'}},
  sakura:   {name:'Sakura Pink',  rarity:'rare',     pal:{A:'#ff9ec8',B:'#8a3058',C:'#ffffff'}},
  obsidian: {name:'Obsidian Core',rarity:'epic',     pal:{A:'#7744ff',B:'#0a0a12',C:'#ccaaff'}},
};

// ── HAT DEFS ─────────────────────────────────────────────
// draw(ctx, px, py, t) — px,py = pixel-top-left of player sprite
const HAT_DEFS = {
  none:    {name:'No Hat',      rarity:'common',   draw:()=>{}},
  cap:     {name:'Pixel Cap',   rarity:'common',   draw:(c,x,y,t)=>hatCap(c,x,y,'#cc4400','#882200')},
  halo:    {name:'Halo',        rarity:'rare',     draw:(c,x,y,t)=>hatHalo(c,x,y,'#ffd700',t)},
  crown:   {name:'Crown',       rarity:'epic',     draw:(c,x,y,t)=>hatCrown(c,x,y,'#ffd700','#ff9900')},
  wizard:  {name:'Wizard Hat',  rarity:'rare',     draw:(c,x,y,t)=>hatWizard(c,x,y,'#7700cc','#ddaaff')},
  cowboy:  {name:'Cowboy Hat',  rarity:'rare',     draw:(c,x,y,t)=>hatCowboy(c,x,y,'#8B6914','#5a3e00')},
  party:   {name:'Party Hat',   rarity:'common',   draw:(c,x,y,t)=>hatParty(c,x,y)},
  tophat:  {name:'Top Hat',     rarity:'epic',     draw:(c,x,y,t)=>hatTop(c,x,y,'#111133','#08d9d6')},
  starhalo:{name:'Star Halo',   rarity:'legendary',draw:(c,x,y,t)=>hatHalo(c,x,y,usaCycle(t),t)},
  devil:   {name:'Devil Horns', rarity:'legendary',draw:(c,x,y,t)=>hatDevil(c,x,y)},
};
// Hat draw functions — take (ctx, spriteLeft, spriteTop, ...)
// sprite is 30px wide × 30px tall, centered on player
function hatCap(c,sx,sy,col,dark){
  const cx=sx+15; // center x
  c.fillStyle=dark; c.fillRect(cx-10,sy-6,20,4);   // brim
  c.fillStyle=col;  c.fillRect(cx-7, sy-13,14,8);  // dome
  c.fillStyle=dark; c.fillRect(cx-10,sy-6,4,4);    // brim left
}
function hatHalo(c,sx,sy,col,t){
  const cx=sx+15;
  c.save();
  c.strokeStyle=col; c.lineWidth=3; c.shadowColor=col; c.shadowBlur=14;
  c.globalAlpha=0.85+0.15*Math.sin(t*3);
  c.beginPath(); c.ellipse(cx,sy-8,14,4,0,0,Math.PI*2); c.stroke();
  c.restore();
}
function hatCrown(c,sx,sy,col,acc){
  const cx=sx+15, top=sy-18;
  c.fillStyle=col;
  c.fillRect(cx-10,top+8,20,6); // base band
  [[cx-10,top],[cx-1,top-4],[cx+10,top]].forEach(([px,py])=>{
    c.fillRect(px-2,py,4,9);
  });
  c.fillStyle=acc;
  c.fillRect(cx-6,top+10,4,3); c.fillRect(cx+2,top+10,4,3);
}
function hatWizard(c,sx,sy,col,trim){
  const cx=sx+15, by=sy-6;
  c.fillStyle='#330055'; c.fillRect(cx-12,by,24,4); // brim dark
  c.fillStyle=col;
  c.beginPath(); c.moveTo(cx-10,by); c.lineTo(cx,by-20); c.lineTo(cx+10,by); c.closePath(); c.fill();
  c.fillStyle=trim; c.fillRect(cx-3,by-14,6,3); // star band
}
function hatCowboy(c,sx,sy,col,dark){
  const cx=sx+15, by=sy-6;
  c.fillStyle=dark; c.fillRect(cx-14,by+2,28,3);
  c.fillStyle=col;
  c.fillRect(cx-9,by-6,18,9);
  c.fillStyle='#aa8822'; c.fillRect(cx-7,by-2,14,2);
}
function hatParty(c,sx,sy){
  const cx=sx+15, by=sy-6;
  c.fillStyle='#ff2e63';
  c.beginPath(); c.moveTo(cx-8,by); c.lineTo(cx,by-16); c.lineTo(cx+8,by); c.closePath(); c.fill();
  ['#ffd700','#08d9d6','#ff2e63'].forEach((col,i)=>{
    c.fillStyle=col; c.fillRect(cx-7+i*5,by-3,4,4);
  });
  c.fillStyle='#fff'; c.beginPath(); c.arc(cx,by-16,2.5,0,Math.PI*2); c.fill();
}
function hatTop(c,sx,sy,col,trim){
  const cx=sx+15, by=sy-6;
  c.fillStyle=col; c.fillRect(cx-9,by-16,18,16); c.fillRect(cx-12,by,24,4);
  c.fillStyle=trim; c.fillRect(cx-9,by-2,18,2);
}
function hatDevil(c,sx,sy){
  const cx=sx+15, by=sy-6;
  [cx-7,cx+7].forEach(hx=>{
    c.fillStyle='#ff2e63';
    c.beginPath(); c.moveTo(hx-3,by); c.lineTo(hx,by-11); c.lineTo(hx+3,by); c.closePath(); c.fill();
    c.fillStyle='#660000'; c.beginPath(); c.arc(hx,by+2,3,0,Math.PI*2); c.fill();
  });
}

// ── AURAS ─────────────────────────────────────────────────
const AURA_DEFS = {
  none:      {name:'No Aura',      rarity:'common',   draw:()=>{}},
  pulse:     {name:'Cyan Pulse',   rarity:'common',   draw:(c,x,y,t)=>auraPulse(c,x,y,'#08d9d6',t)},
  flame:     {name:'Flame Ring',   rarity:'rare',     draw:(c,x,y,t)=>auraFlame(c,x,y,'#ff7b2e',t)},
  void_ring: {name:'Void Ring',    rarity:'rare',     draw:(c,x,y,t)=>auraPulse(c,x,y,'#6644ff',t)},
  holy:      {name:'Holy Light',   rarity:'epic',     draw:(c,x,y,t)=>auraHoly(c,x,y,t)},
  toxic_mist:{name:'Toxic Mist',   rarity:'rare',     draw:(c,x,y,t)=>auraFlame(c,x,y,'#7CFF6B',t)},
  storm:     {name:'Storm Static', rarity:'epic',     draw:(c,x,y,t)=>auraStorm(c,x,y,t)},
  prism:     {name:'Prism Aura',   rarity:'legendary',draw:(c,x,y,t)=>auraPrism(c,x,y,t)},
  usa_aura:  {name:'Star-Spangled',rarity:'legendary',draw:(c,x,y,t)=>auraUSA(c,x,y,t)},
  blackhole: {name:'Black Hole',   rarity:'legendary',draw:(c,x,y,t)=>auraBlackhole(c,x,y,t)},
};
function auraPulse(c,x,y,col,t){
  const r=28+6*Math.sin(t*3);
  c.save(); c.strokeStyle=col; c.lineWidth=2; c.shadowColor=col; c.shadowBlur=16;
  c.globalAlpha=0.4+0.2*Math.sin(t*3);
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.stroke(); c.restore();
}
function auraFlame(c,x,y,col,t){
  c.save(); c.globalAlpha=0.55;
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2+t*2, r=24+4*Math.sin(t*4+i);
    c.fillStyle=col; c.shadowColor=col; c.shadowBlur=8;
    c.beginPath(); c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,3+Math.sin(t*3+i)*1.5,0,Math.PI*2); c.fill();
  }
  c.restore();
}
function auraHoly(c,x,y,t){
  c.save(); c.strokeStyle='#ffffaa'; c.lineWidth=1.5; c.shadowColor='#ffffaa'; c.shadowBlur=20;
  [20,30,40].forEach((r,i)=>{c.globalAlpha=0.12+0.08*Math.sin(t*2+i); c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.stroke();});
  c.restore();
}
function auraStorm(c,x,y,t){
  c.save(); c.globalAlpha=0.65;
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2+t*3;
    c.strokeStyle='#e0f7ff'; c.lineWidth=1.5; c.shadowColor='#aaeeff'; c.shadowBlur=6;
    c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.cos(a)*28,y+Math.sin(a)*28); c.stroke();
  }
  c.restore();
}
function auraPrism(c,x,y,t){
  c.save();
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2+t, r=28+4*Math.sin(t*2+i);
    const col=`hsl(${((t*40+i/12*360)%360)},100%,55%)`;
    c.fillStyle=col; c.shadowColor=col; c.shadowBlur=8; c.globalAlpha=0.55;
    c.beginPath(); c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,3,0,Math.PI*2); c.fill();
  }
  c.restore();
}
function auraUSA(c,x,y,t){
  c.save();
  ['#cc2222','#ffffff','#2244cc'].forEach((col,i)=>{
    const r=20+i*9+3*Math.sin(t*2+i);
    c.strokeStyle=col; c.lineWidth=2.5; c.shadowColor=col; c.shadowBlur=10; c.globalAlpha=0.45;
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.stroke();
  });
  c.restore();
}
function auraBlackhole(c,x,y,t){
  const grad=c.createRadialGradient(x,y,0,x,y,42);
  grad.addColorStop(0,'rgba(0,0,0,0.75)'); grad.addColorStop(0.6,'rgba(40,0,60,0.35)'); grad.addColorStop(1,'rgba(0,0,0,0)');
  c.save(); c.globalCompositeOperation='multiply'; c.fillStyle=grad; c.beginPath(); c.arc(x,y,42,0,Math.PI*2); c.fill(); c.restore();
  c.save(); c.strokeStyle='#8800ff'; c.lineWidth=2; c.shadowColor='#aa00ff'; c.shadowBlur=14;
  c.globalAlpha=0.6+0.3*Math.sin(t*5); c.beginPath(); c.arc(x,y,34,0,Math.PI*2); c.stroke(); c.restore();
}

// ── TRAILS ────────────────────────────────────────────────
const TRAIL_DEFS = {
  none:        {name:'No Trail',       rarity:'common',   color:null},
  cyan_dust:   {name:'Cyan Dust',      rarity:'common',   color:'#08d9d6'},
  fire_trail:  {name:'Fire Trail',     rarity:'rare',     color:'#ff7b2e'},
  void_trail:  {name:'Void Smoke',     rarity:'rare',     color:'#6644ff'},
  gold_trail:  {name:'Gold Glitter',   rarity:'epic',     color:'#ffd700'},
  blood_trail: {name:'Blood Drops',    rarity:'epic',     color:'#ff2e63'},
  toxic_trail: {name:'Toxic Drip',     rarity:'rare',     color:'#7CFF6B'},
  star_trail:  {name:'Stardust',       rarity:'legendary',color:'cycle'},
  usa_trail:   {name:'Red White Blue', rarity:'legendary',color:'usa'},
  prism_trail: {name:'Prism Trail',    rarity:'legendary',color:'prism'},
};

// ── GLOW FX ───────────────────────────────────────────────
const GLOW_DEFS = {
  classic_glow:{name:'Arcade Cyan',   rarity:'common',   bc:()=>'#08d9d6', gc:()=>'#08d9d6'},
  hot_pink:    {name:'Hot Pink',      rarity:'common',   bc:()=>'#ff2e63', gc:()=>'#ff2e63'},
  void_purple: {name:'Void Purple',   rarity:'rare',     bc:()=>'#9b2cff', gc:()=>'#9b2cff'},
  solar_gold:  {name:'Solar Gold',    rarity:'rare',     bc:()=>'#ffd700', gc:()=>'#ffaa00'},
  toxic_green: {name:'Toxic Green',   rarity:'rare',     bc:()=>'#7CFF6B', gc:()=>'#7CFF6B'},
  ice_white:   {name:'Ice White',     rarity:'epic',     bc:()=>'#e0f7ff', gc:()=>'#aaeeff'},
  inferno:     {name:'Inferno',       rarity:'epic',     bc:(t)=>heatCycle(t), gc:(t)=>heatCycle(t)},
  chromatic:   {name:'Chromatic',     rarity:'epic',     bc:(t)=>hsl((t*50)%360), gc:(t)=>hsl((t*50+120)%360)},
  usa_glow:    {name:'American Dream',rarity:'legendary',bc:(t)=>usaCycle(t), gc:(t)=>usaCycle(t)},
  ghost_white: {name:'Ghost White',   rarity:'legendary',bc:()=>'#ffffff', gc:()=>'rgba(255,255,255,0.35)'},
};

// ── ENEMY THEMES ─────────────────────────────────────────
const ENEMY_DEFS = {
  default:   {name:'Default',      rarity:'common',   cm:{grunt:{A:'#ff2e63',B:'#7a0a26'},fast:{A:'#ffae00',B:'#7a4d00'},tank:{A:'#9b2cff',B:'#3d0f66'}}},
  cyber:     {name:'Cyber Corp',   rarity:'rare',     cm:{grunt:{A:'#00ffcc',B:'#006644'},fast:{A:'#00aaff',B:'#004488'},tank:{A:'#ff00aa',B:'#660044'}}},
  lava:      {name:'Lava Spawn',   rarity:'rare',     cm:{grunt:{A:'#ff4400',B:'#660000'},fast:{A:'#ffaa00',B:'#664400'},tank:{A:'#ff7700',B:'#441100'}}},
  void_spawn:{name:'Void Spawn',   rarity:'epic',     cm:{grunt:{A:'#8800ff',B:'#220044'},fast:{A:'#4400ff',B:'#110033'},tank:{A:'#cc00ff',B:'#440055'}}},
  undead:    {name:'Undead Horde', rarity:'epic',     cm:{grunt:{A:'#88cc44',B:'#223300'},fast:{A:'#aabb55',B:'#334400'},tank:{A:'#66aa33',B:'#112200'}}},
  gold_army: {name:'Gold Army',    rarity:'legendary',cm:{grunt:{A:'#ffd700',B:'#665500'},fast:{A:'#ffaa00',B:'#664400'},tank:{A:'#ff8800',B:'#442200'}}},
  star_force:{name:'Star Force',   rarity:'legendary',cm:{grunt:{A:'#cc2222',B:'#660000'},fast:{A:'#2244cc',B:'#001166'},tank:{A:'#dddddd',B:'#555555'}}},
};

// ── COLOR HELPERS ─────────────────────────────────────────
function hsl(h,s=100,l=55){ return `hsl(${h},${s}%,${l}%)`; }
function heatCycle(t){ const v=(Math.sin(t*1.8)+1)/2; return `rgb(255,${Math.round(v*110)},0)`; }
function usaCycle(t){ return ['#cc2222','#ffffff','#2244cc'][Math.floor(t*1.5)%3]; }
function trailColor(key,t){
  if(key==='cycle') return hsl((t*50)%360);
  if(key==='usa')   return usaCycle(t);
  if(key==='prism') return hsl((t*50+Math.random()*60)%360);
  return key;
}

// ── PIXEL GRID HELPER ─────────────────────────────────────
function pixelGrid(c,x,y,grid,sz,pal){
  for(let r=0;r<grid.length;r++) for(let col=0;col<grid[r].length;col++){
    const ch=grid[r][col]; if(ch==='.'||!pal[ch]) continue;
    c.fillStyle=pal[ch]; c.fillRect(Math.round(x+col*sz),Math.round(y+r*sz),sz+0.5,sz+0.5);
  }
}

// ── PLAYER SPRITE ─────────────────────────────────────────
// 6×6 grid, each cell = 5px → 30×30px total
const P_GRID = ['..BB..','BBCCBB','BCDDCB','BCDDCB','BBCCBB','..BB..'];
// draw player at center cx,cy with cosmetics applied
function drawPlayer(c, cx, cy, t){
  const body = BODY_DEFS[save.equipped.body] || BODY_DEFS.classic;
  const SZ=5;
  const sx=cx-15, sy=cy-15; // top-left of 30×30 sprite
  // aura (behind player)
  const auraDef=AURA_DEFS[save.equipped.aura];
  if(auraDef) auraDef.draw(c,cx,cy,t);
  // body
  c.save(); c.shadowColor=body.pal.A; c.shadowBlur=14;
  pixelGrid(c,sx,sy,P_GRID,SZ,{B:body.pal.B,C:body.pal.A,D:body.pal.C});
  c.restore();
  // hat — pass sprite top-left
  const hatDef=HAT_DEFS[save.equipped.hat];
  if(hatDef) hatDef.draw(c,sx,sy,t);
}

// ── ENEMY SPRITES ─────────────────────────────────────────
const E_GRIDS = {
  grunt:['.AA.','AAAA','ABBA','.AA.'],
  fast: ['.A..','AAAA','.AA.','.A..'],
  tank: ['AABBA','ABBBA','ABBBA','AABBA'],
};
function drawEnemy(c,e,t){
  const theme=ENEMY_DEFS[save.equipped.enemyTheme]||ENEMY_DEFS.default;
  const pal=theme.cm[e.type]||theme.cm.grunt;
  const grid=E_GRIDS[e.type]||E_GRIDS.grunt;
  const sz=e.type==='tank'?6:4.5;
  const gw=grid[0].length*sz, gh=grid.length*sz;
  c.save(); c.shadowColor=pal.A; c.shadowBlur=9;
  pixelGrid(c,e.x-gw/2,e.y-gh/2,grid,sz,{A:pal.A,B:pal.B});
  c.restore();
}

// ── BULLET (diamond) ──────────────────────────────────────
function drawBullet(c,b,t){
  const gd=GLOW_DEFS[save.equipped.glow]||GLOW_DEFS.classic_glow;
  const col=gd.bc(t), glow=gd.gc(t);
  c.save(); c.fillStyle=col; c.shadowColor=glow; c.shadowBlur=10;
  c.beginPath();
  c.moveTo(b.x,b.y-b.r*1.7); c.lineTo(b.x+b.r,b.y); c.lineTo(b.x,b.y+b.r*1.7); c.lineTo(b.x-b.r,b.y);
  c.closePath(); c.fill(); c.restore();
}

// ── ORBITER ───────────────────────────────────────────────
function drawOrbiter(c,o,t){
  const gd=GLOW_DEFS[save.equipped.glow]||GLOW_DEFS.classic_glow;
  const col=gd.gc(t);
  c.save(); c.fillStyle=col; c.shadowColor=col; c.shadowBlur=14;
  c.beginPath(); c.arc(o.x,o.y,o.r,0,Math.PI*2); c.fill(); c.restore();
}

// ── XP GEM (proper diamond) ───────────────────────────────
function drawGem(c,g){
  c.save(); c.fillStyle='#08d9d6'; c.shadowColor='#08d9d6'; c.shadowBlur=8;
  c.beginPath(); c.moveTo(g.x,g.y-5); c.lineTo(g.x+4,g.y); c.lineTo(g.x,g.y+5); c.lineTo(g.x-4,g.y); c.closePath(); c.fill();
  c.fillStyle='rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(g.x,g.y-3); c.lineTo(g.x+2,g.y); c.lineTo(g.x,g.y); c.lineTo(g.x-2,g.y); c.closePath(); c.fill();
  c.restore();
}

// ── COIN PICKUP ───────────────────────────────────────────
function drawCoin(c,coin){
  c.save(); c.fillStyle='#ffd700'; c.shadowColor='#ffd700'; c.shadowBlur=8;
  c.beginPath(); c.arc(coin.x,coin.y,5,0,Math.PI*2); c.fill();
  c.fillStyle='#5a3e00'; c.font='bold 6px monospace'; c.textAlign='center'; c.textBaseline='middle';
  c.fillText('Q',coin.x,coin.y+0.5); c.restore();
}

// ── GACHA POOL ────────────────────────────────────────────
function rollRarity(){
  const r=Math.random();
  if(r<0.50) return 'common';
  if(r<0.80) return 'rare';
  if(r<0.96) return 'epic';
  return 'legendary';
}
const GACHA_CATS = [
  {kind:'body',      defs:BODY_DEFS,  ownKey:'body'},
  {kind:'hat',       defs:HAT_DEFS,   ownKey:'hat'},
  {kind:'aura',      defs:AURA_DEFS,  ownKey:'aura'},
  {kind:'trail',     defs:TRAIL_DEFS, ownKey:'trail'},
  {kind:'glow',      defs:GLOW_DEFS,  ownKey:'glow'},
  {kind:'enemyTheme',defs:ENEMY_DEFS, ownKey:'enemyTheme'},
  {kind:'relic',     defs:RELIC_DEFS, ownKey:null},
];
function doPull(){
  save.pity=(save.pity||0)+1;
  let rar;
  if(save.pity>=20){ rar=Math.random()<0.8?'epic':'legendary'; save.pity=0; }
  else { rar=rollRarity(); if(rar==='epic'||rar==='legendary') save.pity=0; }
  // build pool of that rarity across all categories
  let pool=[];
  for(const cat of GACHA_CATS){
    for(const id in cat.defs){
      if(cat.defs[id].rarity===rar) pool.push({kind:cat.kind,id,def:cat.defs[id],ownKey:cat.ownKey});
    }
  }
  if(!pool.length){ pool=[]; for(const cat of GACHA_CATS) for(const id in cat.defs) if(cat.defs[id].rarity==='common') pool.push({kind:cat.kind,id,def:cat.defs[id],ownKey:cat.ownKey}); }
  const item=pool[Math.floor(Math.random()*pool.length)];
  let isNew=false;
  if(item.kind==='relic'){
    save.relicLevels[item.id]=(save.relicLevels[item.id]||0)+1;
    isNew=save.relicLevels[item.id]===1;
  } else {
    const arr=save.owned[item.ownKey];
    if(arr&&!arr.includes(item.id)){ arr.push(item.id); isNew=true; }
  }
  return {item,isNew,rarity:rar};
}

// ── PERMANENT STATS (from relics) ─────────────────────────
function permStats(){
  const s={maxHpBonus:0,speedMult:1,coinMult:1,dmgMult:1,fireRateMult:1,
    lifestealStacks:0,extraLives:0,startRerolls:0,baseDmgBonus:0,
    magnetBonus:0,critBonus:0,berserkerStacks:0,cdReduction:0,homingStr:0,deathsDoor:0};
  for(const id in save.relicLevels){
    const def=RELIC_DEFS[id]; const n=save.relicLevels[id];
    if(def&&n>0) def.apply(s,n);
  }
  return s;
}

// ── IN-RUN POWERUPS ───────────────────────────────────────
const POWERUP_DEFS = [
  {id:'dmg',      name:'Power Surge',     icon:'⚔', rarity:'common',   desc:'+15% dmg',              apply:p=>{p.dmgMult*=1.15;}},
  {id:'firerate', name:'Rapid Fire',      icon:'▶', rarity:'common',   desc:'+15% fire rate',        apply:p=>{p.fireRateMult*=1.15;}},
  {id:'speed',    name:'Adrenaline',      icon:'◈', rarity:'common',   desc:'+10% move speed',       apply:p=>{p.speedMult*=1.10;}},
  {id:'maxhp',    name:'Vitality',        icon:'❤', rarity:'common',   desc:'+25 max HP, full heal', apply:p=>{p.maxHp+=25;p.hp=p.maxHp;}},
  {id:'magnet',   name:'Magnet',          icon:'○', rarity:'common',   desc:'+50% pickup range',     apply:p=>{p.magnetRange*=1.5;}},
  {id:'pierce',   name:'Piercing Shot',   icon:'◆', rarity:'rare',     desc:'Bullets pierce +1',     apply:p=>{p.pierce+=1;}},
  {id:'multi',    name:'Multishot',       icon:'◉', rarity:'rare',     desc:'+1 projectile',         apply:p=>{p.projectiles+=1;}},
  {id:'orbit',    name:'Orbit Drone',     icon:'◎', rarity:'rare',     desc:'+1 orbit drone',        apply:p=>{p.orbiters+=1;}},
  {id:'regen',    name:'Regeneration',    icon:'⟳', rarity:'rare',     desc:'Regen 1HP/3s',          apply:p=>{p.regen+=1/3;}},
  {id:'thorns',   name:'Thorns',          icon:'⬟', rarity:'rare',     desc:'Reflect 30% contact',   apply:p=>{p.thorns+=0.3;}},
  {id:'haste',    name:'Bullet Time',     icon:'⏩',rarity:'rare',     desc:'+10% speed + fire rate', apply:p=>{p.bulletSpeedMult*=1.1;p.fireRateMult*=1.1;}},
  {id:'crit',     name:'Critical Eye',    icon:'⬡', rarity:'epic',     desc:'+10% crit (2× dmg)',    apply:p=>{p.critChance+=0.10;}},
  {id:'explode',  name:'Explosive Rounds',icon:'💥',rarity:'epic',     desc:'Bullets explode AoE',   apply:p=>{p.explosive=true;}},
  {id:'bigdrone', name:'Drone Overcharge',icon:'☉', rarity:'epic',     desc:'Drones bigger+stronger', apply:p=>{p.orbiterPower+=0.5;}},
  {id:'leech',    name:'Bloodthirst',     icon:'⬢', rarity:'epic',     desc:'15% heal on kill',      apply:p=>{p.lifestealChance+=0.15;}},
  {id:'chain',    name:'Chain Lightning', icon:'⚡',rarity:'epic',     desc:'Bullets arc to next',   apply:p=>{p.chain+=1;}},
  {id:'gravity',  name:'Gravity Well',    icon:'◐', rarity:'epic',     desc:'Pull enemies in',       apply:p=>{p.gravityPull+=60;}},
  {id:'dtap',     name:'Double Tap',      icon:'⬙', rarity:'legendary',desc:'30% chance 2nd shot',   apply:p=>{p.doubleTapChance+=0.30;}},
  {id:'shield',   name:'Shield Bubble',   icon:'◯', rarity:'legendary',desc:'Block 1 hit every 8s',  apply:p=>{p.shieldCooldown=8;p.shieldTimer=0;}},
];
function pickPowerups(n=3){
  const pool=POWERUP_DEFS.slice(), out=[];
  for(let i=0;i<n&&pool.length;i++) out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  return out;
}

// expose everything
window.NQ={
  save, writeSave,
  BODY_DEFS, HAT_DEFS, AURA_DEFS, TRAIL_DEFS, GLOW_DEFS, ENEMY_DEFS, RELIC_DEFS,
  GACHA_CATS, POWERUP_DEFS,
  idleRate,idleCap,idleYield,idleTick,idleCollect,
  doPull, rollRarity, permStats, pickPowerups,
  drawPlayer, drawEnemy, drawBullet, drawOrbiter, drawGem, drawCoin,
  pixelGrid, hsl, heatCycle, usaCycle, trailColor,
};
