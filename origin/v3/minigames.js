// ============================================================
// NEON ARCADE V3 — 3 mini-games: Grid Breaker, Ball Drop, Reflex Run
// ============================================================
'use strict';

// ── GRID BREAKER ─────────────────────────────────────────
// Place weapons on a 6×5 grid; adjacency combos boost power.
// Survive waves; clearing a wave earns quarters + score.
(function(){
const NQ=window.NQ;
const CELL=64, COLS=7, ROWS=5;
const GW=COLS*CELL, GH=ROWS*CELL;

const WEAPONS=[
  {id:'laser',   name:'LASER',  icon:'L', color:'#08d9d6', dmg:12, range:3, aoe:0,  desc:'Long range single target'},
  {id:'cannon',  name:'CANNON', icon:'C', color:'#ff7b2e', dmg:20, range:1, aoe:1,  desc:'Short range AoE blast'},
  {id:'zapper',  name:'ZAPPER', icon:'Z', color:'#ffd700', dmg:8,  range:2, aoe:0,  desc:'Fast fire, chain +1 adj'},
  {id:'mortar',  name:'MORTAR', icon:'M', color:'#b06bff', dmg:30, range:4, aoe:2,  desc:'Long range AoE mortar'},
  {id:'shield',  name:'SHIELD', icon:'S', color:'#88cc44', dmg:0,  range:0, aoe:0,  desc:'Buffs adjacent weapons +50%'},
  {id:'amplify', name:'AMP',    icon:'A', color:'#ff2e63', dmg:0,  range:0, aoe:0,  desc:'Adjacent weapons: +1 range'},
];

let grid=[], hand=[], selected=null, hp=20, maxHp=20, wave=1, score=0;
let enemies=[], raf=null, state='idle', lastTs=0, t=0, fireTimers={};
let el=null;

function defaultGrid(){ return Array.from({length:ROWS},()=>Array(COLS).fill(null)); }
function dealHand(){
  hand=[];
  for(let i=0;i<4;i++) hand.push({...WEAPONS[Math.floor(Math.random()*WEAPONS.length)],uid:Math.random()});
}
function waveEnemies(w){
  const count=4+w*2;
  return Array.from({length:count},(_,i)=>({
    id:i, hp:(8+w*4), maxHp:(8+w*4),
    progress:0, speed:0.012+w*0.002,
    type:Math.random()<0.2?'tank':'grunt',
    col:Math.floor(Math.random()*COLS)
  }));
}

function getAdjacent(r,c){
  return [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([ar,ac])=>ar>=0&&ar<ROWS&&ac>=0&&ac<COLS).map(([ar,ac])=>grid[ar][ac]).filter(Boolean);
}

function weaponDmg(w,r,c){
  let dmg=w.dmg;
  const adj=getAdjacent(r,c);
  const shields=adj.filter(a=>a.id==='shield').length;
  const amps=adj.filter(a=>a.id==='amplify').length;
  dmg*=(1+shields*0.5);
  return {dmg,range:w.range+amps};
}

function fireWeapons(dt){
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const w=grid[r][c]; if(!w) continue;
    const key=`${r}_${c}`;
    if(!fireTimers[key]) fireTimers[key]=Math.random();
    fireTimers[key]-=dt;
    if(fireTimers[key]>0) continue;
    const {dmg,range}=weaponDmg(w,r,c);
    const spd=w.id==='zapper'?0.4:0.8;
    fireTimers[key]=spd;
    if(w.dmg===0) continue;
    // find enemies in this column within range
    const targets=enemies.filter(e=>e.col===c&&!e.dead&&e.progress>0.05&&e.progress<(0.05+range*0.18)).slice(0,w.aoe+1);
    for(const tgt of targets){ tgt.hp-=dmg; if(tgt.hp<=0){tgt.dead=true;score+=10+(wave*2);} }
    // zapper chains
    if(w.id==='zapper'&&targets.length>0){
      const near=enemies.filter(e=>!e.dead&&Math.abs(e.col-c)===1&&e.progress>0.1).slice(0,1);
      for(const n of near){ n.hp-=dmg*0.5; if(n.hp<=0){n.dead=true;score+=10;} }
    }
  }
}

function update(dt){
  t+=dt;
  for(const e of enemies){ if(!e.dead) e.progress+=e.speed*dt; }
  enemies=enemies.filter(e=>{ if(e.progress>=1&&!e.dead){ hp-=(e.type==='tank'?3:1); e.dead=true; } return !e.dead||e.progress<1.1; });
  fireWeapons(dt);
  if(enemies.every(e=>e.dead)){
    const earned=wave*3+10;
    NQ.save.coins+=earned; NQ.writeSave();
    score+=100+wave*20;
    wave++;
    enemies=waveEnemies(wave);
    dealHand(); // new hand each wave
  }
  if(hp<=0) endGame();
}

function endGame(){
  state='idle';
  if(raf){cancelAnimationFrame(raf);raf=null;}
  NQ.save.stats.gridBreakerBest=Math.max(NQ.save.stats.gridBreakerBest,score);
  NQ.writeSave();
  renderGridBreaker(el);
}

function loop(ts){
  const dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
  if(state==='playing') update(dt);
  drawCanvas();
  raf=requestAnimationFrame(loop);
}

function drawCanvas(){
  const c=document.getElementById('gb-canvas'); if(!c) return;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#0d0a14'; ctx.fillRect(0,0,c.width,c.height);

  // grid cells
  for(let r=0;r<ROWS;r++) for(let c2=0;c2<COLS;c2++){
    const x=c2*CELL,y=r*CELL;
    ctx.strokeStyle='#2a2040'; ctx.lineWidth=1; ctx.strokeRect(x+1,y+1,CELL-2,CELL-2);
    const w=grid[r][c2];
    if(w){
      ctx.fillStyle=w.color+'33'; ctx.fillRect(x+2,y+2,CELL-4,CELL-4);
      ctx.fillStyle=w.color; ctx.shadowColor=w.color; ctx.shadowBlur=6;
      ctx.font='bold 13px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(w.icon,x+CELL/2,y+CELL/2);
      ctx.shadowBlur=0;
    }
  }

  // enemies
  for(const e of enemies){
    if(e.dead) continue;
    const ex=e.col*CELL+CELL/2, ey=e.progress*GH;
    const ecol=e.type==='tank'?'#9b2cff':'#ff2e63';
    ctx.fillStyle=ecol; ctx.shadowColor=ecol; ctx.shadowBlur=8;
    ctx.beginPath(); ctx.arc(ex,ey,e.type==='tank'?10:7,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
    // hp bar
    ctx.fillStyle='#000'; ctx.fillRect(ex-10,ey-16,20,4);
    ctx.fillStyle=ecol; ctx.fillRect(ex-10,ey-16,20*(e.hp/e.maxHp),4);
  }
}

function renderGridBreaker(container){
  el=container;
  if(raf){cancelAnimationFrame(raf);raf=null;}
  if(state==='playing') state='idle';
  const best=NQ.save.stats.gridBreakerBest;
  container.innerHTML=`
    <div style="display:flex;gap:14px;height:100%;flex-direction:column;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="tp-title pixel" style="font-size:12px;">⬡ GRID BREAKER</span>
        <span style="font-size:10px;color:var(--dim);">Best: ${best} · HP: <span id="gb-hp" style="color:var(--pink)">20</span>/20 · Wave: <span id="gb-wave" style="color:var(--cyan)">1</span> · Score: <span id="gb-score" style="color:var(--gold)">0</span></span>
      </div>
      <div style="font-size:10px;color:var(--dim);margin-bottom:4px;">Place weapons on the grid. Enemies march down each column — weapons in their column attack them. Shields buff adjacent weapons. Clear waves to earn quarters.</div>
      <div style="display:flex;gap:10px;flex:1;min-height:0;">
        <canvas id="gb-canvas" width="${GW}" height="${GH}" style="border:2px solid #3a3260;border-radius:6px;flex-shrink:0;cursor:pointer;"></canvas>
        <div style="display:flex;flex-direction:column;gap:8px;flex:1;">
          <div id="gb-hand" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"></div>
          <button class="btn" id="gb-start" style="margin-top:auto;">${state==='playing'?'RESTART':'START GAME'}</button>
          ${state==='playing'&&score>0?`<div style="font-size:10px;color:var(--dim);">Current score: ${score}</div>`:''}
        </div>
      </div>
    </div>
  `;
  renderHand();
  const cv=document.getElementById('gb-canvas');
  cv.onclick=e=>{
    if(state!=='playing'||!selected) return;
    const rect=cv.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(GW/rect.width);
    const my=(e.clientY-rect.top)*(GH/rect.height);
    const c2=Math.floor(mx/CELL), r=Math.floor(my/CELL);
    if(c2>=0&&c2<COLS&&r>=0&&r<ROWS&&!grid[r][c2]){
      grid[r][c2]={...selected};
      hand=hand.filter(h=>h.uid!==selected.uid);
      selected=null;
      renderHand();
    }
  };
  document.getElementById('gb-start').onclick=()=>{
    grid=defaultGrid(); enemies=waveEnemies(1); wave=1; hp=20; maxHp=20; score=0; fireTimers={};
    dealHand(); selected=null; state='playing'; lastTs=performance.now();
    renderHand();
    if(!raf) raf=requestAnimationFrame(loop);
    document.getElementById('gb-start').textContent='RESTART';
    const hpEl=document.getElementById('gb-hp'); if(hpEl) hpEl.textContent='20';
    setInterval(()=>{
      const hpEl=document.getElementById('gb-hp'),wEl=document.getElementById('gb-wave'),sEl=document.getElementById('gb-score');
      if(hpEl) hpEl.textContent=hp;
      if(wEl) wEl.textContent=wave;
      if(sEl) sEl.textContent=score;
    },300);
  };
}

function renderHand(){
  const wrap=document.getElementById('gb-hand'); if(!wrap) return;
  wrap.innerHTML='';
  hand.forEach(w=>{
    const card=document.createElement('div');
    card.style.cssText=`background:${w.color}22;border:2px solid ${selected?.uid===w.uid?w.color:'#3a3260'};border-radius:6px;padding:6px 4px;cursor:pointer;text-align:center;font-size:9px;`;
    card.innerHTML=`<div style="font-size:18px;color:${w.color};text-shadow:0 0 8px ${w.color}">${w.icon}</div><div style="color:#eaeaea;font-weight:bold;">${w.name}</div><div style="color:#8c86a8;font-size:8px;">${w.desc}</div>`;
    card.onclick=()=>{ selected=(selected?.uid===w.uid)?null:w; renderHand(); };
    wrap.appendChild(card);
  });
  if(!hand.length&&state==='playing'){ const info=document.createElement('div'); info.style.cssText='color:var(--dim);font-size:9px;text-align:center;padding:10px;'; info.textContent='Waiting for next wave...'; wrap.appendChild(info); }
}

window.NQ.GridBreaker={render:renderGridBreaker};
})();

// ── BALL DROP ─────────────────────────────────────────────
// Aim and launch a ball; it bounces off pegs and lands in score slots.
(function(){
const NQ=window.NQ;
let el=null, balls=[], pegs=[], slots=[], raf2=null, state='idle', score=0, launches=10, lastTs=0;

const W=420, H=480, RADIUS=7, PEG_R=6;

function buildPegs(){
  pegs=[];
  for(let row=0;row<6;row++) for(let col=0;col<=row+2;col++){
    const x=W/2+(col-(row+2)/2)*52;
    const y=90+row*58;
    pegs.push({x,y,lit:false,litTimer:0});
  }
}
function buildSlots(){
  slots=[];
  const count=8, sw=W/count;
  const vals=[10,50,20,100,200,100,20,50];
  for(let i=0;i<count;i++) slots.push({x:i*sw+sw/2,y:H-18,w:sw-4,val:vals[i]});
}
function launch(){
  if(launches<=0) return;
  launches--;
  balls.push({x:W/2+(Math.random()-0.5)*10,y:30,vx:(Math.random()-0.5)*80,vy:120,r:RADIUS,trail:[]});
}

function update2(dt){
  for(const b of balls){
    b.trail.push({x:b.x,y:b.y});
    if(b.trail.length>12) b.trail.shift();
    b.vy+=320*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx);}
    if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx);}
    for(const p of pegs){
      const d=Math.hypot(b.x-p.x,b.y-p.y);
      if(d<b.r+PEG_R){
        const nx=(b.x-p.x)/d,ny=(b.y-p.y)/d;
        const dot=b.vx*nx+b.vy*ny;
        b.vx-=2*dot*nx; b.vy-=2*dot*ny;
        b.x=p.x+nx*(b.r+PEG_R+1); b.y=p.y+ny*(b.r+PEG_R+1);
        b.vx+=(Math.random()-0.5)*30;
        p.lit=true; p.litTimer=0.25;
      }
    }
    for(const p of pegs) if(p.lit){ p.litTimer-=dt; if(p.litTimer<=0) p.lit=false; }
    // landing
    if(b.y>H-30){
      for(const s of slots){
        if(Math.abs(b.x-s.x)<s.w/2){
          score+=s.val;
          NQ.save.coins+=Math.ceil(s.val/20);
          b.done=true; break;
        }
      }
      if(!b.done) b.done=true;
    }
  }
  balls=balls.filter(b=>!b.done);
  if(launches<=0&&balls.length===0){
    state='done';
    NQ.save.stats.ballDropBest=Math.max(NQ.save.stats.ballDropBest,score);
    NQ.writeSave();
  }
}

function draw2(){
  const c=document.getElementById('bd-canvas'); if(!c) return;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#0d0a14'; ctx.fillRect(0,0,W,H);
  // slots
  for(const s of slots){
    const hue=s.val>=100?50:s.val>=50?200:270;
    ctx.fillStyle=`hsla(${hue},80%,40%,0.3)`; ctx.fillRect(s.x-s.w/2+2,H-36,s.w-4,36);
    ctx.fillStyle=`hsl(${hue},80%,65%)`; ctx.font='bold 9px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(s.val,s.x,H-18);
  }
  // pegs
  for(const p of pegs){
    ctx.fillStyle=p.lit?'#ffd700':'#3a3260'; ctx.shadowColor=p.lit?'#ffd700':'transparent'; ctx.shadowBlur=p.lit?10:0;
    ctx.beginPath(); ctx.arc(p.x,p.y,PEG_R,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
  }
  // balls + trail
  for(const b of balls){
    for(let i=0;i<b.trail.length;i++){
      ctx.globalAlpha=(i/b.trail.length)*0.4;
      ctx.fillStyle='#08d9d6'; ctx.beginPath(); ctx.arc(b.trail[i].x,b.trail[i].y,b.r*0.6,0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.fillStyle='#08d9d6'; ctx.shadowColor='#08d9d6'; ctx.shadowBlur=10;
    ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
  }
  // launcher guide
  if(state==='playing'&&launches>0){
    ctx.strokeStyle='rgba(255,255,255,0.15)'; ctx.lineWidth=1; ctx.setLineDash([4,6]);
    ctx.beginPath(); ctx.moveTo(W/2,30); ctx.lineTo(W/2,80); ctx.stroke(); ctx.setLineDash([]);
  }
}

function loop2(ts){
  const dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
  if(state==='playing') update2(dt);
  draw2();
  raf2=requestAnimationFrame(loop2);
}

function renderBallDrop(container){
  el=container;
  if(raf2){cancelAnimationFrame(raf2);raf2=null;}
  const best=NQ.save.stats.ballDropBest;
  container.innerHTML=`
    <div style="display:flex;gap:14px;flex-direction:column;height:100%;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="tp-title pixel" style="font-size:12px;">◎ BALL DROP</span>
        <span style="font-size:10px;color:var(--dim);">Best: ${best} · Score: <span id="bd-score" style="color:var(--gold)">0</span> · Balls: <span id="bd-balls" style="color:var(--cyan)">10</span></span>
      </div>
      <div style="font-size:10px;color:var(--dim);">Drop balls through the peg field. High-value slots earn more quarters. 10 balls per game.</div>
      <div style="display:flex;gap:10px;flex:1;align-items:flex-start;">
        <canvas id="bd-canvas" width="${W}" height="${H}" style="border:2px solid #3a3260;border-radius:6px;cursor:crosshair;flex-shrink:0;"></canvas>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button class="btn cyan" id="bd-drop">DROP BALL</button>
          <button class="btn" id="bd-start">NEW GAME</button>
          <div id="bd-result" style="font-size:11px;color:var(--gold);"></div>
        </div>
      </div>
    </div>
  `;
  buildPegs(); buildSlots(); score=0; launches=10; balls=[]; state='idle';
  const cv=document.getElementById('bd-canvas');
  cv.onclick=e=>{
    if(state!=='playing') return;
    const rect=cv.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    if(launches>0){ balls.push({x:mx+(Math.random()-0.5)*8,y:30,vx:(Math.random()-0.5)*100,vy:100,r:RADIUS,trail:[]}); launches--; updateBDHud(); }
  };
  document.getElementById('bd-drop').onclick=()=>{
    if(state!=='playing'||launches<=0) return;
    balls.push({x:W/2+(Math.random()-0.5)*60,y:30,vx:(Math.random()-0.5)*120,vy:110,r:RADIUS,trail:[]});
    launches--; updateBDHud();
  };
  document.getElementById('bd-start').onclick=()=>{
    buildPegs(); buildSlots(); score=0; launches=10; balls=[]; state='playing'; lastTs=performance.now();
    document.getElementById('bd-result').textContent='';
    updateBDHud();
    if(!raf2) raf2=requestAnimationFrame(loop2);
  };
  if(!raf2) raf2=requestAnimationFrame(loop2);
  setInterval(()=>{
    updateBDHud();
    if(state==='done'){
      const r=document.getElementById('bd-result');
      if(r&&!r.textContent) r.textContent=`Final: ${score} pts! +${Math.ceil(score/20)}Q earned`;
    }
  },300);
}
function updateBDHud(){
  const s=document.getElementById('bd-score'),b=document.getElementById('bd-balls');
  if(s) s.textContent=score; if(b) b.textContent=launches;
}

window.NQ.BallDrop={render:renderBallDrop};
})();

// ── REFLEX RUN ────────────────────────────────────────────
// Hold SPACE/button to thrust up, dodge obstacles, survive as long as possible.
(function(){
const NQ=window.NQ;
let el=null, raf3=null, state='idle', lastTs=0;
let py,vy,alive,t,dist,speed,obstacles,score;
const W=560,H=340,GRAVITY=900,THRUST=-480,GAP=130,OB_W=28;

function resetGame(){ py=H/2;vy=0;alive=true;t=0;dist=0;speed=200;obstacles=[];score=0; }
function spawnOb(){
  const gapY=60+Math.random()*(H-GAP-80);
  obstacles.push({x:W+10,topH:gapY,botY:gapY+GAP,passed:false});
}

function update3(dt){
  t+=dt; dist+=speed*dt; speed=Math.min(speed+8*dt,420);
  const thrust=keys3[' ']||keys3['arrowup']||gpThrust();
  if(thrust) vy+=THRUST*dt; else vy+=GRAVITY*dt;
  py+=vy*dt;
  if(py<8){py=8;vy=0;} if(py>H-8){alive=false;}
  for(const o of obstacles){
    o.x-=speed*dt;
    if(!o.passed&&o.x+OB_W<100){o.passed=true;score+=10;NQ.save.coins+=1;}
    // collision
    if(o.x<115&&o.x+OB_W>85){
      if(py-8<o.topH||py+8>o.botY) alive=false;
    }
  }
  obstacles=obstacles.filter(o=>o.x>-60);
  const spawnEvery=Math.max(0.9,2.2-t*0.03);
  if(!obstacles.length||obstacles[obstacles.length-1].x<W-spawnEvery*speed) spawnOb();
  if(!alive) endReflex();
}

function endReflex(){
  state='done';
  NQ.save.stats.reflexBest=Math.max(NQ.save.stats.reflexBest,score);
  NQ.save.coins+=Math.floor(score/5);
  NQ.writeSave();
}

function draw3(){
  const c=document.getElementById('rx-canvas'); if(!c) return;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#060410'; ctx.fillRect(0,0,W,H);
  // starfield
  ctx.fillStyle='rgba(255,255,255,0.4)';
  for(let i=0;i<30;i++){
    const sx=((i*137+dist*0.3)%W);
    const sy=((i*79)%H);
    ctx.fillRect(sx,sy,1,1);
  }
  // obstacles
  for(const o of obstacles){
    ctx.fillStyle='#3a2060'; ctx.shadowColor='#6644ff'; ctx.shadowBlur=12;
    ctx.fillRect(o.x,0,OB_W,o.topH);
    ctx.fillRect(o.x,o.botY,OB_W,H-o.botY);
    ctx.shadowBlur=0;
    ctx.fillStyle='#6644ff'; ctx.fillRect(o.x,o.topH-3,OB_W,4); ctx.fillRect(o.x,o.botY,OB_W,4);
  }
  // player ship (use body skin color)
  const body=NQ.BODY_DEFS[NQ.save.equipped.body]||NQ.BODY_DEFS.classic;
  const col=body.pal.A;
  ctx.fillStyle=col; ctx.shadowColor=col; ctx.shadowBlur=14;
  ctx.beginPath(); ctx.moveTo(100+12,py); ctx.lineTo(100-8,py-8); ctx.lineTo(100-4,py); ctx.lineTo(100-8,py+8); ctx.closePath(); ctx.fill();
  ctx.shadowBlur=0;
  // trail
  ctx.fillStyle=col+'66';
  for(let i=1;i<=5;i++) { ctx.globalAlpha=0.15*i; ctx.beginPath(); ctx.arc(100-8-i*5,py,4-i*0.5,0,Math.PI*2); ctx.fill(); }
  ctx.globalAlpha=1;
  // aura
  const aura=NQ.AURA_DEFS[NQ.save.equipped.aura];
  if(aura) aura.draw(ctx,100,py,t);
  // hat
  const hat=NQ.HAT_DEFS[NQ.save.equipped.hat];
  if(hat) hat.draw(ctx,100-15,py-15,t);
  // score overlay
  if(state==='done'){
    ctx.fillStyle='rgba(0,0,0,0.7)'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ff2e63'; ctx.font='bold 24px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('GAME OVER',W/2,H/2-20);
    ctx.fillStyle='#ffd700'; ctx.font='14px monospace';
    ctx.fillText(`Score: ${score} · +${Math.floor(score/5)}Q`,W/2,H/2+14);
    ctx.fillStyle='var(--dim)'; ctx.font='10px monospace';
    ctx.fillText(`Best: ${NQ.save.stats.reflexBest}`,W/2,H/2+36);
  }
}

const keys3={};
window.addEventListener('keydown',e=>{ if(e.key===' '||e.key==='ArrowUp') keys3[e.key.toLowerCase()]=true; });
window.addEventListener('keyup',e=>{ keys3[e.key.toLowerCase()]=false; });
function gpThrust(){ const g=navigator.getGamepads?.()&&navigator.getGamepads()[0]; return g&&(g.buttons[0]?.pressed||g.buttons[2]?.pressed||gpAxisUp(g)); }
function gpAxisUp(g){ return g.axes[1]<-0.3; }

function loop3(ts){
  const dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
  if(state==='playing') update3(dt);
  draw3();
  raf3=requestAnimationFrame(loop3);
}

function renderReflexRun(container){
  el=container;
  if(raf3){cancelAnimationFrame(raf3);raf3=null;}
  const best=NQ.save.stats.reflexBest;
  container.innerHTML=`
    <div style="display:flex;flex-direction:column;gap:10px;height:100%;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="tp-title pixel" style="font-size:12px;">▶ REFLEX RUN</span>
        <span style="font-size:10px;color:var(--dim);">Best: ${best} · Score: <span id="rx-score" style="color:var(--gold)">0</span></span>
      </div>
      <div style="font-size:10px;color:var(--dim);">Hold SPACE / A button / tap canvas to thrust. Don't hit the walls. Every obstacle passed = 10pts + 1Q.</div>
      <canvas id="rx-canvas" width="${W}" height="${H}" style="border:2px solid #3a3260;border-radius:6px;cursor:pointer;max-width:100%;"></canvas>
      <button class="btn cyan" id="rx-start">START / RESTART</button>
    </div>
  `;
  resetGame(); state='idle';
  const cv=document.getElementById('rx-canvas');
  cv.addEventListener('mousedown',()=>{ keys3[' ']=true; }); cv.addEventListener('mouseup',()=>{ keys3[' ']=false; });
  cv.addEventListener('touchstart',e=>{e.preventDefault();keys3[' ']=true;},{passive:false});
  cv.addEventListener('touchend',()=>{ keys3[' ']=false; });
  document.getElementById('rx-start').onclick=()=>{
    resetGame(); state='playing'; lastTs=performance.now();
    if(!raf3) raf3=requestAnimationFrame(loop3);
  };
  setInterval(()=>{ const s=document.getElementById('rx-score'); if(s) s.textContent=score; },200);
  if(!raf3) raf3=requestAnimationFrame(loop3);
}

window.NQ.ReflexRun={render:renderReflexRun};
})();
