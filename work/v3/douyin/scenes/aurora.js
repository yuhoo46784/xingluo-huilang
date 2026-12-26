import { C, line, diamond, star, poly, fade, label, plate, rect } from '../paint.js';

const TAU = Math.PI*2;
const palettes = [
  ['#63fcf9','#5f47f2','#ff945c'],
  ['#8af6ff','#2b50e3','#36eec5'],
  ['#ffba6b','#ac2657','#ff4f84'],
  ['#ffd477','#8824ae','#ff77d7'],
  ['#92f6ff','#512dd0','#5799fd'],
  ['#fff29b','#c83862','#ff8e43']
];

function ring(c,x,y,r,tint,width=1.6,start=0,end=TAU){
  c.beginPath(); c.arc(x,y,r,start,end);
  c.strokeStyle=tint;c.lineWidth=width;c.stroke();
}
function shape(c,tint,points){
  poly(c,points);c.fillStyle=tint;c.fill();
}
// Restrict halo work to the local rectangle, including on high-DPI screens.
export function glow(c,x,y,rx,ry,color,power){
  if(rx<1||ry<1||power<=0)return;
  c.save();
  c.translate(x,y);c.scale(1,ry/rx);
  const g=c.createRadialGradient(0,0,0,0,0,rx);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  c.globalAlpha*=power;c.fillStyle=g;c.fillRect(-rx,-rx,rx*2,rx*2);
  c.restore();
}
export function radiance(c,s,a,t,width) {
  const [ice,sky,warm]=palettes[s.room.chapter];
  const h=a.floor, sunX=width*(s.room.chapter%3===1?.62:.49);
  c.save();
  // Deepen the silhouettes while preserving the scene's original light source.
  c.globalAlpha=.105;
  fade(c,0,0,width,h,[[0,sky],[.44,warm],[1,sky]]);
  c.restore();
  fade(c,0,0,width,h,[[0,'rgba(8,4,33,.57)'],[.28,'rgba(14,8,52,0)'],[.72,'rgba(14,8,52,0)'],[1,'rgba(8,4,33,.52)']],true);
  c.save();
  c.globalCompositeOperation='lighter';
  glow(c,sunX,h*.61,width*.28,h*.38,warm,.12+.025*Math.cos(t*1.6));
  for(let i=0;i<5;i++){
    const x=sunX+width*(i-2)*.081+Math.sin(t*.3+i)*width*.017;
    const drift=(x-sunX)*1.27-width*.11;
    c.globalAlpha=.028+.018*Math.cos(t*.47+i*2);
    shape(c,i%2?warm:ice,[[x,h*.32],[x+width*.012,h*.32],[x+drift+width*.085,h],[x+drift,h]]);
  }
  c.globalAlpha=1;
  glow(c,a.X(s.hero.x),a.floor,110*a.scale,13*a.scale,ice,.35);
  c.restore();
  fade(c,0,h*.68,width,h*.32,[[0,'rgba(14,10,42,0)'],[1,'rgba(14,10,42,.46)']]);
}

export function platforms(c,a,s) {
  const [ice,sky]=palettes[s.room.chapter];
  for(const p of s.platforms || []){
    const x=a.X(p.x),y=a.Y(p.y),w=a.dx(p.w),r=w*.5;
    const lit=s.hero.platform===p;
    const t=s.t+p.x*.019;
    const k=Math.min(a.scale,w/120);
    const brass=lit?'#fff3b0':'#e4a06d';
    const energy=lit?'#fff6bb':ice;
    c.save();c.translate(x,y);c.scale(k,k);
    const span=r/k;
    // Inset blue stone voussoirs and brass end caps around the floating crystal.
    glow(c,0,2,span*1.23,lit?26:19,energy,lit?.62:.28);
    shape(c,'#170f34',[[-span,0],[span,0],[span,7],[span-9,16],[span*.52,16],[span*.43,21],[-span*.43,21],[-span*.52,16],[9-span,16],[-span,7]]);
    c.fillStyle='#49365d';c.fillRect(4-span,5,2*span-8,5);
    c.fillStyle='#152140';c.fillRect(9-span,9,2*span-18,3);
    for(let i=12-span;i<span-10;i+=15) {
      c.fillStyle='#766487';c.fillRect(i,6,10,2);
    }
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      shape(c,'#302850',[[8,12],[span-12,12],[span-20,18],[26,18],[18,24],[8,24]]);
      line(c,10,22,24,13,brass,2);line(c,24,13,span-10,13,brass,1.5);
      shape(c,'#a95e57',[[span,1],[span,9],[span-10,18],[span-13,14],[span-9,10],[span-9,2]]);
      line(c,span-8,13,span-2,7,brass,3);
      diamond(c,span-7,6,3.3,brass);
      diamond(c,span*.56,15,4.5,'#19122f',1.46);
      diamond(c,span*.56,15,2.6,energy,1.32);
      c.restore();
    }
    c.fillStyle='#2d678b';c.fillRect(-span,1,span*2,3);
    c.fillStyle=energy;c.fillRect(-span,-1,span*2,3);
    c.fillStyle='#f5ffff';c.fillRect(-span,-1,span*2,1.35);
    diamond(c,0,15,13,'#100d28',1.26);
    diamond(c,0,15,10.8,brass,1.28);
    diamond(c,0,15,8,'#321f45',1.26);
    glow(c,0,19,25,27,ice,.47+.16*Math.sin(t*3));
    diamond(c,0,15,5.3,energy,1.43);
    star(c,0,14,5,'#fffdf2');
    diamond(c,0,33+Math.sin(t*3)*2,3,energy,1.5);
    for(let j=0;j<4;j++){
      const v=((s.t*.56+j*.263+p.x)%1);
      c.globalAlpha=.58*Math.sin(v*Math.PI);
      diamond(c,span*Math.cos(j*3.8+p.x)+3*Math.cos(t+j),-v*24,1.9,energy);
    }
    c.globalAlpha=1;star(c,span*Math.sin(t*.92),0,3+2*Math.sin(t*3),C.cream);
    c.restore();
  }
}

export function sigil(c,x,y,r,t,winding){
  c.save();c.translate(x,y);
  glow(c,0,0,r*1.63,r*1.63,'#ce2bff',.36+.24*winding);
  c.rotate(t*.93);
  ring(c,0,0,r,'#b931da',2);
  ring(c,0,0,r*.84,'#ffa6ef',1.25);
  for(let i=0;i<6;i++){
    c.rotate(TAU/6);
    line(c,0,-r*.84,r*.728,r*.42,'#fe80fd',1);
    diamond(c,0,r,r*.075,'#fff0c5',1.65);
  }
  c.restore();
}
export function orb(c,x,y,r,t,flight=false){
  c.save();c.translate(x,y);
  if(flight){
    shape(c,'rgba(234,66,255,.67)',[[0,-r*.78],[-r*3.9,-r*.05],[0,r*.78]]);
    line(c,-r*2.63,0,0,0,'#ffb8f2',2.3);
  }
  glow(c,0,0,r*2.7,r*2.7,'#ff45e5',.74);
  c.rotate(t*5);
  diamond(c,0,0,r*1.18,'#7902a1');
  ring(c,0,0,r,'#ffc7ff',1.8);
  star(c,0,0,r*1.3,'#fffdeb');
  c.restore();
}

// The alternate cuts cross each other. The combo finisher sweeps both paths.
export function slash(c,a,e,f){
  const enemy=e.enemy||e.color==='#ee799b'||e.color==='#ff7b9f';
  const finisher=e.combo===3,upswing=e.combo===2;
  const hot=enemy?'#ff2359':finisher?'#ff722c':upswing?'#7294ff':'#0bdade';
  const edge=enemy?'#ffa191':finisher?'#ffdf74':upswing?'#c8b8ff':'#82fffd';
  const radius=a.dx(e.reach)*(.88+.13*Math.sin(f*Math.PI*.8));
  const power=(1-f)*(finisher?1.4:1);
  c.scale(e.dir,upswing?-1:1);
  c.rotate((finisher?-.125:.07)+(f-.5)*.47);
  c.scale(1,Math.min(.68, a.scale*e.reach/radius*.73));
  glow(c,radius*.75,-radius*.19,radius*.55,radius*.76,hot,.48*power);
  function crescent(r,w,ink){
    c.beginPath();
    c.moveTo(r*.03,-r*1.03);
    c.bezierCurveTo(r*1.16,-r*1.07,r*1.44,r*.23,r*.35,r*.81);
    c.bezierCurveTo(r*(1.44-w),r*.14,r*(1.16-w),-r*.96,r*.03,-r*1.03);
    c.closePath();c.fillStyle=ink;c.fill();
  }
  crescent(radius,.22*power,hot);
  crescent(radius*.989,.145*power,edge);
  crescent(radius*.964,.073*power,'#fffbe6');
  crescent(radius*1.063,.028*power,edge);
  if(finisher){
    c.save();c.scale(.91,-.78);c.rotate(.28);
    crescent(radius,.074*power,edge);
    crescent(radius*.98,.035*power,'#ffffff');c.restore();
  }
  for(let j=0;j<(finisher?9:5);j++){
    const t=j*2.24+e.x;
    const px=radius*(.62+.43*Math.sin(t)),py=radius*(.7*Math.cos(t)+.65*f-.4);
    line(c,px,py,px+radius*.063,py+.15*radius,edge,2.3*(1-f));
  }
  star(c,radius*.976,-.07*radius,15*power,'#ffffdc');
}
export function impact(c,e,x,y,f,k){
  const critical=e.crit || e.color==='#ffe281';
  const big=e.heavy||critical;
  const tint=critical?'#ffe443':e.color;
  const power=1-f;
  c.save();c.translate(x,y);c.scale((e.dir||1)*k,k);
  if(f<.64){
    const r=(big?68:41)*power;
    glow(c,0,0,r*1.5,r,tint,.8*power);
    c.save();c.rotate(-.58);
    diamond(c,0,0,r*1.35,'#fffbe1',.105);
    diamond(c,0,0,r*.13,tint,5.9);
    c.restore();
    star(c,0,0,r*.5,'#fffcee');
    if(big)ring(c,0,0,10+f*63,tint,2.6*power);
  }
  for(let i=0;i<(big?14:8);i++){
    const th=i*2.399+e.y*.307;
    const len=(big?1.33:.88)*(19+(i*29)%60);
    const dx=Math.cos(th)+.32,dy=Math.sin(th)*.77;
    const r=len*(.22+1.12*f-.27*f*f);
    const sx=r*dx,sy=r*dy+f*f*29;
    if(i%4===0) diamond(c,sx,sy,power*4.7,tint,1.3);
    else line(c,sx,sy,sx-dx*power*len*.37,sy-dy*power*len*.37,i%2?tint:'#fff3c1',power*3.1);
  }
  c.restore();
}

export function streak(c,app,s,a,left,right){
  if(s.chain<2||!(s.chainTTL>0))return;
  const v=Math.min(1,s.chainTTL/1.8),hit=Math.max(0,(v-.88)/.12);
  const tone=s.chain>=30?'#ff879b':s.chain>=15?'#ffd478':s.chain>=8?'#bba9ff':'#77fff6';
  const k=Math.min(a.k,(right-left)/167);
  if(k<=0)return;
  c.save();c.translate((left+right)/2,a.controls.left.y);c.scale(k,k);
  c.globalAlpha=Math.min(1,v*5);
  glow(c,0,0,100,50,tone,.09+hit*.11);
  c.save();c.translate(0,-7);c.scale(1+hit*.1,1+hit*.1);
  label(c,app.font,String(s.chain),7,0,48,tone,'right',850,79);
  label(c,app.font,'连击',15,3,24,'#fff0ce','left',760);
  c.restore();
  line(c,-63,24,63,24,'#665474',4);line(c,-63,24,126*v-63,24,tone,4);
  diamond(c,-63,24,4,tone);star(c,126*v-63,24,7,C.cream);
  c.restore();
}

export function wallet(c,app,a,coins){
  const k=a.k,x=a.pause.x-139*k,y=a.pause.y+7*k;
  plate(c,rect(x,y,124*k,43*k),'rgba(25,15,42,.79)','#a58169',9*k,1.3);
  const cx=x+23*k, cy=y+21.5*k;
  diamond(c,cx,cy,13.5*k,'#f69936',1.14);
  diamond(c,cx,cy,10.5*k,'#ffda6d',1.13);
  diamond(c,cx,cy,7.5*k,'#c26530',1.1);
  star(c,cx,cy,7.5*k,'#fff8a1');
  label(c,app.font,'星币',x+41*k,cy,14*k,'#ffdd99','left',600);
  label(c,app.font,String(coins||0),x+114*k,cy,19*k,'#fff1d2','right',750,43*k);
}

