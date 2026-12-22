// ============================================================
// NEON QUARTERS — run loop + gamepad support
// ============================================================
'use strict';
(function(){
const { ctx, W, H, save, writeSave, RELIC_DEFS, POWERUP_DEFS, TRAIL_DEFS,
        pickPowerupChoices, buildPermanentStats,
        drawPlayer, drawEnemy, drawBullet, drawOrbiter, drawXpGem, drawCoinPickup,
        drawGrid, chromaCycle, usaCycle } = window.NQ;

// ── KEYBOARD ─────────────────────────────────────────────
const keys = {};
window.addEventListener('keydown', e=>{
  keys[e.key.toLowerCase()]=true;
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault();
});
window.addEventListener('keyup', e=>{ keys[e.key.toLowerCase()]=false; });

// ── GAMEPAD ───────────────────────────────────────────────
// Poll each frame; use first connected gamepad
let gpPrev = {}; // track button state last frame to detect presses
function getGamepad(){ const g=navigator.getGamepads?.(); return g&&g[0]?g[0]:null; }
function gpAxis(gp, i){ return Math.abs(gp.axes[i])>0.12 ? gp.axes[i] : 0; }
function gpBtn(gp, i){ return gp.buttons[i]?.pressed||false; }
function gpBtnPress(gp, i){ return gpBtn(gp,i) && !gpPrev[i]; }

function getInputVec(){
  let x=0,y=0;
  // keyboard
  if(keys['w']||keys['arrowup'])    y-=1;
  if(keys['s']||keys['arrowdown'])  y+=1;
  if(keys['a']||keys['arrowleft'])  x-=1;
  if(keys['d']||keys['arrowright']) x+=1;
  // gamepad left stick
  const gp = getGamepad();
  if(gp){ x += gpAxis(gp,0); y += gpAxis(gp,1); }
  const len=Math.hypot(x,y);
  return len>0 ? {x:x/len, y:y/len} : {x:0,y:0};
}

// right stick aim direction (overrides auto-aim when pushed)
function getAimVec(){
  const gp=getGamepad(); if(!gp) return null;
  const rx=gpAxis(gp,2), ry=gpAxis(gp,3);
  const len=Math.hypot(rx,ry);
  return len>0.25 ? {x:rx/len,y:ry/len} : null;
}

// ── RUN STATE ─────────────────────────────────────────────
let player, enemies, bullets, gems, coinPickups, particles, orbiterAngle, trailParticles;
let waveTimer, waveNumber, spawnTimer, runTime, score, runCoins, killCount;
let state = 'idle';
let lastTs = 0, rafId = null;

function freshPlayer(){
  const perm = buildPermanentStats();
  return {
    x:W/2, y:H/2, r:12,
    maxHp: 100+perm.maxHpBonus,
    hp:    100+perm.maxHpBonus,
    speed: 180*perm.speedMult,
    speedMult:1, dmgMult:perm.dmgMult, fireRateMult:perm.fireRateMult,
    bulletSpeedMult:1, coinMult:perm.coinMult,
    baseDmg: 8+perm.baseDmgBonus,
    baseFireCooldown: 0.45*(1-Math.min(0.5,perm.cdReduction)),
    fireTimer:0,
    pierce:0, projectiles:1,
    orbiters:0, orbiterPower:0,
    magnetRange: 65*(1+perm.magnetBonus),
    regen:0, regenTimer:0,
    critChance: perm.critBonus, explosive:false, thorns:0,
    lifestealChance:0, lifestealKillCounter:0,
    chain:0, gravityPull:0, doubleTapChance:0,
    shieldCooldown:0, shieldTimer:0, shieldActive:false,
    warpCooldown:0, warpTimer:99,
    berserkerStacks:perm.berserkerStacks,
    homingStr:perm.homingStr,
    deathsDoor:perm.deathsDoor,
    extraLives:perm.extraLives,
    rerolls:perm.startRerolls,
    level:1, xp:0, xpNeeded:8,
    appliedPowerups:{},
    vx:0, vy:0, // velocity for trail
  };
}

function resetRun(){
  player=freshPlayer();
  enemies=[]; bullets=[]; gems=[]; coinPickups=[]; particles=[]; trailParticles=[];
  orbiterAngle=0;
  waveTimer=0; waveNumber=1; spawnTimer=0;
  runTime=0; score=0; runCoins=0; killCount=0;
  updateHud();
}

// ── ENEMY SPAWNING ────────────────────────────────────────
function enemyStatsFor(type,wave){
  const s=1+(wave-1)*0.13;
  if(type==='fast') return {hp:8*s,  speed:130+wave*2,  dmg:8,  r:9,  xp:3, coin:1};
  if(type==='tank') return {hp:50*s, speed:45+wave*0.5, dmg:18, r:17, xp:10,coin:4};
  return               {hp:14*s, speed:75+wave*1.5, dmg:10, r:10, xp:4, coin:2};
}
function spawnEnemy(){
  const wave=waveNumber;
  let type='grunt';
  const r=Math.random();
  if(wave>=3 && r<0.28) type='fast';
  if(wave>=5 && r<0.13) type='tank';
  const edge=Math.floor(Math.random()*4);
  let x,y;
  if(edge===0){x=Math.random()*W;y=-22;}
  else if(edge===1){x=W+22;y=Math.random()*H;}
  else if(edge===2){x=Math.random()*W;y=H+22;}
  else{x=-22;y=Math.random()*H;}
  const st=enemyStatsFor(type,wave);
  enemies.push({type,x,y,hp:st.hp,maxHp:st.hp,speed:st.speed,dmg:st.dmg,r:st.r,xp:st.xp,coin:st.coin,flashTimer:0});
}
function spawnRateFor(wave){ return Math.max(0.15,1.1-wave*0.06); }

// ── COMBAT ────────────────────────────────────────────────
function nearestEnemy(){
  let best=null,bestD=Infinity;
  for(const e of enemies){ const d=(e.x-player.x)**2+(e.y-player.y)**2; if(d<bestD){bestD=d;best=e;} }
  return best;
}

function effectiveDmg(){
  let d=player.baseDmg*player.dmgMult;
  if(player.berserkerStacks>0){
    const missingPct=1-player.hp/player.maxHp;
    d*=(1+missingPct*0.1*player.berserkerStacks);
  }
  if(player.deathsDoor>0 && player.hp/player.maxHp<0.2) d*=1.4;
  return d;
}

function fireAt(aimOverride){
  const target=aimOverride||nearestEnemy();
  if(!target) return;
  let dx,dy;
  if(aimOverride&&aimOverride.x!==undefined&&aimOverride.vx===undefined){
    dx=aimOverride.x; dy=aimOverride.y;
  } else {
    dx=target.x-player.x; dy=target.y-player.y;
    const d=Math.hypot(dx,dy)||1; dx/=d; dy/=d;
  }
  const ang=Math.atan2(dy,dx);
  const spread=player.projectiles>1?0.18:0;
  const startAng=ang-spread*(player.projectiles-1)/2;
  const dmg=effectiveDmg();
  for(let i=0;i<player.projectiles;i++){
    const a=startAng+spread*i;
    const bul={
      x:player.x,y:player.y,
      vx:Math.cos(a)*420*player.bulletSpeedMult,
      vy:Math.sin(a)*420*player.bulletSpeedMult,
      r:4,pierce:player.pierce,hitSet:new Set(),dmg
    };
    bullets.push(bul);
    if(Math.random()<player.doubleTapChance) bullets.push({...bul,hitSet:new Set()});
  }
}

function spawnParticle(x,y,color,size=4){
  particles.push({x,y,vx:(Math.random()-0.5)*130,vy:(Math.random()-0.5)*130,life:0.45,maxLife:0.45,color,size});
}

function damageEnemy(e,dmg){
  if(e.dead) return;
  e.hp-=dmg; e.flashTimer=0.08;
  if(e.hp<=0) killEnemy(e);
}

function killEnemy(e){
  e.dead=true; killCount++;
  score+=Math.round(e.xp*8);
  const theme=window.NQ.ENEMY_THEME_DEFS[save.equipped.enemyTheme]||window.NQ.ENEMY_THEME_DEFS.default;
  const col=theme.colorMap[e.type]?.A||'#ff2e63';
  for(let i=0;i<6;i++) spawnParticle(e.x,e.y,col);
  gems.push({x:e.x,y:e.y,value:e.xp});
  if(Math.random()<0.5) coinPickups.push({x:e.x+(Math.random()-0.5)*10,y:e.y+(Math.random()-0.5)*10,value:e.coin});
  if(player.lifestealStacks){
    player.lifestealKillCounter++;
    if(player.lifestealKillCounter>=Math.max(4,20/Math.max(1,player.lifestealStacks))){
      player.lifestealKillCounter=0;
      player.hp=Math.min(player.maxHp,player.hp+1);
    }
  }
  if(player.lifestealChance>0&&Math.random()<player.lifestealChance)
    player.hp=Math.min(player.maxHp,player.hp+2);
}

// ── UPDATE ────────────────────────────────────────────────
function update(dt){
  const t=runTime;
  runTime+=dt;
  waveTimer+=dt;
  if(waveTimer>18){ waveTimer=0; waveNumber++; }

  // shield regen
  if(player.shieldCooldown>0&&!player.shieldActive){
    player.shieldTimer+=dt;
    if(player.shieldTimer>=player.shieldCooldown){ player.shieldActive=true; player.shieldTimer=0; }
  }
  // warp cooldown
  if(player.warpCooldown>0) player.warpTimer=Math.min(player.warpTimer+dt,player.warpCooldown);

  // movement
  const iv=getInputVec();
  const prevX=player.x, prevY=player.y;
  player.x+=iv.x*player.speed*dt;
  player.y+=iv.y*player.speed*dt;
  player.x=Math.max(player.r,Math.min(W-player.r,player.x));
  player.y=Math.max(player.r,Math.min(H-player.r,player.y));
  player.vx=(player.x-prevX)/Math.max(dt,0.001);
  player.vy=(player.y-prevY)/Math.max(dt,0.001);

  // trail particles
  const trailDef=TRAIL_DEFS[save.equipped.trail];
  if(trailDef&&trailDef.color&&(iv.x!==0||iv.y!==0)){
    let col=trailDef.color;
    if(col==='cycle') col=chromaCycle(t,0);
    else if(col==='usa') col=usaCycle(t);
    else if(col==='prism') col=chromaCycle(t,Math.random());
    trailParticles.push({x:player.x,y:player.y,vx:(Math.random()-0.5)*20,vy:(Math.random()-0.5)*20,life:0.3,maxLife:0.3,color:col});
  }
  trailParticles=trailParticles.filter(p=>{ p.x+=p.vx*dt; p.y+=p.vy*dt; p.life-=dt; return p.life>0; });

  // regen
  if(player.regen>0){ player.regenTimer+=dt; if(player.regenTimer>=1){player.regenTimer=0;player.hp=Math.min(player.maxHp,player.hp+player.regen);} }

  // gravity pull
  if(player.gravityPull>0){
    for(const e of enemies){
      const dx=player.x-e.x, dy=player.y-e.y, d=Math.hypot(dx,dy)||1;
      if(d<200){ e.x+=dx/d*player.gravityPull*dt; e.y+=dy/d*player.gravityPull*dt; }
    }
  }

  // aim + fire
  player.fireTimer-=dt;
  if(player.fireTimer<=0){
    const aimVec=getAimVec();
    if(aimVec){ fireAt(aimVec); player.fireTimer=player.baseFireCooldown/player.fireRateMult; }
    else { const tgt=nearestEnemy(); if(tgt){ fireAt(null); player.fireTimer=player.baseFireCooldown/player.fireRateMult; } }
  }

  // gamepad special: L2/LT = warp, Start = pause
  const gp=getGamepad();
  if(gp){
    if(gpBtnPress(gp,9)){ // Start
      if(state==='playing'){ state='paused'; document.getElementById('overlay-pause').classList.remove('hidden'); }
    }
    // South(0)=confirm on start/gameover overlays handled in keydown equiv below
    if(gpBtnPress(gp,6)&&player.warpCooldown>0&&player.warpTimer>=player.warpCooldown){ // L2
      doWarp();
    }
    // update prev
    gp.buttons.forEach((_,i)=>{ gpPrev[i]=gpBtn(gp,i); });
  }

  // orbiters
  if(player.orbiters>0) orbiterAngle+=dt*2.2;

  // spawn
  spawnTimer-=dt;
  if(spawnTimer<=0){ spawnEnemy(); spawnTimer=spawnRateFor(waveNumber); }

  // move bullets + homing
  for(const b of bullets){
    if(player.homingStr>0){
      const tgt=nearestEnemy();
      if(tgt){
        const tdx=tgt.x-b.x, tdy=tgt.y-b.y, td=Math.hypot(tdx,tdy)||1;
        const str=player.homingStr;
        b.vx+=(tdx/td*420-b.vx)*str*dt;
        b.vy+=(tdy/td*420-b.vy)*str*dt;
      }
    }
    b.x+=b.vx*dt; b.y+=b.vy*dt;
  }
  bullets=bullets.filter(b=>b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20&&b.hitSet.size<=b.pierce);

  // bullet-enemy collisions
  for(const b of bullets){
    if(b.hitSet.size>b.pierce) continue;
    for(const e of enemies){
      if(e.dead||b.hitSet.has(e)) continue;
      if(Math.hypot(b.x-e.x,b.y-e.y)<b.r+e.r){
        b.hitSet.add(e);
        const crit=Math.random()<player.critChance;
        damageEnemy(e, crit?b.dmg*2:b.dmg);
        if(player.explosive){
          for(const e2 of enemies) if(e2!==e&&!e2.dead&&Math.hypot(e2.x-e.x,e2.y-e.y)<44) damageEnemy(e2,b.dmg*0.5);
        }
        if(player.chain>0){
          let chainTarget=null, cd=Infinity;
          for(const e2 of enemies) if(e2!==e&&!e2.dead){const d2=Math.hypot(e2.x-e.x,e2.y-e.y);if(d2<120&&d2<cd){cd=d2;chainTarget=e2;}}
          if(chainTarget) damageEnemy(chainTarget, b.dmg*0.6);
        }
        if(b.hitSet.size>b.pierce) break;
      }
    }
  }

  // orbiters damage
  if(player.orbiters>0){
    for(let i=0;i<player.orbiters;i++){
      const a=orbiterAngle+(i*(Math.PI*2/player.orbiters));
      const dist=45+player.orbiterPower*10;
      const ox=player.x+Math.cos(a)*dist, oy=player.y+Math.sin(a)*dist;
      const orad=7+player.orbiterPower*4;
      for(const e of enemies) if(!e.dead&&Math.hypot(ox-e.x,oy-e.y)<orad+e.r) damageEnemy(e,(4+player.orbiterPower*3)*player.dmgMult*dt*4);
    }
  }

  enemies=enemies.filter(e=>!e.dead);

  // enemy movement + contact damage
  for(const e of enemies){
    const dx=player.x-e.x, dy=player.y-e.y, d=Math.hypot(dx,dy)||1;
    e.x+=(dx/d)*e.speed*dt; e.y+=(dy/d)*e.speed*dt;
    if(e.flashTimer>0) e.flashTimer-=dt;
    if(d<player.r+e.r){
      if(player.shieldActive){ player.shieldActive=false; player.shieldTimer=0; flashScreen('#08d9d6'); }
      else { player.hp-=e.dmg*dt*2.2; if(player.thorns>0) damageEnemy(e,e.dmg*player.thorns*dt*2.2); }
    }
  }

  // gem pickup
  for(const g of gems){
    const d=Math.hypot(player.x-g.x,player.y-g.y);
    if(d<player.magnetRange){const dx=player.x-g.x,dy=player.y-g.y;g.x+=(dx/d)*280*dt;g.y+=(dy/d)*280*dt;}
    if(d<player.r+5){g.collected=true;player.xp+=g.value;}
  }
  gems=gems.filter(g=>!g.collected);

  // coin pickup
  for(const c of coinPickups){
    const d=Math.hypot(player.x-c.x,player.y-c.y);
    if(d<player.magnetRange){const dx=player.x-c.x,dy=player.y-c.y;c.x+=(dx/d)*280*dt;c.y+=(dy/d)*280*dt;}
    if(d<player.r+6){c.collected=true;runCoins+=Math.round(c.value*player.coinMult);}
  }
  coinPickups=coinPickups.filter(c=>!c.collected);

  // particles
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
  particles=particles.filter(p=>p.life>0);

  // level up
  if(player.xp>=player.xpNeeded){
    player.xp-=player.xpNeeded; player.level++;
    player.xpNeeded=Math.round(player.xpNeeded*1.32+2);
    triggerLevelUp();
  }

  // death
  if(player.hp<=0){
    if(player.extraLives>0){ player.extraLives--; player.hp=player.maxHp*0.5; flashScreen('#08d9d6'); }
    else endRun();
  }

  updateHud();
}

function doWarp(){
  if(player.warpTimer<player.warpCooldown) return;
  player.warpTimer=0;
  const cx=W/2+(-0.5+Math.random())*W*0.6;
  const cy=H/2+(-0.5+Math.random())*H*0.6;
  spawnParticle(player.x,player.y,'#ffd700',6);
  player.x=cx; player.y=cy;
  spawnParticle(player.x,player.y,'#ffd700',6);
}

// ── RENDER ────────────────────────────────────────────────
function render(){
  ctx.clearRect(0,0,W,H);
  const t=runTime||0;

  drawGrid(t);

  if(!player) return;

  // trail
  for(const p of trailParticles){
    ctx.globalAlpha=p.life/p.maxLife*0.7;
    ctx.fillStyle=p.color;
    ctx.beginPath(); ctx.arc(p.x,p.y,3,0,Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha=1;

  for(const g of gems) drawXpGem(g);
  for(const c of coinPickups) drawCoinPickup(c);

  for(const e of enemies){
    if(e.flashTimer>0){ctx.save();ctx.globalCompositeOperation='lighter';drawEnemy(e,t);ctx.restore();}
    else drawEnemy(e,t);
  }

  for(const b of bullets) drawBullet(b,t);

  if(player.orbiters>0){
    for(let i=0;i<player.orbiters;i++){
      const a=orbiterAngle+(i*(Math.PI*2/player.orbiters));
      const dist=45+player.orbiterPower*10;
      drawOrbiter({x:player.x+Math.cos(a)*dist,y:player.y+Math.sin(a)*dist,r:7+player.orbiterPower*4},t);
    }
  }

  drawPlayer(player,t);

  // shield ring
  if(player.shieldCooldown>0){
    ctx.save();
    if(player.shieldActive){
      ctx.strokeStyle='#08d9d6'; ctx.lineWidth=2.5; ctx.shadowColor='#08d9d6'; ctx.shadowBlur=14;
      ctx.globalAlpha=0.7+0.2*Math.sin(t*8);
    } else {
      const prog=Math.min(1,player.shieldTimer/player.shieldCooldown);
      ctx.strokeStyle='#444466'; ctx.lineWidth=1.5; ctx.globalAlpha=0.3;
      ctx.beginPath(); ctx.arc(player.x,player.y,22,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle='#08d9d6'; ctx.globalAlpha=0.5;
      ctx.beginPath(); ctx.arc(player.x,player.y,22,-Math.PI/2,-Math.PI/2+prog*Math.PI*2); ctx.stroke();
    }
    if(player.shieldActive){ ctx.beginPath(); ctx.arc(player.x,player.y,22,0,Math.PI*2); ctx.stroke(); }
    ctx.restore();
  }

  for(const p of particles){
    ctx.globalAlpha=p.life/p.maxLife;
    ctx.fillStyle=p.color;
    ctx.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);
    ctx.globalAlpha=1;
  }

  // HP bar
  const barW=38;
  ctx.fillStyle='#000'; ctx.fillRect(player.x-barW/2,player.y-28,barW,5);
  ctx.fillStyle=player.hp/player.maxHp>0.3?'#08d9d6':'#ff2e63';
  ctx.fillRect(player.x-barW/2,player.y-28,barW*Math.max(0,player.hp/player.maxHp),5);

  // XP bar along bottom of canvas
  const xpPct=player.xp/player.xpNeeded;
  ctx.fillStyle='#1a1530'; ctx.fillRect(0,H-5,W,5);
  ctx.fillStyle='#b06bff'; ctx.fillRect(0,H-5,W*xpPct,5);
}

// ── HUD ───────────────────────────────────────────────────
function updateHud(){
  document.getElementById('hud-score').textContent=score||0;
  document.getElementById('hud-wave').textContent=waveNumber||1;
  document.getElementById('hud-hp').textContent=player?Math.max(0,Math.round(player.hp)):100;
  document.getElementById('hud-coins').textContent=save.coins+(runCoins||0);
}

function flashScreen(color){
  const el=document.getElementById('flash');
  el.style.background=color; el.style.transition='none'; el.style.opacity='0.5';
  requestAnimationFrame(()=>{ el.style.transition='opacity .3s'; el.style.opacity='0'; });
}

// ── LEVEL UP ─────────────────────────────────────────────
function triggerLevelUp(){
  state='levelup';
  const choices=pickPowerupChoices(3);
  const wrap=document.getElementById('levelup-cards');
  wrap.innerHTML='';
  choices.forEach(def=>{
    const card=document.createElement('div');
    card.className=`pcard rarity-${def.rarity}`;
    card.innerHTML=`<div class="picon">${def.icon}</div><div class="pname">${def.name}</div><div class="pdesc">${def.desc}</div>`;
    card.onclick=()=>{
      def.apply(player);
      player.appliedPowerups[def.id]=(player.appliedPowerups[def.id]||0)+1;
      document.getElementById('overlay-levelup').classList.add('hidden');
      state='playing';
    };
    wrap.appendChild(card);
  });
  if(player.rerolls>0){
    const r=document.createElement('div');
    r.className='pcard rarity-legendary';
    r.innerHTML=`<div class="picon">↺</div><div class="pname">Reroll (${player.rerolls})</div><div class="pdesc">See new choices</div>`;
    r.onclick=()=>{ player.rerolls--; triggerLevelUp(); };
    wrap.appendChild(r);
  }
  document.getElementById('overlay-levelup').classList.remove('hidden');
}

// ── RUN END ───────────────────────────────────────────────
function endRun(){
  state='gameover';
  save.coins+=runCoins;
  save.bestScore=Math.max(save.bestScore,score);
  save.bestWave=Math.max(save.bestWave,waveNumber);
  save.totalRuns++;
  writeSave();
  document.getElementById('go-stats').innerHTML=`
    SCORE: <span style="color:var(--cyan)">${score}</span><br>
    WAVE REACHED: <span style="color:#fff">${waveNumber}</span><br>
    KILLS: <span style="color:var(--pink)">${killCount}</span><br>
    QUARTERS EARNED: <span style="color:var(--gold)">+${runCoins}</span><br>
    <span style="color:var(--dim);font-size:10px;">BEST: ${save.bestScore} pts · WAVE ${save.bestWave}</span>
  `;
  document.getElementById('overlay-gameover').classList.remove('hidden');
  updateHud();
}

// ── LOOP ─────────────────────────────────────────────────
function loop(ts){
  const dt=Math.min(0.05,(ts-lastTs)/1000);
  lastTs=ts;
  if(state==='playing') update(dt);
  render();
  rafId=requestAnimationFrame(loop);
}

function startRun(){
  resetRun();
  ['overlay-start','overlay-gameover','overlay-pause','overlay-levelup'].forEach(id=>document.getElementById(id).classList.add('hidden'));
  state='playing';
  lastTs=performance.now();
}

// ── BUTTONS & KEYS ────────────────────────────────────────
document.getElementById('btn-start').onclick=startRun;
document.getElementById('btn-restart').onclick=startRun;
document.getElementById('btn-resume').onclick=()=>{ document.getElementById('overlay-pause').classList.add('hidden'); state='playing'; };

window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&(state==='playing'||state==='paused')){
    if(state==='playing'){ state='paused'; document.getElementById('overlay-pause').classList.remove('hidden'); }
    else{ state='playing'; document.getElementById('overlay-pause').classList.add('hidden'); }
  }
  // gamepad Start equivalent on keyboard: Enter on pause/gameover/start screens
});

// Poll gamepad Start button while on overlay screens
function pollGamepadMenuInputs(){
  const gp=getGamepad(); if(!gp) return;
  if(state==='idle'&&gpBtnPress(gp,9)) startRun();
  if(state==='gameover'&&gpBtnPress(gp,9)) startRun();
  if(state==='paused'&&gpBtnPress(gp,9)){ state='playing'; document.getElementById('overlay-pause').classList.add('hidden'); }
  gp.buttons.forEach((_,i)=>{ gpPrev[i]=gpBtn(gp,i); });
}
setInterval(pollGamepadMenuInputs, 100);

rafId=requestAnimationFrame(loop);
window.NQ.refreshCoinHud=()=>updateHud();
})();
