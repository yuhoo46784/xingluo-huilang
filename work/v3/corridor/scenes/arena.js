import { radiance,platforms,glow,sigil,orb,slash,impact,streak,wallet } from './aurora.js';
import { ART } from '../media.js';
import { WORLD, clamp } from '../logic/combat.js';
import { CHAPTERS, ROOMS, number } from '../logic/chapters.js';
import { C, REGION_COLOR, rect, plate, icon, diamond, star, rule, line, dial, label, image, sheet, cover, fade, poly } from '../paint.js';

const FACES = { s: 0, r: 0, a: 1, m: 2, k: 3, h: 4, f: 9, H: 6, L: 5 };
const HOT = '#ff7d6d';
const AQUA = '#a3f7ff';
const CHROME = 'rgba(22,16,44,.88)';

export function arenaLayout(app) {
  const b = app.box, w = b.right - b.left, h = b.bottom - b.top;
  const k = Math.min(1.08, h / 428, w / 913);
  const pad = Math.max(11, w * .021);
  const R = Math.min(50, h * .111, w * .052);
  const B = b.bottom - R * 1.16;
  const big = R * 1.14;
  const gap = R * .34;
  const leftX = b.left + R + 4, rightX = b.right - big - 4;
  const controls = {};
  const add = (key, name, symbol, x, radius, tint) => {
    controls[key] = { key, name, symbol, x, y: B - 2, r: radius, tint };
  };
  add('left','左','left',leftX,R,C.cream);
  add('right','右','right',leftX + 2 * R + gap,R,C.cream);
  add('attack','斩击','sword',rightX,big,C.gold);
  add('jump','跳跃','up',rightX - (big + R + gap),R,C.cream);
  add('dash','闪避','dash',rightX - (big + 3 * R + gap * 2),R,C.mint);
  add('skill','星陨','meteor',rightX - (big + 5 * R + gap * 3),R,'#c4b4ff');
  const floor = B - big - Math.max(17, 26 * k);
  const scale = Math.min((w - 2 * pad) / WORLD, h / 458);
  const pauseW = 110 * k, pauseH = 57 * k;
  return { b, w, h, k, R, floor, scale, controls,
    cx: (b.left + b.right) / 2,
    pause: rect(b.right - pauseW - 2, b.top + 3, pauseW, pauseH),
    X: x => b.left + pad + (w - 2 * pad) * x / WORLD,
    Y: y => floor - y * scale, dx: r => (w - 2 * pad) * r / WORLD };
}

export function drawBackdrop(c, app, s, a, time) {
  const w = app.W, h = app.H;
  c.fillStyle = '#13132e';
  c.fillRect(0, 0, w, h);
  const key = ART.worlds[s.room.chapter%3];
  cover(c, key, 0, 0, w, h, .5, .29);
  if (s.room.chapter>=3) {
    fade(c,0,0,w,h,[[0,['rgba(117,35,118,.52)','rgba(29,20,105,.53)','rgba(232,110,34,.35)'][s.room.chapter-3]],[.8,'rgba(20,10,30,0)']]);
  }
  radiance(c,s,a,time,w);
  const tint = REGION_COLOR[s.room.chapter];
  // Flecks stay in the sky. The battleground itself moves on a hit.
  c.save();
  for (let i = 0; i < 24; i++) {
    const x = (i * 191.4 + time * (3 + i % 6)) % w;
    const y = (i * 83.7) % (a.floor * .91) + Math.sin(time * .85 + i) * 5;
    c.globalAlpha = .31 + .23 * Math.sin(i * 1.6 + time * 1.7);
    if (!(i % 4)) star(c, x, y, 4, tint);
    else { c.fillStyle = tint; c.fillRect(x, y, 2, 2); }
  }
  c.restore();
  const bridgeH = Math.max(140, w * 150 / 720);
  c.imageSmoothingEnabled = false;
  image(c, ART.bridge, -2, a.floor - 2, w + 4, bridgeH);
  c.imageSmoothingEnabled = true;
  fade(c, 0, a.floor + 5, w, Math.max(1,h - a.floor - 5), [[0,'rgba(12,12,34,0)'],[.55,'rgba(7,9,27,.74)'],[1,'#0a0a21']]);
  fade(c, 0, 0, w, a.b.top + 117 * a.k, [[0,'rgba(11,9,30,.87)'],[.6,'rgba(11,10,32,.58)'],[1,'rgba(11,10,32,0)']]);
}

function shade(c, x, y, r, color = 'rgba(15,12,33,.58)') {
  c.save(); c.translate(x, y); c.scale(1, .17);
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = color; c.fill(); c.restore();
}

function crest(c, x, y, r, color) {
  c.strokeStyle = color; c.lineWidth = 1.4;
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.stroke();
  diamond(c,x-r,y,3,color); diamond(c,x+r,y,3,color);
}

function drawEnemy(c, app, s, e, a) {
  const x = a.X(e.x), y = a.Y(e.y), unit = a.scale, boss = e.spec.boss;
  const size = (e.id === 'G' ? 233 : boss ? 198 : e.spec.fly ? 118 : e.id === 'k' ? 153 : 136) * unit;
  const alpha = !e.alive ? clamp(e.dead / .36,0,1) : (e.mode === 'enter' ? clamp(1 - e.timer * 1.3, .25, 1) : 1);
  const wind = e.mode === 'wind';
  const raised = e.id === 'H' ? (6 + Math.sin(4 * s.t) * 5) * unit : 0;
  shade(c, x, a.floor, size * (e.spec.fly ? .135 : .23), 'rgba(12,7,32,.55)');
  c.save();
  c.globalAlpha = alpha;
  const top = y - size * (e.id === 'G' ? .80 : boss ? .83 : e.spec.fly ? .52 : .805) - raised;
  const anchor = e.spec.fly ? y + size * .33 : y;
  if (e.id==='r' && e.alive) {
    const charge=wind?1-e.timer/e.windMax:0;
    sigil(c,x,y-size*.32,size*.29,s.t,charge);
    orb(c,x+e.face*size*.21,y-size*.38,(8+8*charge)*unit,s.t);
  }
  if (wind) {
    const p = 1 - e.timer / e.windMax;
    const x2 = a.X(e.targetX), ty = a.Y(e.targetY);
    const cyan = e.attack === 'fan' || e.attack === 'rain';
    const warning = e.attack==='orb'?'#ff85ef':cyan ? '#a9ebff' : '#ff857a';
    c.globalAlpha = .45 + .47 * p;
    if (e.attack==='orb' || e.attack === 'shot' || e.attack === 'fan' || e.attack === 'dive') {
      line(c,x,y - (e.spec.fly ? 0 : 48 * unit),x2,ty,warning,1.75);
      crest(c, x2, ty, 8 + 9 * (1 - p), warning);
    } else {
      let x0 = x, reach = a.dx(114);
      if (e.attack === 'slam') { x0 += e.face * a.dx(95); reach = a.dx(125); }
      if (e.attack === 'lunge') { reach = a.dx(boss ? 163 : 96); x0 += e.face * reach; }
      if (e.attack === 'quake') reach = a.dx(178);
      if (e.attack === 'rain' || e.attack === 'eclipse') { x0 = x2; reach = a.dx(e.attack === 'rain' ? 100 : 148); }
      c.fillStyle = 'rgba(255,74,71,.22)';
      c.fillRect(x0-reach,a.floor-12,reach*2,12);
      line(c,x0-reach,a.floor-5,x0+reach,a.floor-5,warning,2);
      for(let j=-1;j<=1;j+=2) diamond(c,x0+j*reach,a.floor-5,5,warning,1.4);
    }
    c.globalAlpha = alpha;
  }
  const speed = e.moving ? 11 : 6;
  let frame = Math.floor(s.t * speed + e.serial) % 6;
  let row = FACES[e.id];
  if (e.id === 'H') {
    row = wind ? 1 : 0;
    if(wind) frame = Math.min(5, Math.floor((1 - e.timer / e.windMax) * 6));
  }
  if (e.id === 'L') {
    row = wind ? (e.attack==='eclipse' ? 8 : e.attack==='lunge' ? 6 : 7) : 5;
    if(wind) frame = Math.min(5,Math.floor((1-e.timer/e.windMax)*6));
  }
  if (e.id === 's' || e.id === 'k') {
    frame = wind ? (e.timer > e.windMax * .36 ? 1 : 2) : e.mode==='charge' || e.mode==='recover' ? 3 : 0;
  }
  if (e.id==='r' && wind) frame = Math.min(3,Math.floor((1 - e.timer / e.windMax) * 4));
  if (e.id === 'a' || e.id === 'h') frame = wind ? Math.min(3,Math.floor((1 - e.timer / e.windMax) * 4)) : e.mode === 'recover' ? 3 : 0;
  if (e.id === 'G') {
    frame = wind ? (e.attack === 'quake' ? 1 : 3) : e.mode === 'recover' ? 2 : e.moving ? 4 : 0;
    sheet(c, ART.boss, x - size * .53, top, size * 1.064, size, (frame%3)*182, Math.floor(frame/3)*171, 182,171, e.face > 0);
  } else {
    sheet(c, e.id==='H' ? ART.seraph : e.id==='r' ? ART.mage : ART.foes, x-size*.5, top, size,size, frame * 128, row * 128,128,128, e.face < 0);
  }
  if (e.hit > 0) star(c,x+e.face*size*.12, anchor-size*.24,10 + e.hit * 47,'#fffbd0');
  let by = Math.max(a.b.top + 64 * a.k, top + size * (e.spec.fly ? .18 : boss ? .022 : .12));
  if (!boss && e.alive) {
    const ledge = !e.spec.fly && s.platforms.find(p => Math.abs(p.x-e.x) < p.w/2+20);
    if (ledge) by = Math.min(by, a.Y(ledge.y)-14*unit);
    const bw = size * .43;
    c.fillStyle = '#211127'; c.fillRect(x-bw*.5-2,by-2,bw+4,8);
    c.fillStyle = e.id==='r'?'#ff79fa':e.spec.fly ? '#eb86c6' : '#ff9c80'; c.fillRect(x-bw*.5,by,bw*e.hp/e.maxHp,4);
  }
  if (wind) {
    const mark = by - 18 * a.k;
    diamond(c,x,mark,12*a.k,'#4b1a36',1.16);
    label(c,app.font,'!',x,mark,21*a.k,'#ffb084','center',900);
  }
  c.restore();
}

function drawHero(c, s, a) {
  const q = s.hero, x = a.X(q.x), y = a.Y(q.y);
  const size = a.scale * 163;
  shade(c, x, q.platform ? a.Y(q.platform.y) : a.floor, size * .235);
  if(q.power>0)glow(c,x+q.face*size*.21,y-size*.19,size*.31,size*.23,'#ffb228',.46);
  c.save();
  const flip = q.face < 0;
  let row = Math.abs(q.move) > 0 ? 1 : 0;
  let frame = Math.floor(s.t * (row ? 12 : 7)) % 6;
  if (q.y > 0 && !q.platform) { row = 2; frame = q.vy > 20 ? 0 : 1; }
  if (q.slash > 0) {
    row = 2 + Math.max(1, q.combo);
    frame = Math.floor(clamp(1 - q.slash / (q.swingLength || .28), 0, .999) * 6);
  }
  if (q.cast > 0) { row = 6; frame = Math.floor(clamp(1 - q.cast / .40,0,.999)*6); }
  if (q.dash > 0) {
    row = 1; frame = Math.floor(s.t*24)%6;
    for(let i=3;i>=1;i--) {
      c.globalAlpha = (.35-.082*i);
      sheet(c,ART.hero,x-size*.52-q.dashFace*i*a.dx(31),y-size*.775,size,size,frame*128,128,128,128,flip);
    }
  }
  c.globalAlpha = q.stun > 0 && Math.floor(s.t * 25) % 2 ? .5 : 1;
  sheet(c,ART.hero,x-size*(flip ? .467 : .533),y-size*.775,size,size,frame*128,row*128,128,128,flip);
  if (q.shield > 0 || q.inv > .28 && q.stun === 0 && s.intro <= 0) {
    c.globalAlpha = .52; crest(c,x,y-size*.25,size*.33,AQUA);
  }
  c.restore();
}

function particles(c, e, x, y, amp, f) {
  const n = e.heavy ? 15 : 8;
  for (let i=0;i<n;i++) {
    const r = (18 + (i * 23 % 64)) * amp * (.2 + f);
    const a = 2.4 * i;
    const sx = x + Math.cos(a)*r, sy = y + Math.sin(a)*r*.78 + 38*f*f*amp;
    if(i%3===0) star(c,sx,sy,(1-f)*9+2,e.color);
    else line(c,sx,sy,sx+Math.cos(a)*6,sy+Math.sin(a)*6,e.color,2.2);
  }
}

function drawFX(c, app, s, a) {
  for (const h of s.hazards) {
    const x = a.X(h.x), r = a.dx(h.r);
    const v = h.kind === 'rain' ? AQUA : HOT;
    const p = clamp(1 - h.time/h.max,0,1);
    c.fillStyle = h.kind === 'rain' ? 'rgba(102,231,255,.22)' : 'rgba(255,83,94,.23)';
    const height = (h.kind==='pillar'?78:195)*a.scale;
    c.fillRect(x-r,a.floor-height,r*2,height);
    line(c,x-r,a.floor-5,x+r,a.floor-5,v,4);
    for(let j=0;j<3;j++) {
      const y = a.floor - height*(1-.65*p) - j*13*a.scale;
      line(c,x-8,y,x,y+6,v,2); line(c,x+8,y,x,y+6,v,2);
    }
  }
  for (const p of s.arrows) {
    const x = a.X(p.x), y = a.Y(p.y);
    c.save(); c.translate(x,y); c.rotate(Math.atan2(-p.dy*a.scale,a.dx(p.dx)));
    if(p.orb){ orb(c,0,0,Math.max(9,(p.r||13)*a.scale),s.t,true); c.restore();continue; }
    const tint = p.frost ? AQUA : '#ff9168';
    line(c,-31,0,1,0,tint,4); line(c,-16,0,3,0,'#fffada',2);
    poly(c,[[9,0],[-4,-6],[0,0],[-4,6]]); c.fillStyle=tint; c.fill(); c.restore();
  }
  for(const e of s.effects) {
    const alpha = clamp(e.life / e.max,0,1), f=1-alpha, x=a.X(e.x), y=a.Y(e.y);
    c.save(); c.globalAlpha=Math.min(1,alpha*1.8);
    if(e.type === 'number') {
      const color = e.color;
      const size = (e.crit?38:e.big?32:25)*a.k*(1+.21*Math.max(0,1-f*5));
      const py = Math.max(a.b.top + 36*a.k,y - f*47*a.k - 12);
      label(c,app.font,e.text,x+1.5,py+2,size,'#32192b','center',850);
      label(c,app.font,e.text,x,py,size,color,'center',850);
    } else if(e.type === 'slash') {
      c.translate(x,y);
      if (e.downcut) c.rotate(e.dir*.54);
      slash(c,a,e,f);
    } else if(e.type==='hit'){
      impact(c,e,x,y,f,a.scale);
    } else if(e.type === 'pulse') {
      const reach=a.dx(e.reach);
      c.save(); c.translate(x,y); c.scale(1,.43);
      c.strokeStyle=e.color; c.lineWidth=5*alpha;
      c.beginPath(); c.arc(0,0,reach*(.26+.74*f),0,2*Math.PI); c.stroke(); c.restore();
      if (e.reach > 210) {
        const radius = Math.max(2,reach * .17*alpha);
        const sy = Math.max(a.b.top+75*a.k,y-385*a.scale);
        poly(c,[[x+42,sy],[x+radius,y],[x-radius,y]]);
        c.fillStyle = '#ffe4a6'; c.fill();
        star(c,x,y,37*alpha+13,'#fffbe6');
        particles(c,e,x,y-37,1.25,f);
      }
    } else if(e.type === 'pillar') {
      const r = Math.max(3,a.dx(e.reach)*alpha);
      poly(c,[[x-r,a.floor],[x-5,y-165*a.scale],[x+r,a.floor]]);
      c.fillStyle=e.color; c.fill(); particles(c,e,x,y-39,.73,f);
    } else if(e.type === 'trail') {
      line(c,x,y,x+e.dir*a.dx(166*f),y,e.color,5*alpha);
    } else if(e.type === 'arrival') {
      const r=28*a.scale;
      shade(c,x,y,r*1.6,'rgba(142,100,252,.55)');
      for(let i=-2;i<=2;i++) {
        const sx=x+i*r*.62;
        line(c,sx,y,sx,y-(80-9*Math.abs(i))*a.scale*alpha,e.color,1.7);
      }
    } else {
      particles(c,e,x,y,e.type==='dust' ? .3 : e.type==='shatter' ? 1.17 : .66,f);
    }
    c.restore();
  }
}

export function pauseButton(c, app, a) {
  const { x,y,w,h }=a.pause;
  plate(c,a.pause,'rgba(24,16,41,.73)','#aa8fa0',9,1.4);
  icon(c,'pause',x+w*.25,y+h*.5,29*a.k,C.cream);
  label(c,app.font,'暂停',x+w*.62,y+h*.5,21*a.k,C.cream,'center',670);
}

function hud(c, app, s, a) {
  const { b,k,cx }=a;
  const q=s.hero, chapter=s.room.chapter, tint=REGION_COLOR[chapter];
  const x=b.left+8*k,y=b.top+10*k;
  const hpw=Math.min(246*k,a.w*.233);
  plate(c,rect(x,y,hpw,30*k),'rgba(27,16,40,.91)','#d49f92',6,1.3);
  const fill=clamp(q.hp/q.maxHp,0,1);
  if(fill>0) plate(c,rect(x+3*k,y+3*k,(hpw-6*k)*fill,24*k),'#ca4b60',null,4);
  if(q.shield) {c.fillStyle=AQUA;c.fillRect(x+4*k,y+3*k,(hpw-8*k)*clamp(q.shield/q.maxHp,0,1),4*k);}
  icon(c,'heart',x+19*k,y+15*k,20*k,'#fff3d2');
  label(c,app.font,Math.ceil(q.hp)+' / '+q.maxHp+(q.shield?'  +'+q.shield:''),x+hpw*.55,y+15*k,19*k,'#fff5e1','center',750,hpw-40*k);
  label(c,app.font,'第 '+number(s.room.n)+' 关  ·  '+s.room.title,x,y+53*k,22*k,C.cream,'left',670);
  const boss=s.enemies.find(e=>e.spec.boss);
  if(boss) {
    const bw=Math.min(330*k,a.w*.346), bx=cx-bw*.5;
    label(c,app.font,boss.spec.name+(boss.part?'  ·  狂暴':''),cx,y+9*k,22*k,tint,'center',750,bw);
    plate(c,rect(bx,y+28*k,bw,10*k),'#271627','#b38a89',4,1);
    const ratio=clamp(boss.hp/boss.maxHp,0,1);
    if(ratio) plate(c,rect(bx+2,y+28*k+2,(bw-4)*ratio,Math.max(2,10*k-4)),boss.part?'#fe6b64':'#f4af76',null,2);
  } else {
    label(c,app.font,CHAPTERS[chapter],cx,y+9*k,23*k,tint,'center',750);
    label(c,app.font,'第 '+(s.wave+1)+' / '+s.room.waves.length+' 波  ·  剩余 '+s.remaining+' 名',cx,y+37*k,19*k,'#f7ebdc','center',550);
  }
  wallet(c,app,a,s.coins);
  pauseButton(c,app,a);
}

function controls(c,app,a,s,combat,held) {
  const q=s.hero;
  for(const item of Object.values(a.controls)) {
    const {key,x,y,r,name,symbol,tint}=item, primary=key==='attack';
    const cd=key==='skill'?q.skillCD:key==='dash'?q.dashCD:0;
    const pressed=held(key);
    const color=primary?'#38233b':tint;
    const fill=primary?(pressed?'#ffe6b6':'#f4b76a'):pressed?'#55456d':
      key==='skill'?'#302050':key==='dash'?'#123246':CHROME;
    const rim=primary?'#fff2c9':cd>0?'#716783':pressed?'#fff3cd':key==='jump'||key==='left'||key==='right'?'#adb6dc':tint;
    dial(c,x,y,r,fill,rim,cd>0?1-cd/(key==='skill'?combat.skillMax:combat.dashMax):1);
    if(cd<=0) {
      crest(c,x,y,r*.89,primary?'#b5693e':pressed?rim:'#62577c');
      icon(c,symbol,x,y-r*.25,r*(pressed?.94:1.08));
    } else {
      c.save(); c.globalAlpha=.24;
      icon(c,symbol,x,y-r*.25,r*1.05);
      c.restore();
      label(c,app.font,cd.toFixed(1),x,y-r*.18,r*.51,C.cream,'center',700);
    }
    label(c,app.font,name,x,y+r*.414,r*.395,cd>0?C.quiet:color,'center',700);
  }
  const left=a.controls.right.x+a.R*1.35, right=a.controls.skill.x-a.R*1.35;
  streak(c,app,s,a,left,right);
}

export function battle(c,app,combat,a,time,held) {
  const s=combat.state;
  drawBackdrop(c,app,s,a,time);
  c.save();
  if(s.shake>0) c.translate(Math.sin(s.t*130)*s.shake*18,Math.cos(s.t*102)*s.shake*11);
  c.imageSmoothingEnabled=false;
  platforms(c,a,s);
  for(const e of s.enemies) drawEnemy(c,app,s,e,a);
  drawHero(c,s,a);
  c.imageSmoothingEnabled=true;
  drawFX(c,app,s,a);
  c.restore();
  hud(c,app,s,a);
  controls(c,app,a,s,combat,held);
  if(s.intro>0) {
    c.save(); c.globalAlpha=Math.min(1,s.intro*3.5);
    const sw=Math.min(a.w*.57,441*a.k), y=a.b.top + a.h*.304;
    plate(c,rect(a.cx-sw*.5,y-31*a.k,sw,62*a.k),'rgba(19,13,37,.81)','#ab8a8c',11);
    label(c,app.font,(s.enemies.some(e=>e.spec.boss)?'首领战  ·  ':'第 '+number(s.room.n)+' 关  ·  ')+s.room.title,a.cx,y,30*a.k,C.cream,'center',720,sw-25);
    c.restore();
  }
}
