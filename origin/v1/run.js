// ============================================================
// NEON QUARTERS — run loop
// ============================================================
'use strict';
(function(){
const { ctx, W, H, save, writeSave, RELIC_DEFS, POWERUP_DEFS,
        pickPowerupChoices, drawPlayer, drawEnemy, drawBullet,
        drawOrbiter, drawXpGem, drawCoinPickup } = window.NQ;

// ---------- input ----------
const keys = {};
window.addEventListener('keydown', e=>{ keys[e.key.toLowerCase()]=true; if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault(); });
window.addEventListener('keyup', e=>{ keys[e.key.toLowerCase()]=false; });

function inputVec(){
  let x=0,y=0;
  if(keys['w']||keys['arrowup']) y-=1;
  if(keys['s']||keys['arrowdown']) y+=1;
  if(keys['a']||keys['arrowleft']) x-=1;
  if(keys['d']||keys['arrowright']) x+=1;
  const len = Math.hypot(x,y);
  if(len>0){ x/=len; y/=len; }
  return {x,y};
}

// ---------- run state ----------
let player, enemies, bullets, gems, coinPickups, particles, orbiterAngle;
let waveTimer, waveNumber, spawnTimer, runTime, score, runCoins, killCount;
let state = 'idle'; // idle | playing | levelup | paused | gameover
let lastTs = 0;
let rafId = null;

function buildPermanentStats(){
  const s = {
    maxHpBonus:0, speedMult:1, coinMult:1, dmgMult:1, fireRateMult:1,
    lifestealStacks:0, extraLives:0, startRerolls:0,
  };
  for(const relicId of Object.keys(save.relicLevels||{})){
    const def = RELIC_DEFS[relicId];
    const n = save.relicLevels[relicId];
    if(def && n>0) def.apply(s, n);
  }
  return s;
}

function freshPlayer(){
  const perm = buildPermanentStats();
  return {
    x: W/2, y: H/2, r: 12,
    maxHp: 100 + perm.maxHpBonus,
    hp: 100 + perm.maxHpBonus,
    speed: 180 * perm.speedMult,
    speedMult: 1,
    dmgMult: perm.dmgMult,
    fireRateMult: perm.fireRateMult,
    bulletSpeedMult: 1,
    coinMult: perm.coinMult,
    baseFireCooldown: 0.45,
    fireTimer: 0,
    pierce: 0,
    projectiles: 1,
    orbiters: 0,
    orbiterPower: 0,
    magnetRange: 60,
    regen: 0,
    regenTimer: 0,
    critChance: 0,
    explosive: false,
    thorns: 0,
    lifestealChance: 0,
    lifestealKillCounter: 0,
    extraLives: perm.extraLives,
    rerolls: perm.startRerolls,
    level: 1,
    xp: 0,
    xpNeeded: 8,
    appliedPowerups: {},
  };
}

function resetRun(){
  player = freshPlayer();
  enemies = []; bullets = []; gems = []; coinPickups = []; particles = [];
  orbiterAngle = 0;
  waveTimer = 0; waveNumber = 1; spawnTimer = 0;
  runTime = 0; score = 0; runCoins = 0; killCount = 0;
  updateHud();
}

// ---------- enemy spawning ----------
function enemyStatsFor(type, wave){
  const scale = 1 + (wave-1)*0.13;
  if(type==='fast') return { hp:8*scale, speed:130+wave*2, dmg:8, r:9, xp:3, coin:1 };
  if(type==='tank') return { hp:50*scale, speed:45+wave*0.5, dmg:18, r:16, xp:10, coin:4 };
  return { hp:14*scale, speed:75+wave*1.5, dmg:10, r:10, xp:4, coin:2 };
}

function spawnEnemy(){
  const wave = waveNumber;
  let type = 'grunt';
  const r = Math.random();
  if(wave>=3 && r<0.25) type='fast';
  if(wave>=5 && r<0.12) type='tank';

  const edge = Math.floor(Math.random()*4);
  let x,y;
  if(edge===0){ x=Math.random()*W; y=-20; }
  else if(edge===1){ x=W+20; y=Math.random()*H; }
  else if(edge===2){ x=Math.random()*W; y=H+20; }
  else { x=-20; y=Math.random()*H; }

  const stats = enemyStatsFor(type, wave);
  enemies.push({ type, x, y, hp:stats.hp, maxHp:stats.hp, speed:stats.speed, dmg:stats.dmg, r:stats.r, xp:stats.xp, coin:stats.coin, flashTimer:0 });
}

function spawnRateFor(wave){
  return Math.max(0.18, 1.1 - wave*0.06);
}

// ---------- combat ----------
function nearestEnemy(){
  let best=null, bestD=Infinity;
  for(const e of enemies){
    const d = (e.x-player.x)**2 + (e.y-player.y)**2;
    if(d<bestD){ bestD=d; best=e; }
  }
  return best;
}

function fireAt(target){
  const dx = target.x-player.x, dy = target.y-player.y;
  const ang = Math.atan2(dy,dx);
  const spread = player.projectiles>1 ? 0.18 : 0;
  const startAng = ang - spread*(player.projectiles-1)/2;
  for(let i=0;i<player.projectiles;i++){
    const a = startAng + spread*i;
    bullets.push({
      x:player.x, y:player.y,
      vx:Math.cos(a)*420*player.bulletSpeedMult,
      vy:Math.sin(a)*420*player.bulletSpeedMult,
      r:4, pierce:player.pierce, hitSet:new Set(),
      dmg: (8) * player.dmgMult,
    });
  }
}

function spawnParticle(x,y,color){
  particles.push({x,y,vx:(Math.random()-0.5)*120,vy:(Math.random()-0.5)*120,life:0.4,maxLife:0.4,color});
}

function damageEnemy(e, dmg){
  e.hp -= dmg;
  e.flashTimer = 0.08;
  if(e.hp<=0 && !e.dead){
    killEnemy(e);
  }
}

function killEnemy(e){
  e.dead = true;
  killCount++;
  score += Math.round(e.xp*8);
  for(let i=0;i<5;i++) spawnParticle(e.x,e.y, e.type==='tank'?'#9b2cff':'#ff2e63');
  gems.push({x:e.x,y:e.y,vx:0,vy:0,value:e.xp});
  if(Math.random()<0.5) coinPickups.push({x:e.x+(Math.random()-0.5)*10,y:e.y+(Math.random()-0.5)*10,value:e.coin});
  if(player.lifestealStacks){
    player.lifestealKillCounter++;
    if(player.lifestealKillCounter >= Math.max(4, 20/Math.max(1,player.lifestealStacks))){
      player.lifestealKillCounter=0;
      player.hp = Math.min(player.maxHp, player.hp+1);
    }
  }
  if(player.lifestealChance>0 && Math.random()<player.lifestealChance){
    player.hp = Math.min(player.maxHp, player.hp+2);
  }
}

// ---------- update ----------
function update(dt){
  runTime += dt;
  waveTimer += dt;
  if(waveTimer > 18){ waveTimer=0; waveNumber++; }

  const iv = inputVec();
  player.x += iv.x*player.speed*dt;
  player.y += iv.y*player.speed*dt;
  player.x = Math.max(player.r, Math.min(W-player.r, player.x));
  player.y = Math.max(player.r, Math.min(H-player.r, player.y));

  if(player.regen>0){
    player.regenTimer += dt;
    if(player.regenTimer>=1){
      player.regenTimer=0;
      player.hp = Math.min(player.maxHp, player.hp+player.regen);
    }
  }

  player.fireTimer -= dt;
  if(player.fireTimer<=0){
    const target = nearestEnemy();
    if(target){
      fireAt(target);
      player.fireTimer = player.baseFireCooldown / player.fireRateMult;
    }
  }

  if(player.orbiters>0){
    orbiterAngle += dt*2.2;
  }

  spawnTimer -= dt;
  if(spawnTimer<=0){
    spawnEnemy();
    spawnTimer = spawnRateFor(waveNumber);
  }

  for(const b of bullets){
    b.x += b.vx*dt; b.y += b.vy*dt;
  }
  bullets = bullets.filter(b=> b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20 && b.hitSet.size <= b.pierce);

  for(const b of bullets){
    if(b.hitSet.size > b.pierce) continue;
    for(const e of enemies){
      if(e.dead || b.hitSet.has(e)) continue;
      const d = Math.hypot(b.x-e.x,b.y-e.y);
      if(d < b.r+e.r){
        b.hitSet.add(e);
        const crit = Math.random()<player.critChance;
        const dmg = crit ? b.dmg*2 : b.dmg;
        damageEnemy(e, dmg);
        if(player.explosive){
          for(const e2 of enemies){
            if(e2!==e && !e2.dead && Math.hypot(e2.x-e.x,e2.y-e.y)<40){
              damageEnemy(e2, b.dmg*0.5);
            }
          }
        }
        if(b.hitSet.size > b.pierce) break;
      }
    }
  }

  if(player.orbiters>0){
    for(let i=0;i<player.orbiters;i++){
      const a = orbiterAngle + (i*(Math.PI*2/player.orbiters));
      const dist = 45 + player.orbiterPower*10;
      const ox = player.x+Math.cos(a)*dist, oy = player.y+Math.sin(a)*dist;
      const orad = 7 + player.orbiterPower*4;
      for(const e of enemies){
        if(e.dead) continue;
        if(Math.hypot(ox-e.x,oy-e.y) < orad+e.r){
          damageEnemy(e, (4+player.orbiterPower*3)*player.dmgMult*dt*4);
        }
      }
    }
  }

  enemies = enemies.filter(e=>!e.dead);

  for(const e of enemies){
    const dx = player.x-e.x, dy = player.y-e.y;
    const d = Math.hypot(dx,dy) || 1;
    e.x += (dx/d)*e.speed*dt;
    e.y += (dy/d)*e.speed*dt;
    if(e.flashTimer>0) e.flashTimer -= dt;

    if(d < player.r+e.r){
      player.hp -= e.dmg*dt*2.2;
      if(player.thorns>0) damageEnemy(e, e.dmg*player.thorns*dt*2.2);
    }
  }

  for(const g of gems){
    const d = Math.hypot(player.x-g.x, player.y-g.y);
    if(d < player.magnetRange){
      const dx=player.x-g.x, dy=player.y-g.y;
      g.x += (dx/d)*260*dt; g.y += (dy/d)*260*dt;
    }
    if(d < player.r+4){
      g.collected = true;
      player.xp += g.value;
    }
  }
  gems = gems.filter(g=>!g.collected);

  for(const c of coinPickups){
    const d = Math.hypot(player.x-c.x, player.y-c.y);
    if(d < player.magnetRange){
      const dx=player.x-c.x, dy=player.y-c.y;
      c.x += (dx/d)*260*dt; c.y += (dy/d)*260*dt;
    }
    if(d < player.r+5){
      c.collected = true;
      runCoins += Math.round(c.value*player.coinMult);
    }
  }
  coinPickups = coinPickups.filter(c=>!c.collected);

  for(const p of particles){
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.life-=dt;
  }
  particles = particles.filter(p=>p.life>0);

  if(player.xp >= player.xpNeeded){
    player.xp -= player.xpNeeded;
    player.level++;
    player.xpNeeded = Math.round(player.xpNeeded*1.32+2);
    triggerLevelUp();
  }

  if(player.hp<=0){
    if(player.extraLives>0){
      player.extraLives--;
      player.hp = player.maxHp*0.5;
      flashScreen('#08d9d6');
    } else {
      endRun();
    }
  }

  updateHud();
}

// ---------- render ----------
function render(){
  ctx.clearRect(0,0,W,H);

  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth=1;
  for(let x=0;x<W;x+=40){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
  for(let y=0;y<H;y+=40){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }

  if(!player) return;

  for(const g of gems) drawXpGem(g);
  for(const c of coinPickups) drawCoinPickup(c);
  for(const e of enemies){
    if(e.flashTimer>0){
      ctx.save(); ctx.globalCompositeOperation='lighter';
      drawEnemy(e); ctx.restore();
    } else drawEnemy(e);
  }
  for(const b of bullets) drawBullet(b);

  if(player.orbiters>0){
    for(let i=0;i<player.orbiters;i++){
      const a = orbiterAngle + (i*(Math.PI*2/player.orbiters));
      const dist = 45 + player.orbiterPower*10;
      drawOrbiter({x:player.x+Math.cos(a)*dist, y:player.y+Math.sin(a)*dist, r:7+player.orbiterPower*4});
    }
  }

  drawPlayer(player);

  for(const p of particles){
    ctx.globalAlpha = p.life/p.maxLife;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x-2,p.y-2,4,4);
    ctx.globalAlpha = 1;
  }

  const barW = 36;
  ctx.fillStyle='#000'; ctx.fillRect(player.x-barW/2, player.y-26, barW, 5);
  ctx.fillStyle = player.hp/player.maxHp > 0.3 ? '#08d9d6' : '#ff2e63';
  ctx.fillRect(player.x-barW/2, player.y-26, barW*Math.max(0,player.hp/player.maxHp), 5);
}

// ---------- HUD ----------
function updateHud(){
  document.getElementById('hud-score').textContent = score||0;
  document.getElementById('hud-wave').textContent = waveNumber||1;
  document.getElementById('hud-hp').textContent = player ? Math.max(0,Math.round(player.hp)) : 100;
  document.getElementById('hud-coins').textContent = save.coins + (runCoins||0);
}

function flashScreen(color){
  const el = document.getElementById('flash');
  el.style.background = color;
  el.style.transition='none';
  el.style.opacity='0.5';
  requestAnimationFrame(()=>{
    el.style.transition='opacity .3s';
    el.style.opacity='0';
  });
}

// ---------- level up UI ----------
function triggerLevelUp(){
  state='levelup';
  const choices = pickPowerupChoices(3);
  const wrap = document.getElementById('levelup-cards');
  wrap.innerHTML='';
  choices.forEach(def=>{
    const card = document.createElement('div');
    card.className = `pcard rarity-${def.rarity}`;
    card.innerHTML = `<div class="picon">${def.icon}</div><div class="pname">${def.name}</div><div class="pdesc">${def.desc}</div>`;
    card.onclick = ()=>{
      def.apply(player);
      player.appliedPowerups[def.id] = (player.appliedPowerups[def.id]||0)+1;
      document.getElementById('overlay-levelup').classList.add('hidden');
      state='playing';
    };
    wrap.appendChild(card);
  });
  if(player.rerolls>0){
    const reroll = document.createElement('div');
    reroll.className='pcard rarity-legendary';
    reroll.innerHTML = `<div class="picon">🔄</div><div class="pname">Reroll (${player.rerolls} left)</div><div class="pdesc">See new choices</div>`;
    reroll.onclick = ()=>{ player.rerolls--; triggerLevelUp(); };
    wrap.appendChild(reroll);
  }
  document.getElementById('overlay-levelup').classList.remove('hidden');
}

// ---------- run lifecycle ----------
function endRun(){
  state='gameover';
  save.coins += runCoins;
  save.bestScore = Math.max(save.bestScore, score);
  save.bestWave = Math.max(save.bestWave, waveNumber);
  save.totalRuns++;
  writeSave();

  document.getElementById('go-stats').innerHTML = `
    SCORE: <span style="color:var(--cyan)">${score}</span><br>
    WAVE REACHED: <span style="color:#fff">${waveNumber}</span><br>
    KILLS: <span style="color:var(--pink)">${killCount}</span><br>
    QUARTERS EARNED: <span style="color:var(--gold)">+${runCoins}</span><br>
    <span style="color:var(--dim); font-size:10px;">BEST SCORE: ${save.bestScore} | BEST WAVE: ${save.bestWave}</span>
  `;
  document.getElementById('overlay-gameover').classList.remove('hidden');
  updateHud();
}

function loop(ts){
  if(state!=='playing'){ lastTs=ts; rafId=requestAnimationFrame(loop); render(); return; }
  const dt = Math.min(0.05, (ts-lastTs)/1000);
  lastTs = ts;
  update(dt);
  render();
  rafId = requestAnimationFrame(loop);
}

function startRun(){
  resetRun();
  document.getElementById('overlay-start').classList.add('hidden');
  document.getElementById('overlay-gameover').classList.add('hidden');
  document.getElementById('overlay-pause').classList.add('hidden');
  state='playing';
  lastTs = performance.now();
}

document.getElementById('btn-start').onclick = startRun;
document.getElementById('btn-restart').onclick = startRun;
document.getElementById('btn-resume').onclick = ()=>{ document.getElementById('overlay-pause').classList.add('hidden'); state='playing'; };

window.addEventListener('keydown', e=>{
  if(e.key==='Escape' && (state==='playing'||state==='paused')){
    if(state==='playing'){ state='paused'; document.getElementById('overlay-pause').classList.remove('hidden'); }
    else { state='playing'; document.getElementById('overlay-pause').classList.add('hidden'); }
  }
});

rafId = requestAnimationFrame(loop);

window.NQ.refreshCoinHud = ()=> updateHud();
})();
