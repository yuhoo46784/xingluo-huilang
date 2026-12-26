import { ART } from '../media.js';
import { CHAPTERS, ROOMS, GIFTS, SCHOOLS, number, clockText } from '../logic/chapters.js';
import { GOODS, price, status } from '../logic/shop.js';
import { C, SCHOOL_COLOR, REGION_COLOR, poly, rect, plate, button, label, wrapped, line, diamond, star, rule, cover, image, sheet, icon, fade } from '../paint.js';
import { pauseButton } from './arena.js';
import { supplyIcon } from './supplies.js';

export function menuLayout(a) {
  const {b,w,h,cx,k}=a, cy=(b.top+b.bottom)*.5;
  const titleX=b.left+w*.266, y=b.top+h*.706;
  const rowW=Math.min(w*.47,476*k), gap=16*k, H=Math.min(h*.155,70*k);
  const btnW=Math.min(w*.29,246*k);
  const m = {
    titleX,
    start:rect(titleX-rowW*.5,y-H*.5,rowW*.534,H),
    log:rect(titleX+rowW*.034+gap,y-H*.5,rowW*.466-gap,H),
    back:rect(b.left+5,b.top+3,136*k,56*k),
    pause:a.pause,
    prev:rect(b.left+10,cy-43*k,85*k,86*k),
    next:rect(b.right-85*k-10,cy-43*k,85*k,86*k),
    again:rect(cx-btnW-gap*.5,b.top+h*.715,btnW,H),
    quit:rect(cx+gap*.5,b.top+h*.715,btnW,H),
    resume:rect(cx-btnW-gap*.5,b.top+h*.738,btnW,H),
    leave:rect(cx+gap*.5,b.top+h*.738,btnW,H)
  };
  const cardsWidth=Math.min(w-34*k,1064*k), cw=(cardsWidth-gap*2)/3;
  m.cards=[0,1,2].map(i=>rect(cx-cardsWidth/2+i*(cw+gap),b.top+h*.32,cw,h*.49));
  const shopW=Math.min(302*k,cw+gap);
  m.shop=rect(cx+cardsWidth/2-shopW,b.top+h*.906-H*.5,shopW,H);
  m.closeShop=rect(cx-cardsWidth/2,b.top+h*.107-H*.5,188*k,H);
  m.pages=ROOMS.map((r,i)=> {
    const slot=Math.min(54*k,w*.053);
    const height=Math.min(h*.114,55*k);
    return rect(cx+slot*(i%15-7.5),b.bottom-(2-Math.floor(i/15))*height-2*k,slot,height);
  });
  return m;
}
function filling(c,app,key,dark) {
  c.fillStyle=C.ink; c.fillRect(0,0,app.W,app.H);
  cover(c,key,0,0,app.W,app.H,.5,.45);
  if (dark) {c.fillStyle=dark; c.fillRect(0,0,app.W,app.H);}
}
function frame(c,a,tint) {
  const {b,w,h,k}=a;
  for(const sx of [-1,1]) for(const sy of [-1,1]) {
    const x=b.left+w*(sx===1?0:1), y=b.top+h*(sy===1?0:1);
    line(c,x+sx*13*k,y+sy*6*k,x+sx*44*k,y+sy*6*k,tint,1.4);
    line(c,x+sx*6*k,y+sy*13*k,x+sx*6*k,y+sy*37*k,tint,1.4);
    diamond(c,x+sx*6*k,y+sy*6*k,3.5*k,tint);
  }
}
function title(c,app,a,m,t,held) {
  const { b,w,h,k }=a, x=m.titleX, f=app.font;
  filling(c,app,ART.vista,null);
  fade(c,0,0,app.W,app.H,[[0,'rgba(10,12,33,.47)'],[.47,'rgba(12,12,33,.25)'],[.74,'rgba(16,10,33,0)']],true);
  const size=Math.min(.94*h,w*.435), z=size/364;
  const px=b.left+w*.747-218*z, base=app.H*.765;
  const py=Math.min(b.bottom-338*z,Math.max(b.top-24*z,base-323*z));
  const r=Math.floor(t*15)%24;
  const bob=Math.sin(t*2.2)*1.6*z;
  c.imageSmoothingEnabled=false;
  sheet(c,ART.ribbons,px+208*z,py+69*z+bob,300*z,160*z,(r%4)*300,Math.floor(r/4)*160,300,160);
  image(c,ART.traveler,px,py+bob,426*z,364*z);
  c.imageSmoothingEnabled=true;
  for(let j=0;j<28;j++) {
    const fx=(j*217.22+t*(j%7+4))%app.W, fy=app.H-((53.91*j+t*11)%(app.H*.84));
    c.globalAlpha=.43+.3*Math.sin(t*1.55+j*.37);
    if(j%4===0) star(c,fx,fy,3.5+(j%5),C.cream);
    else diamond(c,fx,fy,1.9,C.gold);
  }
  c.globalAlpha=1;
  const lw=Math.min(w*.49,h*.86), ly=b.top+h*.042+Math.max(0,h*.44-lw*.523)*.45;
  image(c,ART.logo,x-lw*.5,ly,lw,lw*314/600);
  label(c,f,'沿着红线，找回失踪的领航员。',x,b.top+h*.542,22*k,'#f7dec3','center',550,w*.456);
  button(c,f,m.start,'开始远征','gold',held('start'),'sword');
  button(c,f,m.log,'航海日志','quiet',held('log'),'book');
  const sub=app.progress.best ? '已通关  '+app.progress.best+' / '+ROOMS.length+(app.progress.wins?'     最快  '+clockText(app.progress.firstWin):'') : '六章  ·  三十关  ·  六场首领战';
  label(c,f,sub,x,b.top+h*.866,18*k,'#dfcce1','center',550,w*.475);
}
function log(c,app,a,m,n,held) {
  const {b,w,h,k,cx}=a, f=app.font, r=ROOMS[n-1], unlocked=app.progress.has(n);
  filling(c,app,ART.worlds[r.chapter%3],'rgba(12,8,29,.66)');
  button(c,f,m.back,'返回','quiet',held('back'),'left');
  label(c,f,'航海日志',cx,b.top+h*.095,33*k,C.cream,'center',770);
  const color=REGION_COLOR[r.chapter];
  rule(c,cx-112*k,b.top+h*.182,224*k,color);
  label(c,f,CHAPTERS[r.chapter]+'   /   '+number(n),cx,b.top+h*.252,22*k,color,'center',620);
  label(c,f,unlocked?r.title:'尚未找回的记忆',cx,b.top+h*.361,39*k,C.cream,'center',800);
  const memory=unlocked?r.memory:'通关第 '+n+' 关后，红线会带来这段记忆。';
  wrapped(c,f,memory,cx,b.top+h*.475,Math.min(720*k,w*.70),23*k,32*k,'#f3e5d7','center',3);
  for(const key of ['prev','next']){
    const d=m[key];
    plate(c,d,held(key)?'#433254':'#241d37','#8c7694',12);
    icon(c,key==='prev'?'left':'right',d.x+d.w/2,d.y+d.h/2,40*k,C.cream);
  }
  label(c,f,'已找回  '+app.progress.best+' / '+ROOMS.length+'  段记忆',cx,b.top+h*.691,19*k,C.quiet,'center');
  for(let i=0;i<ROOMS.length;i++) {
    const d=m.pages[i], sel=i+1===n;
    if(sel) plate(c,rect(d.x+2,d.y+4,d.w-4,d.h-8),'#513550',C.gold,6);
    label(c,f,number(i+1),d.x+d.w*.5,d.y+d.h*.5,20*k,sel?C.cream:app.progress.has(i+1)?C.gold:'#a096b2','center',650);
  }
}
function rewards(c,app,s,a,m,held) {
  const {b,w,h,k,cx}=a, f=app.font;
  filling(c,app,ART.worlds[s.room.chapter%3],'rgba(11,7,27,.68)');
  const numberText = '第 '+number(s.room.n)+' 关  ·  '+s.room.title;
  label(c,f,numberText,b.left+12*k,b.top+h*.077,21*k,REGION_COLOR[s.room.chapter],'left',650,w*.29);
  label(c,f,'选择一项强化',cx,b.top+h*.087,36*k,C.cream,'center',790);
  pauseButton(c,app,a);
  wrapped(c,f,s.room.memory,cx,b.top+h*.194,Math.min(w*.92,922*k),22*k,28*k,'#ffe6c9','center',2);
  for(let i=0;i<3;i++){
    const g=s.offers[i], r=m.cards[i], x=r.x+r.w*.5;
    const color=SCHOOL_COLOR[g.school], y=r.y;
    const level=(s.hero.gifts[g.id]||0)+1;
    const active=s.selected===i;
    plate(c,r,active?'#3b2b50':'rgba(26,18,47,.95)',active?'#fff1c5':color,17*k,active?3.5:1.5);
    if(active){star(c,x,y-3*k,12*k,'#ffe29d');}
    const inset=6*k;
    plate(c,rect(r.x+inset,y+inset,r.w-2*inset,r.h-2*inset),null,'#5d4867',13*k,1);
    diamond(c,x,y+1,6*k,color);
    label(c,f,SCHOOLS[g.school],r.x+20*k,y+r.h*.135,18*k,color,'left',660);
    label(c,f,g.cap===1?'唯一':'Lv.'+level,r.x+r.w-20*k,y+r.h*.135,17*k,color,'right',670);
    const radius=Math.min(r.h*.16,40*k);
    const iy=y+r.h*.256;
    c.save();
    c.globalAlpha=.23;
    rule(c,x-radius*1.95,iy,radius*3.9,color);
    c.globalAlpha=1;
    c.beginPath(); c.arc(x,iy,radius,0,Math.PI*2);
    c.fillStyle=['#4b2c36','#352459','#15384b'][g.school];c.fill();
    c.strokeStyle=color; c.lineWidth=1.2*k;c.stroke();
    diamond(c,x-radius,iy,3.6*k,color);diamond(c,x+radius,iy,3.6*k,color);
    icon(c,g.icon,x,iy,radius*1.74);
    c.restore();
    label(c,f,g.name,x,y+r.h*.518,28*k,C.cream,'center',780,r.w-28*k);
    line(c,x-r.w*.29,y+r.h*.619,x+r.w*.29,y+r.h*.619,'#765b79',1);
    wrapped(c,f,g.desc,x,y+r.h*.737,r.w-35*k,19.5*k,26*k,'#e8dbed','center',2);
  }
  const r=m.shop, y=r.y+r.h*.5;
  supplyInfo(c,f,s,m.cards[0].x,y,k,r.x-m.cards[0].x-16*k);
  plate(c,r,held('shop')?'#724163':'#492443','#ffcf88',12*k,2*k);
  awning(c,r.x+31*k,y,40*k);
  label(c,f,'补给商店',r.x+57*k,y,24*k,C.cream,'left',700);
  line(c,r.x+165*k,y-15*k,r.x+165*k,y+15*k,'#ab7768',1.3*k);
  coin(c,r.x+188*k,y,14*k);
  label(c,f,s.coins,r.x+207*k,y,23*k,'#ffe188','left',710,r.w-219*k);
}
function coin(c,x,y,r) {
  c.save();
  c.translate(x,y); c.scale(r/14,r/14);
  plate(c,rect(-14,-13,28,28),'#9d4927','#4b2030',8,1.5);
  plate(c,rect(-13,-14,26,25),'#ffba45','#fff3ae',7,2);
  diamond(c,0,-1,9,'#be592e',1.14);
  star(c,0,-1,8,'#fff3b1');
  star(c,9,-10,5,'#fffcef');
  c.restore();
}
function awning(c,x,y,size) {
  c.save();
  c.translate(x,y); c.scale(size/40,size/40);
  plate(c,rect(-16,-7,32,24),'#30192f','#fbb966',3,3);
  for(let j=-2;j<=2;j++){
    const color=j%2?'#ffe3a5':'#ef6573';
    poly(c,[[(j-.5)*6,-16],[(j+.5)*6,-16],[j*8+4,-3],[j*8+4,0],[j*8,3],[j*8-4,0],[j*8-4,-3]]);
    c.fillStyle=color; c.fill();
  }
  line(c,-15,-16,15,-16,'#ffeba8',3);
  line(c,-18,16,18,16,'#ffeba8',4);
  star(c,0,8,6,'#ffdf82');
  c.restore();
}
function supplyInfo(c,f,s,x,y,k,w) {
  icon(c,'heart',x+17*k,y,35*k);
  label(c,f,s.hero.hp+' / '+s.hero.maxHp,x+41*k,y,24*k,'#ffe2cf','left',700,138*k);
  let next='下一关  '+ROOMS[s.index+1].title;
  if(s.nextShield) next+='    护盾 +'+s.nextShield;
  if(s.nextPower) next+='    伤害 +'+Math.round(s.nextPower*100)+'%';
  label(c,f,next,x+188*k,y,21*k,'#dfd5ee','left',550,w-188*k);
}
function shop(c,app,s,a,m,held) {
  const {b,h,k,cx}=a, f=app.font, top=b.top+h*.107;
  filling(c,app,ART.worlds[s.room.chapter%3],'rgba(16,9,30,.76)');
  const left=m.cards[0].x, right=m.cards[2].x+m.cards[2].w;
  button(c,f,m.closeShop,'返回强化','quiet',held('closeShop'),'left');
  awning(c,cx-78*k,top,44*k);
  label(c,f,'补给商店',cx+23*k,top,36*k,C.cream,'center',790);
  coin(c,right-155*k,top,18*k);
  label(c,f,'星币  '+s.coins,right-127*k,top,25*k,'#ffe394','left',700,125*k);
  rule(c,cx-145*k,b.top+h*.195,290*k,'#ad8066');
  label(c,f,'第 '+number(s.room.n)+' 关  ·  '+s.room.title,cx,b.top+h*.254,21*k,REGION_COLOR[s.room.chapter],'center',630);
  for (let i=0;i<GOODS.length;i++) {
    const item=GOODS[i], r=m.cards[i], x=r.x+r.w*.5, y=r.y;
    const reason=status(s,i), bought=s.stock[i], pressed=held('buy'+i);
    const active=s.selected===i || pressed;
    const tint=['#ff9aa5','#99e3ff','#ffc079'][i];
    const back=['#542539','#203955','#57302b'][i];
    const grad=c.createLinearGradient(0,y,0,y+r.h);
    grad.addColorStop(0,back); grad.addColorStop(1,active?'#392443':'#1c1534');
    plate(c,r,grad,active?C.cream:tint,16*k,active?3:1.5);
    const radius=Math.min(r.h*.17,46*k), iy=y+r.h*.203;
    c.save();
    c.globalAlpha=.45;
    rule(c,x-radius*2,iy,radius*4,tint);
    c.globalAlpha=1;
    c.beginPath(); c.arc(x,iy,radius,0,Math.PI*2);
    c.fillStyle=back;c.fill();
    c.strokeStyle=tint; c.lineWidth=1.3*k;c.stroke();
    supplyIcon(c,item.icon,x,iy,radius*1.84);
    star(c,x-radius*.92,iy-radius*.63,6*k,C.cream);
    star(c,x+radius*.95,iy+radius*.50,8*k,tint);
    c.restore();
    label(c,f,item.name,x,y+r.h*.465,27*k,C.cream,'center',740);
    label(c,f,item.desc,x,y+r.h*.625,20*k,'#f6e6f3','center',560,r.w-24*k);
    const strip=rect(r.x+14*k,y+r.h*.73,r.w-28*k,r.h*.216);
    const mid=strip.y+strip.h*.5;
    plate(c,strip,bought?'#173946':reason?'#20192d':pressed?'#fff2be':'#f8ba66',
      bought?'#6ac6bc':reason?'#675672':'#ffe89d',8*k,1.4);
    coin(c,x-66*k,mid,13*k);
    label(c,f,price(s,i),x-45*k,mid,22*k,reason?'#f4d196':'#36172b','left',700);
    label(c,f,reason||'购买',x+40*k,mid,21*k,bought?'#98f3cf':reason?'#c7b6cb':'#36172b','center',700);
  }
  supplyInfo(c,f,s,left,b.top+h*.906,k,right-left);
}
function stop(c,app,s,a,m,held) {
  const {b,w,h,k,cx}=a, f=app.font, leaving=s.phase==='leave';
  filling(c,app,ART.worlds[s.room.chapter%3],'rgba(10,8,29,.73)');
  frame(c,a,'#9d7882');
  label(c,f,'第 '+number(s.room.n)+' 关     /     '+s.room.title,cx,b.top+h*.109,22*k,REGION_COLOR[s.room.chapter],'center',680);
  label(c,f,leaving?'确定结束本次远征？':'远征已暂停',cx,b.top+h*.257,42*k,C.cream,'center',800);
  rule(c,cx-124*k,b.top+h*.357,248*k,'#bc9473');
  if(leaving){
    label(c,f,'本局强化会清空，通关记录和已读剧情会保留。',cx,b.top+h*.476,24*k,C.cream,'center',600,w*.85);
    label(c,f,'再次出发时从第 1 关开始。',cx,b.top+h*.59,21*k,C.quiet,'center',500);
  }else{
    const gifts=GIFTS.filter(g=>s.hero.gifts[g.id]);
    const summary='生命 '+s.hero.hp+' / '+s.hero.maxHp+'     击败 '+s.kills+' 名敌人     '+clockText(s.total);
    label(c,f,summary,cx,b.top+h*.44,22*k,C.cream,'center',630);
    if(gifts.length) {
      const cols=gifts.length>7?Math.ceil(gifts.length/2):gifts.length;
      const cell=Math.min(146*k,w*.94/cols);
      gifts.forEach((g,i)=>{
        const row=Math.floor(i/cols), count=Math.min(cols,gifts.length-row*cols);
        const x=cx+cell*(i%cols-count/2+.5);
        const y=b.top+h*(gifts.length>7?.546+.096*row:.585);
        const size=Math.min(35*k,cell*.28);
        icon(c,g.icon,x-cell*.34,y,size);
        label(c,f,g.name+' ×'+s.hero.gifts[g.id],x-cell*.16,y,17.5*k,SCHOOL_COLOR[g.school],'left',590,cell*.64);
      });
    }else label(c,f,'最高连击 '+s.bestChain+'     ·     星币 '+s.coins,cx,b.top+h*.565,22*k,C.quiet,'center');
  }
  button(c,f,m.resume,'继续远征','gold',held('resume'),'play');
  button(c,f,m.leave,leaving?'确认退出':'退出关卡','danger',held('leave'),'exit');
}
function result(c,app,s,a,m,held) {
  const {b,w,h,k,cx}=a, f=app.font, win=s.phase==='victory';
  filling(c,app,win?ART.vista:ART.worlds[s.room.chapter%3],'rgba(13,9,31,.71)');
  frame(c,a,win?'#d2b081':'#986f88');
  const tint=win?'#ffe1a0':'#ffae9e';
  label(c,f,win?'三十关全通  ·  归航':'第 '+number(s.room.n)+' 关  ·  '+s.room.title,cx,b.top+h*.143,23*k,tint,'center',680);
  label(c,f,win?'两个人的船':'红线暂断',cx,b.top+h*.299,48*k,C.cream,'center',790);
  rule(c,cx-148*k,b.top+h*.414,296*k,tint);
  const text=win?s.room.memory:'已通关 '+s.index+' 关。阿澄的记忆还在航海日志里，下一次从渡口重新出发。';
  wrapped(c,f,text,cx,b.top+h*.491,w*.86,23*k,32*k,'#f3e4d4','center',2);
  label(c,f,'击败 '+s.kills+' 名敌人     ·     最高连击 '+s.bestChain+'     ·     用时 '+clockText(s.total),cx,b.top+h*.635,22*k,'#e0cfe9','center',640,w*.9);
  button(c,f,m.again,win?'再走一遍':'重新开始','gold',held('again'),'retry');
  button(c,f,m.quit,'返回渡口','quiet',held('quit'),'home');
}
export function drawMenu(c,app,s,a,m,time,page,held) {
  if(page) log(c,app,a,m,page,held);
  else if(s.phase==='title') title(c,app,a,m,time,held);
  else if(s.phase==='reward') rewards(c,app,s,a,m,held);
  else if(s.phase==='shop') shop(c,app,s,a,m,held);
  else if(s.phase==='pause'||s.phase==='leave') stop(c,app,s,a,m,held);
  else result(c,app,s,a,m,held);
}
