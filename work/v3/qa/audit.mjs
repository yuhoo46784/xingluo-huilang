import assert from 'node:assert/strict';
import { ROOMS, CHAPTERS, ENEMIES, ASCENDED, GIFTS } from '../corridor/logic/chapters.js';
import { createCombat, STEP, WORLD } from '../corridor/logic/combat.js';
import {createProgress} from '../corridor/logic/progress.js';
import {setTimeout as sleep} from 'node:timers/promises';

// Boundary and unit tests with isolated fixtures. See balance.mjs for unmodified input-only play.
const count = arr=>arr.reduce((sum,r)=>sum+r.waves.join('').length,0);
const life=GIFTS.find(g=>g.id==='life');
assert.equal(life.cap,1);
assert.equal(ROOMS.length,30);
assert.equal(count(ROOMS.slice(0,15)),500);
assert.equal(count(ROOMS.slice(15)),780);
assert.equal(CHAPTERS.length,6);
assert.equal(new Set(GIFTS.map(g=>g.icon)).size,15);
const game=createCombat({seed:314159});
game.start();
const s=game.state;
let waves=0,maxWave=0,bossHP=[];
const healthById={};
let mages=0;
function spawn(room,wave,x){
  Object.assign(s,{phase:'fight',index:room.n-1,room,wave:wave-1,interlude:.001,enemies:[],arrows:[],hazards:[],effects:[],hazardTimer:2});
  Object.assign(s.hero,{x,y:0,vy:0});
  game.tick(STEP,{});
  assert.equal(s.wave,wave);
  const enemies=s.enemies.filter(e=>e.alive);
  assert.equal(enemies.map(e=>e.id).join(''),room.waves[wave]);
  assert.equal(new Set(enemies.map(e=>e.x)).size,enemies.length);
  for(const e of enemies){
    assert.ok(Number.isFinite(e.x)&&e.x>0&&e.x<WORLD);
    assert.ok(Math.abs(e.x-x)>=245);
    assert.ok(e.hp>0&&e.hp===e.maxHp);
  }
  return enemies;
}
for(const [i,r] of ROOMS.entries()){
  assert.equal(r.n,i+1);
  assert.equal(r.chapter,Math.floor(i/5));
  assert.equal(r.boss,r.n%5===0);
  assert.equal([...r.waves.join('')].filter(id=>ENEMIES[id].boss).length,Number(r.boss));
  for(let w=0;w<r.waves.length;w++){
    const e=spawn(r,w,255);
    for (const enemy of e) {
      const {id,maxHp}=enemy;
      if(id==='r') mages++;
      const prior=healthById[id];
      if (prior) {
        if(i>prior.stage) assert.ok(maxHp>prior.hp, 'HP growth for '+id+' in room '+r.n);
        else assert.equal(prior.hp,maxHp);
      }
      healthById[id]={stage:i,hp:maxHp};
    }
    waves++;
    maxWave=Math.max(maxWave,e.length);
    if(r.boss&&w===r.waves.length-1){
      assert.equal(e.length,1);
      assert.ok(e[0].spec.boss);
      assert.equal(e[0].spec,(i>=15?ASCENDED:ENEMIES)[e[0].id]);
      bossHP.push(e[0].hp);
    }
  }
}
assert.equal(waves,221);
assert.ok(mages>0 && ENEMIES.r.ranged);
assert.ok(ROOMS[1].waves.some(w=>w.includes('r')));
assert.deepEqual(bossHP,[1560,2950,5200,6900,8700,11500]);
const largest=ROOMS.find(r=>r.waves.some(w=>w.length===maxWave));
const w=largest.waves.findIndex(w=>w.length===maxWave);
let positions=0;
for(let x=34;x<=WORLD-34;x+=.25){spawn(largest,w,x);positions++;}
function testHealth(n,hp,rank=1){
  const g=createCombat({seed:1});g.start();
  const state=g.state,q=state.hero;
  q.hp=hp;q.gifts.life=rank;
  state.intro=0;
  for(const [idx,e] of state.enemies.entries())Object.assign(e,{x:idx<n?350:950,mode:'idle',cooldown:999});
  g.tick(STEP,{skill:true});
  assert.equal(state.kills,n);
  assert.equal(q.hp,Math.min(q.maxHp,hp+(rank?n:0)));
  return q.hp-hp;
}
const gains=[testHealth(1,50),testHealth(4,50),testHealth(4,111),testHealth(1,50,0),testHealth(1,50,3)];
assert.deepEqual(gains,[1,4,1,0,1]);

function setup() {
  const events=[];
  const g=createCombat({seed:2411,signal:e=>events.push(e)}); g.start();
  const state=g.state,q=state.hero;
  const step=(n,input={})=>{for(let i=0;i<n;i++)g.tick(STEP,input);};
  return {g,state,q,step,events};
}
const {state:map,q:hero,step:advance}=setup();
const ledge=map.platforms[0];
assert.ok(map.platforms.length>=2);
advance(1,{jump:true});
advance(19);
assert.ok(hero.y>ledge.y && !hero.platform);
advance(25);
assert.equal(hero.y,ledge.y);assert.equal(hero.platform,ledge);
advance(1,{jump:true});
assert.ok(!hero.platform && hero.vy>0 && hero.y>ledge.y);
advance(50);
assert.equal(hero.platform,ledge);
advance(26,{move:-1});
assert.ok(!hero.platform && hero.vy<0);
advance(20);
assert.equal(hero.y,0);
const dash=setup();
dash.step(1,{jump:true});dash.step(45);
assert.ok(dash.q.platform);
dash.step(1,{dash:true});dash.step(40);
assert.equal(dash.q.y,0);assert.equal(dash.q.platform,null);

function mageTest(stage) {
  const r=ROOMS[stage-1],wave=r.waves.findIndex(w=>w.includes('r'));
  const mage=spawn(r,wave,255).find(e=>e.id==='r');
  const {state,q,step}=setup();
  step(1,{jump:true}); step(45);
  Object.assign(state,{enemies:[mage],index:stage-1,room:r,hazardTimer:100,intro:0});
  Object.assign(mage,{x:q.x+260,mode:'idle',cooldown:0,phase:1});
  step(1);
  assert.equal(mage.mode,'wind');assert.equal(mage.attack,'orb');
  assert.ok(mage.targetY>q.y && q.platform);
  for(let f=0;f<120 && !state.arrows.length;f++)step(1);
  const shots=state.arrows.length;
  assert.equal(shots,stage>15?3:1);
  assert.ok(state.arrows.every(a=>a.orb && a.dx<0));
  assert.ok(state.arrows[0].dy>0);
  const hp=q.hp;
  step(65);
  assert.equal(q.hp,hp-mage.spec.hit);
  return shots;
}
const projectiles=[mageTest(2),mageTest(30)];

const air=setup(), gate=ROOMS[4];
const warden=spawn(gate,gate.waves.length-1,255)[0];
air.step(1,{jump:true});air.step(45);
Object.assign(air.state,{index:4,room:gate,enemies:[warden],intro:0});
Object.assign(warden,{x:air.q.x+110,mode:'idle',cooldown:0});
air.step(1,{attack:true});
assert.equal(warden.maxHp-warden.hp,27);
assert.equal(warden.mode,'wind');
assert.equal(warden.attack,'rain');
air.step(120);
assert.equal(air.q.hp,air.q.maxHp-warden.spec.hit);

const crit=setup();
crit.q.gifts.fury=4;
Object.assign(crit.state.enemies[0],{mode:'idle',cooldown:12,x:325});
crit.step(1,{attack:true});
assert.ok(crit.state.effects.some(e=>e.type==='number' && e.crit && e.text==='54'));
assert.equal(crit.state.hitStop,STEP*3);

const combo=setup();
combo.step(1,{attack:true});
assert.equal(combo.state.chain,0);assert.equal(combo.state.hitStop,0);
combo.g.start();
const foe=combo.state.enemies[0];
Object.assign(foe,{mode:'idle',cooldown:12,x:325,hp:500,maxHp:500});
const stops=[];
for(let i=1;i<=3;i++){
  for(let j=0;j<60 && combo.state.chain<i;j++)combo.step(1,{attack:true});
  assert.equal(combo.state.chain,i);assert.equal(combo.state.bestChain,i);
  let frames=0;
  const y=combo.state.hero.y,cd=combo.state.hero.slashCD;
  while(combo.state.hitStop>0 && frames<5) {
    assert.equal(combo.g.tick(STEP,{jump:true}),false);
    assert.equal(combo.state.hero.y,y);
    assert.equal(combo.state.hero.slashCD,cd);
    frames++;
  }
  stops.push(frames);
}
assert.ok(combo.events.includes('heavy'));
assert.deepEqual(stops,[1,1,2]);
combo.step(107);assert.equal(combo.state.chain,3);
combo.step(2);assert.equal(combo.state.chain,0);assert.equal(combo.state.bestChain,3);
combo.g.start();assert.equal(combo.state.bestChain,0);

const trade=setup();
function endStage() {
  const {state,step}=trade;
  Object.assign(state,{wave:state.room.waves.length-1,enemies:[],arrows:[],interlude:.001,hitStop:0});
  step(1);assert.equal(state.phase,'reward');
}
const shop=trade.g, data=trade.state, player=trade.q;
assert.equal(shop.openShop(),false);
assert.equal(shop.purchase(0),false);
endStage();
data.coins=24;
data.selected=2;
const options=data.offers.slice();
assert.ok(shop.openShop());assert.equal(shop.choose(0),false);
assert.equal(shop.purchase(0),false); // full health
assert.equal(shop.purchase(2),false); // insufficient funds
assert.equal(shop.purchase(-1),false);assert.equal(shop.purchase(3),false);
assert.equal(data.coins,24);
assert.ok(shop.purchase(1));assert.equal(data.coins,0);
assert.ok(shop.closeShop());assert.equal(data.selected,2);
assert.deepEqual(data.offers,options);assert.ok(shop.openShop());
data.coins=80;
assert.equal(shop.purchase(1),false);
player.hp=50;assert.ok(shop.purchase(0));assert.equal(player.hp,78);
assert.equal(shop.purchase(0),false);
assert.ok(shop.purchase(2));assert.equal(data.coins,28);
assert.ok(shop.closeShop());assert.ok(shop.choose(1));
assert.equal(player.shield,25);assert.equal(player.power,.25);
assert.equal(data.nextPower+data.nextShield,0);
assert.deepEqual(data.stock,[false,false,false]);
const target=data.enemies[0];
Object.assign(target,{x:330,mode:'idle'});
trade.step(1,{attack:true});
assert.equal(target.maxHp-target.hp,Math.round(27*1.25));
endStage();assert.ok(shop.choose(1));
assert.equal(player.power+player.shield,0);
shop.start();assert.equal(data.coins,0);

// Node-only in-memory archive to check v1 import, v2 persistence and highest memory bit.
let archive=JSON.stringify({version:1,memories:32767,best:15,wins:2,previewBest:4,firstWin:240});
globalThis.dy={
  async loadArchive(){return {ok:true,exist:true,archive}},
  async saveArchive(text){archive=text;return {ok:true}}
};
const progress=createProgress(()=>{});
await progress.start();
assert.equal(progress.best,15);
assert.equal(progress.wins,0);
assert.equal(progress.firstWin,null);
assert.equal(progress.previewBest,4);
for(let i=1;i<=30;i++)assert.equal(progress.has(i),i<=15);
for(let i=16;i<=30;i++)progress.clear(i,30*i);
await sleep(25);
const restored=createProgress(()=>{});
await restored.start();
assert.equal(restored.memories,2**30-1);
assert.equal(restored.best,30);
assert.equal(restored.wins,1);
assert.equal(restored.firstWin,900);
assert.equal(JSON.parse(archive).version,2);
console.log({waves,bossHP,maxWave,positions,gains,mages,projectiles,stops,shop:true,platforms:true,healthById,save:JSON.parse(archive)});
