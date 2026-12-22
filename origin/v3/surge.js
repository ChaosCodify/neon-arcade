// ============================================================
// NEON ARCADE V3 — SURGE (twin-stick survivor)
// ============================================================
'use strict';
(function(){
const NQ=window.NQ;
let canvas,ctx,W,H;
let raf=null, state='idle', runTime=0, lastTs=0;
let player,enemies,bullets,gems,coins,particles,trailParts,orbAngle;
let wave,waveTimer,spawnTimer,score,runCoins,kills;

const keys={};
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});

// gamepad
function gp(){ const g=navigator.getGamepads?.(); return g&&g[0]||null; }
function gpAxis(g,i){ return Math.abs(g.axes[i])>0.14?g.axes[i]:0; }
function gpBtn(g,i){ return g.buttons[i]?.pressed||false; }
let gpPrev={};

function inputVec(){
  let x=0,y=0;
  if(keys['w']||keys['arrowup'])   y-=1;
  if(keys['s']||keys['arrowdown']) y+=1;
  if(keys['a']||keys['arrowleft']) x-=1;
  if(keys['d']||keys['arrowright'])x+=1;
  const g=gp(); if(g){ x+=gpAxis(g,0); y+=gpAxis(g,1); }
  const l=Math.hypot(x,y); return l>0?{x:x/l,y:y/l}:{x:0,y:0};
}
function aimVec(){
  const g=gp(); if(!g) return null;
  const rx=gpAxis(g,2),ry=gpAxis(g,3);
  return Math.hypot(rx,ry)>0.25?{x:rx,y:ry}:null;
}

function freshPlayer(){
  const s=NQ.permStats();
  return {
    x:W/2,y:H/2,r:12,
    maxHp:100+s.maxHpBonus, hp:100+s.maxHpBonus,
    speed:185*s.speedMult, speedMult:1,
    dmgMult:s.dmgMult, baseDmg:8+s.baseDmgBonus,
    fireRateMult:s.fireRateMult, coinMult:s.coinMult,
    baseFC:0.44*(1-Math.min(0.45,s.cdReduction)), fireTimer:0,
    bulletSpeedMult:1, pierce:0, projectiles:1,
    orbiters:0, orbiterPower:0,
    magnetRange:65*(1+s.magnetBonus),
    regen:0,regenTimer:0, critChance:s.critBonus,
    explosive:false, thorns:0, lifestealChance:0, lifestealKC:0,
    chain:0, gravityPull:0, doubleTapChance:0,
    shieldCooldown:0, shieldTimer:0, shieldActive:false,
    extraLives:s.extraLives, rerolls:s.startRerolls,
    homingStr:s.homingStr, berserkerStacks:s.berserkerStacks, deathsDoor:s.deathsDoor,
    level:1, xp:0, xpNext:8, appliedPowerups:{},
    vx:0,vy:0,
  };
}

function resetRun(){
  player=freshPlayer();
  enemies=[];bullets=[];gems=[];coins=[];particles=[];trailParts=[];orbAngle=0;
  wave=1;waveTimer=0;spawnTimer=0;score=0;runCoins=0;kills=0;runTime=0;
  updateHud();
}

// enemy spawn
function spawnStats(type,w){
  const s=1+(w-1)*0.13;
  if(type==='fast') return {hp:8*s,spd:130+w*2,dmg:8,r:9,xp:3,coin:1};
  if(type==='tank') return {hp:52*s,spd:44+w*0.5,dmg:18,r:17,xp:10,coin:4};
  return {hp:14*s,spd:74+w*1.5,dmg:10,r:10,xp:4,coin:2};
}
function spawnEnemy(){
  let type='grunt';
  const r=Math.random();
  if(wave>=3&&r<0.28) type='fast';
  if(wave>=5&&r<0.13) type='tank';
  const e=Math.floor(Math.random()*4);
  let x,y;
  if(e===0){x=Math.random()*W;y=-22;} else if(e===1){x=W+22;y=Math.random()*H;}
  else if(e===2){x=Math.random()*W;y=H+22;} else{x=-22;y=Math.random()*H;}
  const st=spawnStats(type,wave);
  enemies.push({type,x,y,hp:st.hp,maxHp:st.hp,spd:st.spd,dmg:st.dmg,r:st.r,xp:st.xp,coin:st.coin,flash:0,dead:false});
}
function spawnRate(){ return Math.max(0.14,1.1-wave*0.06); }

function nearEnemy(){
  let b=null,bd=Infinity;
  for(const e of enemies){ const d=(e.x-player.x)**2+(e.y-player.y)**2; if(d<bd){bd=d;b=e;} }
  return b;
}

function effectDmg(){
  let d=player.baseDmg*player.dmgMult;
  if(player.berserkerStacks>0) d*=1+((1-player.hp/player.maxHp)*0.1*player.berserkerStacks);
  if(player.deathsDoor>0&&player.hp/player.maxHp<0.2) d*=1.4;
  return d;
}

function fire(aimDir){
  const tgt=aimDir?null:nearEnemy();
  let dx,dy;
  if(aimDir){dx=aimDir.x;dy=aimDir.y;}
  else if(tgt){const d=Math.hypot(tgt.x-player.x,tgt.y-player.y)||1;dx=(tgt.x-player.x)/d;dy=(tgt.y-player.y)/d;}
  else return;
  const ang=Math.atan2(dy,dx);
  const sp=player.projectiles>1?0.18:0;
  const sa=ang-sp*(player.projectiles-1)/2;
  const dmg=effectDmg();
  for(let i=0;i<player.projectiles;i++){
    const a=sa+sp*i;
    const b={x:player.x,y:player.y,vx:Math.cos(a)*420*player.bulletSpeedMult,vy:Math.sin(a)*420*player.bulletSpeedMult,r:4,pierce:player.pierce,hitSet:new Set(),dmg};
    bullets.push(b);
    if(Math.random()<player.doubleTapChance) bullets.push({...b,hitSet:new Set()});
  }
}

function particle(x,y,col,sz=4){
  particles.push({x,y,vx:(Math.random()-0.5)*130,vy:(Math.random()-0.5)*130,life:0.4,ml:0.4,col,sz});
}

function hitEnemy(e,dmg){
  if(e.dead) return;
  e.hp-=dmg; e.flash=0.08;
  if(e.hp<=0) killEnemy(e);
}

function killEnemy(e){
  e.dead=true; kills++; score+=e.xp*8;
  const th=NQ.ENEMY_DEFS[NQ.save.equipped.enemyTheme]||NQ.ENEMY_DEFS.default;
  const col=th.cm[e.type]?.A||'#ff2e63';
  for(let i=0;i<6;i++) particle(e.x,e.y,col);
  gems.push({x:e.x,y:e.y,val:e.xp});
  if(Math.random()<0.5) coins.push({x:e.x+(Math.random()-0.5)*10,y:e.y+(Math.random()-0.5)*10,val:e.coin});
  if(player.lifestealStacks){
    player.lifestealKC++;
    if(player.lifestealKC>=Math.max(4,20/player.lifestealStacks)){ player.lifestealKC=0; player.hp=Math.min(player.maxHp,player.hp+1); }
  }
  if(player.lifestealChance>0&&Math.random()<player.lifestealChance) player.hp=Math.min(player.maxHp,player.hp+2);
}

function update(dt){
  runTime+=dt; waveTimer+=dt;
  if(waveTimer>18){ waveTimer=0; wave++; }

  if(player.shieldCooldown>0&&!player.shieldActive){
    player.shieldTimer+=dt;
    if(player.shieldTimer>=player.shieldCooldown){ player.shieldActive=true; player.shieldTimer=0; }
  }

  const iv=inputVec();
  const px=player.x,py=player.y;
  player.x=Math.max(player.r,Math.min(W-player.r,player.x+iv.x*player.speed*dt));
  player.y=Math.max(player.r,Math.min(H-player.r,player.y+iv.y*player.speed*dt));
  player.vx=(player.x-px)/Math.max(dt,0.001);
  player.vy=(player.y-py)/Math.max(dt,0.001);

  // trail
  const td=NQ.TRAIL_DEFS[NQ.save.equipped.trail];
  if(td?.color&&(iv.x||iv.y)){
    const col=NQ.trailColor(td.color,runTime);
    trailParts.push({x:player.x,y:player.y,vx:(Math.random()-0.5)*20,vy:(Math.random()-0.5)*20,life:0.28,ml:0.28,col});
  }
  trailParts=trailParts.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;return p.life>0;});

  if(player.regen>0){ player.regenTimer+=dt; if(player.regenTimer>=1){player.regenTimer=0;player.hp=Math.min(player.maxHp,player.hp+player.regen);} }

  if(player.gravityPull>0) for(const e of enemies){
    const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;
    if(d<200){e.x+=dx/d*player.gravityPull*dt;e.y+=dy/d*player.gravityPull*dt;}
  }

  player.fireTimer-=dt;
  if(player.fireTimer<=0){ fire(aimVec()||null); player.fireTimer=player.baseFC/player.fireRateMult; }

  if(player.orbiters>0) orbAngle+=dt*2.2;

  spawnTimer-=dt;
  if(spawnTimer<=0){ spawnEnemy(); spawnTimer=spawnRate(); }

  // bullets
  for(const b of bullets){
    if(player.homingStr>0){
      const tg=nearEnemy();
      if(tg){ const d=Math.hypot(tg.x-b.x,tg.y-b.y)||1;b.vx+=(tg.x-b.x)/d*420*player.homingStr*dt;b.vy+=(tg.y-b.y)/d*420*player.homingStr*dt; }
    }
    b.x+=b.vx*dt;b.y+=b.vy*dt;
  }
  bullets=bullets.filter(b=>b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20&&b.hitSet.size<=b.pierce);

  for(const b of bullets){
    if(b.hitSet.size>b.pierce) continue;
    for(const e of enemies){
      if(e.dead||b.hitSet.has(e)) continue;
      if(Math.hypot(b.x-e.x,b.y-e.y)<b.r+e.r){
        b.hitSet.add(e);
        hitEnemy(e,Math.random()<player.critChance?b.dmg*2:b.dmg);
        if(player.explosive) for(const e2 of enemies) if(e2!==e&&!e2.dead&&Math.hypot(e2.x-e.x,e2.y-e.y)<44) hitEnemy(e2,b.dmg*0.5);
        if(player.chain>0){
          let ct=null,cd=Infinity;
          for(const e2 of enemies) if(e2!==e&&!e2.dead){const d=Math.hypot(e2.x-e.x,e2.y-e.y);if(d<120&&d<cd){cd=d;ct=e2;}}
          if(ct) hitEnemy(ct,b.dmg*0.6);
        }
        if(b.hitSet.size>b.pierce) break;
      }
    }
  }

  if(player.orbiters>0) for(let i=0;i<player.orbiters;i++){
    const a=orbAngle+i*(Math.PI*2/player.orbiters);
    const dist=46+player.orbiterPower*10, orad=7+player.orbiterPower*4;
    const ox=player.x+Math.cos(a)*dist,oy=player.y+Math.sin(a)*dist;
    for(const e of enemies) if(!e.dead&&Math.hypot(ox-e.x,oy-e.y)<orad+e.r) hitEnemy(e,(4+player.orbiterPower*3)*player.dmgMult*dt*4);
  }

  enemies=enemies.filter(e=>!e.dead);
  for(const e of enemies){
    const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;
    e.x+=dx/d*e.spd*dt; e.y+=dy/d*e.spd*dt;
    if(e.flash>0) e.flash-=dt;
    if(d<player.r+e.r){
      if(player.shieldActive){ player.shieldActive=false; player.shieldTimer=0; }
      else{ player.hp-=e.dmg*dt*2.2; if(player.thorns>0) hitEnemy(e,e.dmg*player.thorns*dt*2.2); }
    }
  }

  for(const g of gems){
    const d=Math.hypot(player.x-g.x,player.y-g.y);
    if(d<player.magnetRange){const dx2=player.x-g.x,dy2=player.y-g.y;g.x+=dx2/d*280*dt;g.y+=dy2/d*280*dt;}
    if(d<player.r+5){g.picked=true;player.xp+=g.val;}
  }
  gems=gems.filter(g=>!g.picked);

  for(const c of coins){
    const d=Math.hypot(player.x-c.x,player.y-c.y);
    if(d<player.magnetRange){const dx2=player.x-c.x,dy2=player.y-c.y;c.x+=dx2/d*280*dt;c.y+=dy2/d*280*dt;}
    if(d<player.r+6){c.picked=true;runCoins+=Math.round(c.val*player.coinMult);}
  }
  coins=coins.filter(c=>!c.picked);

  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
  particles=particles.filter(p=>p.life>0);

  if(player.xp>=player.xpNext){ player.xp-=player.xpNext; player.level++; player.xpNext=Math.round(player.xpNext*1.32+2); doLevelUp(); }

  if(player.hp<=0){
    if(player.extraLives>0){ player.extraLives--; player.hp=player.maxHp*0.5; flash('#08d9d6'); }
    else endRun();
  }

  // gamepad menu
  const g=gp();
  if(g){ if(gpBtn(g,9)&&!gpPrev[9]){ togglePause(); } gpPrev={}; g.buttons.forEach((_,i)=>{gpPrev[i]=gpBtn(g,i);}); }

  updateHud();
}

function render(){
  ctx.clearRect(0,0,W,H);
  // simple dark grid
  ctx.strokeStyle='rgba(255,255,255,0.04)'; ctx.lineWidth=1;
  for(let x=0;x<=W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
  for(let y=0;y<=H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

  const t=runTime;
  for(const p of trailParts){ ctx.globalAlpha=p.life/p.ml*0.65; ctx.fillStyle=p.col; ctx.beginPath(); ctx.arc(p.x,p.y,3,0,Math.PI*2); ctx.fill(); }
  ctx.globalAlpha=1;
  for(const g of gems) NQ.drawGem(ctx,g);
  for(const c of coins) NQ.drawCoin(ctx,c);
  for(const e of enemies){
    if(e.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';NQ.drawEnemy(ctx,e,t);ctx.restore();}
    else NQ.drawEnemy(ctx,e,t);
  }
  for(const b of bullets) NQ.drawBullet(ctx,b,t);
  if(player?.orbiters>0) for(let i=0;i<player.orbiters;i++){
    const a=orbAngle+i*(Math.PI*2/player.orbiters);
    const dist=46+player.orbiterPower*10;
    NQ.drawOrbiter(ctx,{x:player.x+Math.cos(a)*dist,y:player.y+Math.sin(a)*dist,r:7+player.orbiterPower*4},t);
  }
  if(player) NQ.drawPlayer(ctx,player.x,player.y,t);
  for(const p of particles){ ctx.globalAlpha=p.life/p.ml; ctx.fillStyle=p.col; ctx.fillRect(p.x-p.sz/2,p.y-p.sz/2,p.sz,p.sz); }
  ctx.globalAlpha=1;
  // hp bar
  if(player){
    const bw=38;
    ctx.fillStyle='#000'; ctx.fillRect(player.x-bw/2,player.y-30,bw,5);
    ctx.fillStyle=player.hp/player.maxHp>0.3?'#08d9d6':'#ff2e63';
    ctx.fillRect(player.x-bw/2,player.y-30,bw*Math.max(0,player.hp/player.maxHp),5);
    if(player.shieldActive){
      ctx.save(); ctx.strokeStyle='#08d9d6'; ctx.lineWidth=2.5; ctx.shadowColor='#08d9d6'; ctx.shadowBlur=12; ctx.globalAlpha=0.7+0.2*Math.sin(t*8);
      ctx.beginPath(); ctx.arc(player.x,player.y,24,0,Math.PI*2); ctx.stroke(); ctx.restore();
    }
    // xp bar
    ctx.fillStyle='#1a1530'; ctx.fillRect(0,H-4,W,4);
    ctx.fillStyle='#b06bff'; ctx.fillRect(0,H-4,W*(player.xp/player.xpNext),4);
  }
}

function updateHud(){
  const s=NQ.save;
  document.getElementById('hud-score').textContent=score||0;
  document.getElementById('hud-wave').textContent=wave||1;
  document.getElementById('hud-hp').textContent=player?Math.max(0,Math.round(player.hp)):0;
  document.getElementById('hud-coins').textContent=s.coins+(runCoins||0);
}

function flash(col){
  const el=document.getElementById('flash'); if(!el) return;
  el.style.background=col; el.style.transition='none'; el.style.opacity='0.5';
  requestAnimationFrame(()=>{el.style.transition='opacity .3s';el.style.opacity='0';});
}

function doLevelUp(){
  state='levelup';
  const choices=NQ.pickPowerups(3);
  const wrap=document.getElementById('levelup-cards'); wrap.innerHTML='';
  choices.forEach(def=>{
    const card=document.createElement('div');
    card.className=`pcard rarity-${def.rarity}`;
    card.innerHTML=`<div class="picon">${def.icon}</div><div class="pname">${def.name}</div><div class="pdesc">${def.desc}</div>`;
    card.onclick=()=>{ def.apply(player); document.getElementById('overlay-levelup').classList.add('hidden'); state='playing'; };
    wrap.appendChild(card);
  });
  if(player.rerolls>0){
    const r=document.createElement('div');
    r.className='pcard rarity-legendary';
    r.innerHTML=`<div class="picon">↺</div><div class="pname">Reroll (${player.rerolls})</div><div class="pdesc">New choices</div>`;
    r.onclick=()=>{ player.rerolls--; doLevelUp(); };
    wrap.appendChild(r);
  }
  document.getElementById('overlay-levelup').classList.remove('hidden');
}

function endRun(){
  state='gameover';
  const s=NQ.save;
  s.coins+=runCoins;
  s.stats.bestSurgeScore=Math.max(s.stats.bestSurgeScore,score);
  s.stats.bestSurgeWave=Math.max(s.stats.bestSurgeWave,wave);
  s.stats.totalRuns++;
  NQ.writeSave();
  document.getElementById('go-stats').innerHTML=`
    SCORE: <span style="color:var(--cyan)">${score}</span><br>
    WAVE: <span style="color:#fff">${wave}</span> · KILLS: <span style="color:var(--pink)">${kills}</span><br>
    QUARTERS: <span style="color:var(--gold)">+${runCoins}</span><br>
    <small style="color:var(--dim)">BEST: ${s.stats.bestSurgeScore} pts · WAVE ${s.stats.bestSurgeWave}</small>
  `;
  document.getElementById('overlay-gameover').classList.remove('hidden');
  updateHud();
}

function togglePause(){
  if(state==='playing'){ state='paused'; document.getElementById('overlay-pause').classList.remove('hidden'); }
  else if(state==='paused'){ state='playing'; document.getElementById('overlay-pause').classList.add('hidden'); }
}

function loop(ts){
  const dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
  if(state==='playing') update(dt);
  render();
  raf=requestAnimationFrame(loop);
}

function init(c){
  canvas=c; ctx=c.getContext('2d'); ctx.imageSmoothingEnabled=false;
  W=c.width; H=c.height;
}

function startRun(){
  if(!canvas) return;
  resetRun();
  ['overlay-start','overlay-gameover','overlay-pause','overlay-levelup'].forEach(id=>{const el=document.getElementById(id);if(el)el.classList.add('hidden');});
  state='playing'; lastTs=performance.now();
  if(!raf) raf=requestAnimationFrame(loop);
}
function stopRun(){
  if(raf){cancelAnimationFrame(raf);raf=null;} state='idle';
  ['overlay-start','overlay-gameover','overlay-pause','overlay-levelup'].forEach(id=>{const el=document.getElementById(id);if(el)el.classList.add('hidden');});
}

window.addEventListener('keydown',e=>{
  if(e.key==='Escape') togglePause();
});

document.getElementById('btn-start')?.addEventListener('click',startRun);
document.getElementById('btn-restart')?.addEventListener('click',startRun);
document.getElementById('btn-resume')?.addEventListener('click',()=>{ state='playing'; document.getElementById('overlay-pause')?.classList.add('hidden'); });

window.NQ.Surge={init,startRun,stopRun};
})();
