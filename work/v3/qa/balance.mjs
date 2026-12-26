// Run with Node 22+ using node work/v3/qa/balance.mjs [number of seeds].
// No tests write to combat.state or change encounter data. Simulation advances via tick(STEP, input).
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createCombat, STEP, WORLD, randomSeed } from '../corridor/logic/combat.js';
import { ROOMS, GIFTS, ENEMIES } from '../corridor/logic/chapters.js';
const round = x => +x.toFixed(2);
const mean = a => round(a.reduce((x,y) => x+y,0) / Math.max(1,a.length));
const stats = a => ({ mean:mean(a), min:a.length ? round(Math.min(...a)) : null, max:a.length ? round(Math.max(...a)) : null });
const expectedKills = ROOMS.map(r => r.waves.join('').length).reduce((a,b) => a+b,0);
const count = Math.max(1, Math.min(500, Number(process.argv[2]) || 30));
const giftInfo = Object.fromEntries(GIFTS.map(g => [g.id,g]));
const allMoves = new Set(), allBossMoves = new Set(), allChoices = new Set(), allForms = new Set();
const allWaves = new Set(), allRoomKinds = new Set(), seenAttackModes = new Set();
const requiredBossMoves = ['G:slam','G:quake','H:fan','H:rain','L:lunge','L:eclipse','L:slam'];
const actions = {dash:0, jump:0, skill:0, hurt:0, revive:0, fail:0, hit:0, swing:0, heavy:0, combo:0};
const counters = {shops:0,bought:[0,0,0],mostHits:0,freezeFrames:0,orbsInFlight:0};
const inspect = state => JSON.stringify({ total:state.total, stageTime:state.stageTime, kills:state.kills,
  coins:state.coins, chain:state.chain, time:state.chainTTL, stock:state.stock, hitStop:state.hitStop,
  hp:state.hero.hp, x:state.hero.x, y:state.hero.y, enemies:state.enemies, offers:state.offers, arrows:state.arrows,
  hazards:state.hazards, effects:state.effects, hero:state.hero, wave:state.wave, index:state.index });

function firstReward(id,from=311) {
  for(let seed=from; seed<from+220; seed++) {
    const events=[];
    const game=createCombat({seed,signal:e=>events.push(e)}), s=game.state;
    game.start();
    for(let f=0;f<60*45 && s.phase==='fight';f++) game.tick(STEP,plan(s,'competent'));
    assert.equal(s.phase,'reward');
    const k=s.offers.findIndex(o=>o.id===id);
    if(k===-1) continue;
    assert.ok(game.choose(k)); assert.equal(s.hero.gifts[id],1);
    allChoices.add(id);
    return {game,s,events,seed};
  }
  throw new Error('No first reward found for '+id);
}

function perkTests() {
  const result={};
  for(const g of GIFTS) {
    const {game,s,events,seed}=firstReward(g.id), q=s.hero;
    const row={seed};
    if(g.id==='second') {
      let hpOnRevive;
      for(let i=0; i<60*240 && s.phase==='fight'; i++) {
        game.tick(STEP,{});
        if(q.revived && hpOnRevive===undefined) hpOnRevive=q.hp;
      }
      assert.equal(events.filter(e=>e==='revive').length,1);
      assert.equal(hpOnRevive,Math.round(q.maxHp*.5));
      assert.equal(s.phase,'defeat');
      Object.assign(row,{reviveCount:1,hpOnRevive,defeatedAfterRevive:true});
    } else if(g.id==='edge' || g.id==='haste' || g.id==='reach') {
      for(let i=0;i<60*6 && s.phase==='fight';i++) {
        const dist=Math.abs(q.x-s.enemies[0].x);
        const before=s.enemies[0].hp;
        game.tick(STEP,{move:i>28 && dist>100?1:0,attack:dist<=(g.id==='reach'?181:130)});
        const damage=before-s.enemies[0].hp;
        if(damage>0) {
          row.firstDamage=damage; row.distance=round(dist); row.recovery=round(q.slashCD);
          if(g.id==='edge') assert.ok(damage>27);
          if(g.id==='haste') assert.ok(q.slashCD<.28);
          if(g.id==='reach') assert.ok(dist>150);
          break;
        }
      }
      assert.ok(row.firstDamage>0);
    } else if(g.id==='finish') {
      for(let i=0;i<90;i++) {
        const dist=Math.abs(q.x-s.enemies[0].x);
        game.tick(STEP,{move:i>=12 && dist>85?1:0,attack:q.combo<2 || dist<130});
        if(q.combo===3) { row.thirdStrike=s.effects.filter(e=>e.type==='number').map(e=>Number(e.text)); break; }
      }
      assert.ok(row.thirdStrike?.includes(Math.round(27*(1.42+.85))));
    } else if(g.id==='fury') {
      let trial={game,s,seed}, chance=0;
      while(chance++<45) {
        for(let f=0;f<60*22 && trial.s.phase==='fight';f++) {
          const e=trial.s.enemies.find(e=>e.alive);
          const dx=e ? e.x-trial.s.hero.x : 0;
          trial.game.tick(STEP,{move:Math.abs(dx)>48 || dx*trial.s.hero.face<0?Math.sign(dx):0,attack:true});
          const crit=trial.s.effects.find(e=>e.type==='number' && (Number(e.text)===54 || Number(e.text)===77));
          if(crit) { row.doubleDamage=Number(crit.text); row.seed=trial.seed; break; }
        }
        if(row.doubleDamage) break;
        trial=firstReward('fury',trial.seed+1);
      }
      assert.ok(row.doubleDamage);
    } else if(g.id==='spark') {
      for(let i=0;i<90;i++) game.tick(STEP,{});
      game.tick(STEP,{skill:true});
      for(let f=0;f<300 && s.phase==='fight';f++) {
        const enemy=s.enemies.find(e=>e.alive);
        const dx=enemy ? enemy.x-q.x : 0, before=q.skillCD;
        game.tick(STEP,{move:Math.abs(dx)>58 || dx*q.face<0?Math.sign(dx):0,attack:true});
        if(before-q.skillCD>STEP+.01) {
          row.bonusCooldownReduction=round(before-q.skillCD-STEP); break;
        }
      }
      assert.ok(row.bonusCooldownReduction>=.18);
    } else if(g.id==='hp') { row.maxHP=q.maxHp; assert.equal(q.maxHp,136); }
    else if(g.id==='shell') { row.shield=q.shield; assert.equal(q.shield,15); }
    else if(g.id==='dodge') {
      game.tick(STEP,{dash:true}); row.dashDelay=round(q.dashCD); row.invulnerability=round(q.inv);
      assert.ok(q.dashCD<1.85);
    } else if(g.id==='echo' || g.id==='hasteE' || g.id==='pulse') {
      for(let i=0;i<90;i++) game.tick(STEP,{});
      game.tick(STEP,{skill:true});
      row.skillDelay=round(q.skillCD);
      row.hits=s.effects.filter(e=>e.type==='number').map(e=>Number(e.text));
      if(g.id==='echo') {
        assert.ok(s.echo); row.echoStrength=round(s.echo.power);
        for(let i=0;i<29;i++) game.tick(STEP,{});
        assert.equal(s.echo,null);
      }
      if(g.id==='hasteE') assert.ok(q.skillCD<6.2);
      if(g.id==='pulse') assert.ok(row.hits.some(n=>n>93));
    } else if(g.id==='tide') {
      for(let i=0;i<60;i++) {
        if(Math.abs(q.x-s.enemies[0].x)<150) break;
        game.tick(STEP,{move:1});
      }
      game.tick(STEP,{dash:true});
      for(let i=0;i<15;i++) game.tick(STEP,{});
      row.dashDamage=s.effects.filter(e=>e.type==='number').map(e=>Number(e.text));
      assert.ok(row.dashDamage.includes(46));
    } else if(g.id==='life') {
      for(let i=0;i<60*24 && q.hp===q.maxHp;i++) game.tick(STEP,{});
      assert.ok(q.hp<q.maxHp);
      for(let i=0;i<30 && q.stun>0;i++) game.tick(STEP,{});
      const before=q.hp, kills=s.kills;
      game.tick(STEP,{skill:true});
      assert.ok(s.kills>kills); row.lifeRestored=q.hp-before;
      assert.equal(q.hp,Math.min(q.maxHp,before+(s.kills-kills)));
    } else throw new Error('Unverified perk '+g.id);
    result[g.id]=row;
  }
  return result;
}

function lifecycleTests() {
  const game = createCombat({seed:98213}), s = game.state;
  assert.equal(s.phase, 'title');
  assert.equal(game.choose(0), false);
  assert.equal(game.pause(), false);
  game.start();
  const initialLife = s.hero.hp;
  for (let i=0; i<26; i++) game.tick(STEP, {move:1});
  assert.ok(s.hero.x>255);
  assert.ok(game.pause());
  for (const phase of ['pause','leave']) {
    assert.equal(s.phase, phase);
    const before = inspect(s);
    for(let j=0;j<180;j++) game.tick(STEP,{move:1,attack:true,skill:true,dash:true,jump:true});
    assert.equal(inspect(s),before);
    if(phase==='pause') assert.ok(game.confirmLeave());
  }
  assert.ok(game.resume());
  assert.equal(s.phase,'fight');
  assert.ok(game.pause()); assert.ok(game.confirmLeave()); game.title();
  assert.equal(s.phase,'title');
  assert.equal(s.enemies.length + s.arrows.length + s.hazards.length,0);
  game.start();
  assert.equal(s.hero.hp,initialLife);
  assert.equal(s.total,0);
  for(let j=0;j<90/STEP && s.phase==='fight';j++) game.tick(STEP,{});
  assert.equal(s.phase,'defeat','A passive player must be defeated on stage one');
  const passiveDefeat = round(s.total);
  assert.equal(s.hero.hp,0);
  game.start();
  assert.equal(s.index,0); assert.equal(s.hero.hp,initialLife);
  assert.deepEqual(s.hero.gifts,{});
  for(let i=0;i<100;i++) game.tick(STEP,{move:1});
  game.tick(STEP,{skill:true});
  assert.ok(s.hero.skillCD>0,'Action E must cast the skill');
  const cool=s.hero.skillCD;
  for(let i=0;i<4 && s.hitStop>0;i++) game.tick(STEP,{});
  game.tick(STEP,{skill:true});
  assert.ok(s.hero.skillCD<cool,'Skill cannot be recast during cooldown');
  game.tick(STEP,{jump:true});
  assert.ok(s.hero.y>0 && s.hero.vy>0);
  game.tick(STEP,{dash:true});
  assert.ok(s.hero.dashCD>0 && s.hero.inv>0);
  game.start();
  for(let i=0;i<60*45 && s.phase==='fight';i++) game.tick(STEP,plan(s,'competent'));
  assert.equal(s.phase,'reward');
  assert.ok(game.pause()); assert.ok(game.confirmLeave()); assert.ok(game.resume());
  assert.equal(s.phase,'reward');
  assert.ok(game.choose(0));
  assert.equal(s.index,1);
  assert.ok(game.pause()); assert.ok(game.confirmLeave()); game.title(); game.start();
  assert.equal(s.index,0); assert.deepEqual(s.hero.gifts,{});
  return {passiveDefeat, pauseAndCancel:true, exitFromFight:true, exitAndResetGifts:true, restart:true, skillCooldown:true, jumpAndDash:true};
}

// Input policies deliberately differ in reaction time and use of defensive moves.
// Novice chases the nearest enemy, holds attack, never dodges, and occasionally uses E.
// Competent reacts more often, waits for a damageable target, jumps against ground tells
// and uses dash around telegraphed attacks. Neither script writes hero or enemy properties.
function plan(s, profile, elapsed, random, waiting) {
  const q=s.hero;
  let target=null, dist=Infinity;
  for(const e of s.enemies) {
    if(!e.alive) continue;
    const d=Math.abs(e.x-q.x);
    if(d<dist) { target=e; dist=d; }
  }
  if(!target) return {};
  const sign=target.x>=q.x?1:-1;
  const easy=profile==='novice' || profile==='meleeOnly' || profile==='casual';
  const reach=easy ? 66 : Math.min(154,90+(q.gifts.reach||0)*20);
  const move=dist>reach || q.face!==sign && dist>17 ? sign : 0;
  if(profile==='casual') return {
    move:random()<.14?0:move,attack:random()<.61,skill:random()<.08 && dist<340
  };
  if(easy) return {
    move, attack:true, skill:profile==='novice' && dist<380 && random()<.11 && q.skillCD<=0
  };
  const wind=s.enemies.find(e=>e.alive && e.mode==='wind' && e.timer<.24 && Math.abs(e.x-q.x)<255);
  const hazard=s.hazards.some(h=>!h.lit && h.time<=.21 && Math.abs(h.x-q.x)<h.r+17);
  const arrow=s.arrows.some(a=>Math.abs(q.x-a.x)<91 && (q.x-a.x)*a.dx>0 && Math.abs(q.y+31-a.y)<48);
  const wait=waiting && target.spec.boss && target.phase<=(target.id==='L'?3:2);
  const jump=!!wind && ['slam','quake','strike'].includes(wind.attack) || arrow;
  const dash=(hazard || (!!wind && !jump && wind.attack!=='rain' && wind.attack!=='eclipse')) && !wait && !q.dashCD;
  return {
    move, attack:!wait && dist<=Math.max(170,130+(q.gifts.reach||0)*38+target.spec.r),
    skill:!wait && dist<413 && s.intro<=.001 && q.skillCD<=.001 && (target.mode!=='enter' || target.timer<.14),
    jump:jump && (q.y<1 || !!q.platform), dash
  };
}

function chooseIndex(offers,profile,random,preferred,hero) {
  const favorite=offers.findIndex(g=>g.id===preferred);
  if(favorite>=0) return favorite;
  if(profile==='novice'||profile==='casual') return Math.floor(random()*offers.length);
  if(profile==='meleeOnly') return 0;
  const safety=hero.hp<hero.maxHp*.45;
  const scores={edge:9,haste:8,reach:4,finish:7,fury:6,pulse:6,hasteE:5,echo:4,spark:4,tide:3,
    hp:safety?12:3,shell:safety?10:5,life:safety?11:7,dodge:2,second:safety?10:5};
  return offers.map((g,i)=>({score:scores[g.id]+random()*.35,i})).sort((a,b)=>b.score-a.score)[0].i;
}

function shop(game) {
  const s=game.state, q=s.hero, offers=s.offers.slice(), receipt=[];
  assert.ok(game.openShop());
  assert.equal(s.phase,'shop');
  counters.shops++;
  const urgent=q.maxHp-q.hp>=20;
  const order=urgent?[0,1,2]:[1,2,0];
  for (const i of order) {
    const coins=s.coins, hp=q.hp;
    if (i===0 && hp===q.maxHp) continue;
    if(game.purchase(i)) {
      counters.bought[i]++;
      receipt.push(i);
      assert.equal(s.stock[i], true);
      assert.equal(q.hp,i===0?Math.min(hp+28,q.maxHp):hp);
      assert.equal(s.coins,coins-[20,24,32][i]-s.room.chapter*[4,6,8][i]);
      assert.equal(game.purchase(i),false);
    } else {
      assert.equal(s.coins,coins);
      assert.equal(q.hp,hp);
    }
    assert.ok(s.coins>=0);
  }
  assert.ok(game.closeShop());
  assert.deepEqual(s.offers,offers);
  assert.equal(s.phase,'reward');
  assert.equal(s.nextShield,receipt.includes(1)?25:0);
  assert.equal(s.nextPower,receipt.includes(2)?.25:0);
  return receipt;
}

function simulate(profile,seed,preferred=null,waiting=false) {
  const random=randomSeed(seed^0x243f6a88);
  const cleared=[], records=[], hits={}, moves=new Set();
  const game=createCombat({seed, cleared:(n,t)=>{
    assert.equal(n,cleared.length+1,'Missing or repeated stage clear event');
    assert.ok(t>0); cleared.push(n);
  },signal:id=>{
    hits[id]=(hits[id]||0)+1;
    if(id in actions) actions[id]++;
  }});
  const s=game.state;
  game.start();
  const novice=profile==='novice'||profile==='meleeOnly'||profile==='casual';
  let command={}, next=0, steps=0, roomTicks=0, roomHits=0, roomKills=0, roomHP=s.hero.hp, lowest=s.hero.hp;
  let rMin=s.hero.hp, roomCoins=s.coins;
  while(s.phase==='fight'||s.phase==='reward') {
    if(s.phase==='reward') {
      assert.equal(s.offers.length,3);
      assert.equal(new Set(s.offers.map(g=>g.id)).size,3);
      assert.ok(s.offers.every(g=>(s.hero.gifts[g.id]||0)<g.cap));
      assert.equal(game.choose(9),false);
      const receipt=novice?[]:shop(game);
      records.at(-1).purchased=receipt;
      const index=chooseIndex(s.offers,profile,random,preferred,s.hero);
      const choice=s.offers[index], old=s.hero.gifts[choice.id]||0;
      const max=s.hero.maxHp,hp=s.hero.hp,before=s.index,cd=game.skillMax,dash=game.dashMax;
      allChoices.add(choice.id);
      records.at(-1).gift=choice.id;
      assert.ok(game.choose(index));
      assert.equal(s.index,before+1);
      assert.equal(s.hero.gifts[choice.id],old+1);
      assert.equal(s.hero.maxHp,max+(choice.id==='hp'?24:0));
      assert.equal(s.hero.hp,choice.id==='hp'?Math.min(max+24,hp+36):hp);
      assert.equal(s.hero.shield,15*(s.hero.gifts.shell||0)+(receipt.includes(1)?25:0));
      assert.equal(s.hero.power,receipt.includes(2)?.25:0);
      assert.equal(s.nextPower+s.nextShield,0);
      assert.deepEqual(s.stock,[false,false,false]);
      roomCoins=s.coins;
      assert.ok(Math.abs(game.skillMax-cd*(choice.id==='hasteE'?.84:1))<1e-8);
      assert.ok(Math.abs(game.dashMax-dash*(choice.id==='dodge'?.75:1))<1e-8);
      assert.equal(game.choose(index),false,'A choice cannot apply twice');
      for(const [name,level] of Object.entries(s.hero.gifts)) assert.ok(level<=giftInfo[name].cap);
      roomTicks=0; roomHits=hits.hurt||0; roomHP=s.hero.hp; roomKills=s.kills; rMin=roomHP;
      next=steps+(novice?19:7); command={};
      continue;
    }
    if(steps>=next) {
      command=plan(s,profile,steps*STEP,random,waiting);
      next=steps+(profile==='casual'?36+Math.floor(random()*18):novice?24+Math.floor(random()*12):profile==='normal'?14+Math.floor(random()*6):7+Math.floor(random()*4));
    }
    const stage=s.room.n;
    allWaves.add(stage+':'+(s.wave+1));
    const before=new Map();
    for(const e of s.enemies) {
      allRoomKinds.add(e.id);
      if(e.alive && e.mode==='wind') before.set(e.serial,e.attack);
      if(e.spec.boss) allForms.add(e.id+':'+e.part);
    }
    const freeze=game.tick(STEP,command)===false;
    steps++; roomTicks++;
    if(freeze) { counters.freezeFrames++; next++; }
    else if(command.skill || command.jump || command.dash) command={move:command.move,attack:command.attack};
    assert.ok(s.chain>=0 && s.bestChain>=s.chain);
    assert.ok(s.arrows.length<=32);
    counters.mostHits=Math.max(s.bestChain,counters.mostHits);
    counters.orbsInFlight=Math.max(counters.orbsInFlight,s.arrows.filter(p=>p.orb).length);
    assert.ok(s.hero.x>=0 && s.hero.x<=WORLD && s.hero.y>=0);
    assert.ok(s.hero.hp>=0 && s.hero.hp<=s.hero.maxHp && s.hero.shield>=0);
    lowest=Math.min(lowest,s.hero.hp); rMin=Math.min(rMin,s.hero.hp);
    for(const e of s.enemies) {
      assert.ok(e.hp>=0 && e.hp<=e.maxHp && e.x>=0 && e.x<=WORLD);
      if(e.alive && before.has(e.serial) && (e.mode==='recover'||e.mode==='charge')) {
        const move=e.id+':'+before.get(e.serial);
        moves.add(move);
        allMoves.add(move); seenAttackModes.add(e.mode);
        if(e.spec.boss) allBossMoves.add(move);
      }
    }
    if(s.phase!=='fight'||roomTicks>=60*240) {
      records.push({room:stage,title:s.room.title,seconds:round(roomTicks*STEP),
        defeated:s.kills-roomKills,damageEvents:(hits.hurt||0)-roomHits,
        startHP:roomHP,minHP:rMin,endHP:s.hero.hp,phase:s.phase,coins:s.coins,chain:s.bestChain});
      if(s.phase==='fight') break;
      if(s.phase!=='defeat') {
        assert.equal(s.kills-roomKills,s.room.waves.join('').length);
        assert.equal(s.coins-roomCoins,2*(s.kills-roomKills)+(s.room.boss?18:0));
      }
    }
  }
  if(s.phase==='victory') {
    assert.equal(s.kills,expectedKills);
    assert.deepEqual(cleared,ROOMS.map(r=>r.n));
    assert.equal(records.length,30);
    assert.equal(hits.clear,29);
    assert.equal(hits.victory,1);
    assert.equal(hits.bossDown,6);
  }
  return {seed,profile,preferred,phase:s.phase==='fight'?'timeout':s.phase,stagesCleared:cleared.length,
    kills:s.kills,battleTime:round(s.total),lowestHP:lowest,endHP:s.hero.hp,maxHP:s.hero.maxHp,
    gifts:{...s.hero.gifts},moves:[...moves],hits,records};
}

function summary(runs) {
  const wins=runs.filter(r=>r.phase==='victory'),defeats=runs.filter(r=>r.phase==='defeat');
  return {runs:runs.length,wins:wins.length,defeats:defeats.length,timeouts:runs.filter(r=>r.phase==='timeout').map(r=>r.seed),
    meanStagesCleared:mean(runs.map(r=>r.stagesCleared)),victorySeconds:stats(wins.map(r=>r.battleTime)),
    damageEvents:stats(runs.map(r=>r.hits.hurt||0)),minimumHP:stats(runs.map(r=>r.lowestHP)),
    failsByStage:Object.fromEntries(ROOMS.map(r=>[r.n,defeats.filter(d=>d.stagesCleared===r.n-1).length]).filter(([,v])=>v)),
    averageStageSeconds:ROOMS.map(room=>mean(runs.map(r=>r.records[room.n-1]).filter(r=>r&&r.phase!=='defeat').map(r=>r.seconds))),
    bossAttackRuns:Object.fromEntries(requiredBossMoves.map(move=>[move,runs.filter(r=>r.moves.includes(move)).length])),
    typicalRun:wins[0]||runs[0]};
}

const lifecycle=lifecycleTests();
const perks=perkTests(),trials={};
for(const profile of ['casual','novice','meleeOnly','normal','competent']) {
  const runs=Array.from({length:count},(_,i)=>simulate(profile,12821+527*i));
  trials[profile]=summary(runs);
}
const observer=simulate('competent',117803,null,true);
for(const [i,g] of GIFTS.entries()) {
  for(let n=0;n<3 && !allChoices.has(g.id);n++) simulate('competent',40207+i*113+n,g.id);
}
const coverage={rooms:ROOMS.length,expectedKills,expectedWaves:ROOMS.reduce((a,b)=>a+b.waves.length,0),seenWaves:allWaves.size,counters,
  seenEnemies:[...allRoomKinds].sort(),enemyCount:Object.keys(ENEMIES).length,
  executedAttacks:[...allMoves].sort(),executedBossMoves:[...allBossMoves].sort(),
  formsSeen:[...allForms].sort(),missingBossMoves:requiredBossMoves.filter(m=>!allBossMoves.has(m)),
  missingGifts:GIFTS.map(g=>g.id).filter(id=>!allChoices.has(id)),giftsChosen:[...allChoices].sort(),actions,seenAttackModes:[...seenAttackModes]};
const data={step:STEP,seedCount:count,method:'Fixed step, public input only. Timings exclude reward and pause screens. Casual attacks intermittently and reacts every 600–883ms. Novice reacts every 400–583ms and holds attack with occasional skill taps. Melee-only always chooses a sword gift. Normal and competent use the shop. Competent reacts every 117–167ms and uses skill, jump and dash. Observer deliberately prolongs boss fights.',lifecycle,perks,coverage,trials,observer};
writeFileSync(new URL('./balance-results.json',import.meta.url),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({lifecycle,coverage,trials:Object.fromEntries(Object.entries(trials).map(([k,{typicalRun,...v}])=>[k,v])),
  observer:{phase:observer.phase,cleared:observer.stagesCleared,executedMoves:observer.moves}},null,2));
assert.ok(trials.competent.wins>0);
assert.equal(coverage.seenWaves,coverage.expectedWaves);
assert.equal(coverage.seenEnemies.length,coverage.enemyCount);
assert.ok(coverage.executedAttacks.includes('r:orb'));
assert.ok(counters.bought.every(n=>n>0));
assert.ok(counters.mostHits>=3 && counters.orbsInFlight>=1);
assert.deepEqual(coverage.missingGifts,[]);
assert.deepEqual(coverage.missingBossMoves,[]);
for(const t of Object.values(trials)) assert.deepEqual(t.timeouts,[]);



