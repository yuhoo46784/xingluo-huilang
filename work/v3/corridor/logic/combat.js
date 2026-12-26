import { ROOMS, ENEMIES, ASCENDED, GIFTS } from './chapters.js';

import { buy } from './shop.js';

export const WORLD = 1200;
export const STEP = 1 / 60;
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const sign = (n) => n < 0 ? -1 : 1;
const damp = (n, dt) => Math.abs(n) <= dt ? 0 : n - sign(n) * dt;
const skillTime = (p) => 6.2 * Math.pow(.84, p.gifts.hasteE || 0);
const dashTime = (p) => 1.85 * Math.pow(.75, p.gifts.dodge || 0);

function makeHero() {
  return {
    x: 255, y: 0, vy: 0, face: 1, hp: 112, maxHp: 112, shield: 0,
    inv: 0, slashCD: 0, slash: 0, combo: 0, comboTime: 0,
    skillCD: 0, cast: 0, dashCD: 0, dash: 0, dashFace: 1,
    stun: 0, move: 0, platform: null, power: 0, gifts: {}, revived: false
  };
}

export function randomSeed(seed) {
  let n = (seed >>> 0) || 1548227053;
  return () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
}

export function createCombat({ seed = Date.now(), cleared = () => {}, signal = () => {} } = {}) {
  const random = randomSeed(seed);
  const s = {
    phase: 'title', prior: 'title', room: ROOMS[0], index: 0, hero: makeHero(),
    wave: 0, t: 0, total: 0, stageTime: 0, kills: 0, remaining: 0, intro: 0,
    interlude: 0, hazardTimer: 0, enemies: [], arrows: [], hazards: [], effects: [],
    offers: [], echo: null, serial: 0, shake: 0, selected: 0,
    chain: 0, chainTTL: 0, bestChain: 0, hitStop: 0, platforms: [],
    coins: 0, stock: [false,false,false], nextPower: 0, nextShield: 0
  };
  const p = () => s.hero;
  const perk = key => p().gifts[key] || 0;
  const jitter = (a, b) => a + (b - a) * random();

  function fx(type, x, y, color, life, extra = {}) {
    if (s.effects.length >= 56) s.effects.shift();
    s.effects.push({ type, x, y, color, life, max: life, ...extra });
  }

  function start() {
    s.hero = makeHero();
    s.total = 0;
    s.kills = 0;
    s.serial = 0;
    s.coins = s.nextShield = s.nextPower = s.bestChain = 0;
    s.t = 0;
    enter(0);
    signal('start');
  }

  function enter(index) {
    const q = p();
    s.index = index;
    s.room = ROOMS[index];
    s.wave = 0;
    s.stageTime = 0;
    s.interlude = 0;
    s.hazardTimer = s.room.hazard ? 6.4 : 0;
    s.enemies = [];
    s.arrows = [];
    s.hazards = [];
    s.effects = [];
    s.offers = [];
    s.echo = null;
    s.shake = 0;
    s.selected = s.chain = s.chainTTL = s.hitStop = 0;
    s.stock = [false, false, false];
    const drift = [0, 54, -33, 21, -12][index % 5];
    s.platforms = [
      { x: 255 + drift, y: 90 + (index%3)*6, w: 206 },
      { x: 933 - drift, y: 104 - (index%4)*6, w: 192 }
    ];
    if (!s.room.boss || s.room.chapter >= 3) {
      s.platforms.splice(1, 0, {x: 600 - drift, y: index % 2 ? 88 : 102, w: 176});
    }
    q.platform = null;
    q.x = 255;
    q.y = 0;
    q.vy = 0;
    q.move = 0;
    q.face = 1;
    q.dash = 0;
    q.slashCD = 0;
    q.cast = 0;
    q.slash = 0;
    q.stun = 0;
    q.combo = 0;
    q.comboTime = 0;
    q.inv = .85;
    q.shield = perk('shell') * 15 + s.nextShield;
    q.power = s.nextPower;
    s.nextShield = s.nextPower = 0;
    q.skillCD = Math.min(q.skillCD, 1.35);
    q.dashCD = Math.min(q.dashCD, .4);
    s.phase = 'fight';
    s.intro = index === 0 ? 1.02 : (s.room.boss ? 1.52 : .82);
    spawn();
  }

  function spawn() {
    const wave = s.room.waves[s.wave];
    s.remaining = wave.length;
    const q = p();
    // Fill the open side first near a wall. Keep every arrival clear of the player.
    const slots = [];
    const side = q.x < WORLD/2 ? 1 : -1;
    for (let d=245; d<=WORLD; d+=83) {
      for (const dir of [side,-side]) {
        const x=q.x+dir*d;
        if (x>=55 && x<=WORLD-55) slots.push(x);
      }
    }
    if (wave.length===1 && s.room.boss) {
      s.intro = 1.08;
      q.inv = Math.max(q.inv,1.1);
    }
    let i = 0;
    for (const id of wave) {
      const spec = s.index>=15 && ASCENDED[id] || ENEMIES[id];
      const x = spec.boss ? (side>0 ? 985 : 215) :
        s.index===0 && !s.wave ? 587 + i*144 : slots[i];
      const hp = Math.round(spec.hp * (spec.boss ? 1 : 1 + .062*s.index + .004*s.index*s.index));
      s.enemies.push({
        id, spec, x, y: spec.fly ? 101 + (i%3) * 18 : 0, hp, maxHp: hp,
        serial: ++s.serial, face: sign(q.x-x), mode: 'enter', timer: spec.boss ? 1.05 : .49 + .09 * i,
        cooldown: .37 + .28 * i, phase: 0, part: 0, hit: 0, dead: 0, knock: 0,
        targetX: x, targetY: 0, pulse: 0, alive: true, moving: false
      });
      fx('arrival', x, 0, spec.boss ? '#ffc48b' : '#a79ae8', .63);
      i++;
    }
  }

  function reward() {
    s.arrows = [];
    s.hazards = [];
    s.echo = null;
    const next = s.room.n;
    cleared(next, s.total);
    if (next === ROOMS.length) {
      signal('victory');
      s.phase = 'victory';
      return;
    }
    const heal = s.room.boss ? 22 : 7;
    p().restored = Math.min(heal, p().maxHp - p().hp);
    p().hp += p().restored;
    const eligible = GIFTS.filter(g => perk(g.id) < g.cap);
    const pick = arr => arr[Math.floor(random() * arr.length)];
    s.offers = [0, 1, 2].map(i => pick(eligible.filter(g => g.school === i))).filter(Boolean);
    while (s.offers.length < 3 && eligible.length > s.offers.length) {
      s.offers.push(pick(eligible.filter(g => !s.offers.includes(g))));
    }
    s.phase = 'reward';
    s.selected = 0;
    signal('clear');
  }

  let selectedReward = 0;
  function openShop() {
    if (s.phase !== 'reward') return false;
    selectedReward = s.selected;
    s.phase = 'shop';
    s.selected = 0;
    return true;
  }
  function purchase(i) {
    if (s.phase !== 'shop' || !Number.isInteger(i) || i < 0 || i > 2) return false;
    s.selected = i;
    if (!buy(s,i)) return false;
    signal('shop');
    return true;
  }
  function closeShop() {
    if (s.phase !== 'shop') return false;
    s.phase = 'reward';
    s.selected = selectedReward;
    return true;
  }

  function choose(k) {
    if (s.phase !== 'reward' || !s.offers[k]) return false;
    const g = s.offers[k];
    const q = p();
    q.gifts[g.id] = perk(g.id) + 1;
    if (g.id === 'hp') {
      q.maxHp += 24;
      q.hp = Math.min(q.maxHp, q.hp + 36);
    }
    enter(s.index + 1);
    signal('choose');
    return true;
  }

  function pause() {
    if (s.phase !== 'fight' && s.phase !== 'reward') return false;
    s.prior = s.phase;
    s.phase = 'pause';
    s.hero.move = 0;
    return true;
  }

  function resume() {
    if (s.phase !== 'pause' && s.phase !== 'leave') return false;
    s.phase = s.prior;
    return true;
  }

  function confirmLeave() {
    if (s.phase !== 'pause') return false;
    s.phase = 'leave';
    return true;
  }

  function title() {
    s.phase = 'title';
    s.prior = 'title';
    s.enemies = [];
    s.effects = [];
    s.arrows = [];
    s.hazards = [];
    s.echo = null;
  }

  function hitFoe(e, hit, dir, heavy = false, crit = false) {
    if (!e.alive || (e.mode === 'enter' && e.timer > .18)) return false;
    hit = Math.max(1, Math.round(hit * (1 + p().power)));
    s.chain++;
    s.chainTTL = 1.8;
    s.bestChain = Math.max(s.bestChain, s.chain);
    if (s.chain===8 || s.chain===15 || s.chain%30===0) signal('combo');
    // One pause per impact, independent of the number of targets.
    const frames = crit || (e.spec.boss && hit >= e.hp) ? 3 : heavy ? 2 : 1;
    s.hitStop = Math.max(s.hitStop, frames * STEP);
    const oldHp = e.hp;
    e.hp = Math.max(0, e.hp - hit);
    e.hit = .18;
    if (!e.spec.boss) e.knock = dir * (crit ? 294 : heavy ? 262 : 133);
    fx('hit', e.x, e.y + e.spec.r, crit ? '#ffe281' : '#ffb17c', .3, { dir, heavy, crit });
    fx('number', e.x + jitter(-14, 14), e.y + e.spec.r + 42, crit ? '#ffe187' : '#fff1d8', .6,
      { text: String(hit), big: crit || heavy, crit });
    s.shake = Math.max(s.shake, crit ? .30 : heavy ? .22 : .09);
    if (e.hp === 0) {
      e.alive = false;
      e.dead = .36;
      s.kills++;
      s.coins += e.spec.boss ? 20 : 2;
      if (perk('life')) p().hp = Math.min(p().maxHp, p().hp + 1);
      fx('shatter', e.x, e.y + e.spec.r, e.spec.boss ? '#ffe2a7' : '#f3a1d7', .55, { heavy: e.spec.boss });
      if (e.spec.boss) {
        s.arrows = [];
        s.hazards = [];
        s.shake = .38;
        signal('bossDown');
      }
    } else if (e.spec.boss && oldHp > e.maxHp * .5 && e.hp <= e.maxHp * .5) {
      e.part = 1;
      fx('shatter', e.x, e.y + e.spec.r, '#ffae9b', .65, { heavy: true });
      signal('phase');
    }
    return true;
  }

  function damage(amount, dir) {
    const q = p();
    if (q.inv > 0 || s.phase !== 'fight' || s.intro > 0) return;
    const shield = Math.min(q.shield, amount);
    q.shield -= shield;
    q.hp = Math.max(0, q.hp - amount + shield);
    q.inv = .71;
    q.stun = .17;
    if (dir) q.x = clamp(q.x + dir * 22, 35, WORLD - 35);
    s.shake = .28;
    fx('number', q.x, q.y + 78, shield === amount ? '#addafa' : '#ff897b', .7,
      { text: shield === amount ? '护盾' : '−' + (amount - shield), big: true });
    fx('hit', q.x, q.y + 37, '#ff756b', .29, { dir: dir || 1, heavy: true, enemy: true });
    signal('hurt');
    if (q.hp > 0) return;
    if (perk('second') && !q.revived) {
      q.revived = true;
      q.hp = Math.round(q.maxHp * .5);
      q.inv = 1.65;
      fx('pulse', q.x, q.y + 22, '#ffe39b', .72, { reach: 165 });
      signal('revive');
      return;
    }
    s.phase = 'defeat';
    signal('fail');
  }

  function melee() {
    const q = p();
    if (q.slashCD > 0 || q.dash > 0 || q.stun > 0 || q.cast > .18) return;
    q.combo = q.comboTime > 0 ? q.combo % 3 + 1 : 1;
    q.comboTime = .86;
    q.slashCD = (q.combo === 3 ? .40 : .28) / (1 + .2 * perk('haste'));
    q.slash = Math.max(.15, q.slashCD);
    q.swingLength = q.slash;
    const reach = 122 + 38 * perk('reach');
    const tail = q.combo === 3;
    const downcut = !!q.platform && s.enemies.some(e => e.alive && !e.spec.fly &&
      (e.x-q.x)*q.face > -15 && Math.abs(e.x-q.x) <= reach+e.spec.r);
    fx('slash', q.x, q.y + 34, tail ? '#ffd28a' : '#ffe5bd', .25, { dir: q.face, reach, combo: q.combo, downcut });
    let count = 0;
    for (const e of s.enemies) {
      if ((e.x - q.x) * q.face < -e.spec.r * .55 - 15 || Math.abs(e.x - q.x) > reach + e.spec.r) continue;
      if (e.y > q.y + (tail ? 117 : 93) || q.y > e.y + Math.max(e.spec.r * 2 + 34, q.platform ? 106 : 0)) continue;
      const crit = random() < .13 * perk('fury');
      const power = 27 * (1 + .24 * perk('edge')) * (tail ? 1.42 + .85 * perk('finish') : 1) * (crit ? 2 : 1);
      if (hitFoe(e, power, q.face, tail, crit)) count++;
    }
    if (count) q.skillCD = Math.max(0, q.skillCD - count * .18 * perk('spark'));
    signal(count ? tail ? 'heavy' : 'hit' : 'swing');
  }

  function burst(x, y, power, small = false) {
    const reach = small ? 235 : 275;
    fx('pulse', x, y + 17, small ? '#c9a3ff' : '#ffd69e', small ? .41 : .56, { reach });
    s.shake = Math.max(s.shake, small ? .18 : .29);
    for (const e of s.enemies) {
      if (Math.abs(e.x - x) > reach + e.spec.r || Math.abs(e.y - y) > (small ? 165 : 205)) continue;
      hitFoe(e, power, sign(e.x - x), true);
    }
  }

  function cast() {
    const q = p();
    if (q.skillCD > 0 || q.stun > 0) return;
    q.skillCD = skillTime(q);
    q.cast = .40;
    q.inv = Math.max(q.inv, .30);
    const target = s.enemies.filter(e => e.alive && Math.abs(e.x - q.x) <= 440)
      .sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
    const x = target ? target.x : clamp(q.x + 118 * q.face, 25, WORLD - 25);
    const power = 93 * (1 + .45 * perk('pulse'));
    burst(x, Math.max(0, q.y - 30), power);
    if (perk('echo')) s.echo = { time: .34, x, y: q.y, power: power * .55 * perk('echo') };
    signal('skill');
  }

  function shoot(e, angle, speed, hit, frost = false, fromX = e.x, fromY = e.y + 52) {
    if (s.arrows.length >= 32) s.arrows.shift();
    s.arrows.push({ x: fromX, y: fromY, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
      hit, frost, life: 3.8, orb: e.id === 'r', r: e.id === 'r' ? 13 : e.spec.boss ? 15 : 9 });
  }

  function addHazard(x, r, hit, time, kind = 'pillar') {
    if (s.hazards.length >= 14) return;
    s.hazards.push({ x, r, hit, time, max: time, kind, lit: false });
  }

  function wind(e, attack) {
    const q = p();
    const base = e.spec.wind;
    let length = base;
    if (attack === 'quake' || attack === 'rain' || attack === 'eclipse') length += .24;
    if (e.part) length *= .78;
    if (e.spec.boss && s.index >= 15) length *= .93;
    e.face = sign(q.x - e.x);
    e.targetX = q.x;
    e.targetY = q.y + 30;
    e.mode = 'wind';
    e.timer = length;
    e.windMax = length;
    e.attack = attack;
    e.moving = false;
    if (e.spec.boss) signal('warning');
  }

  function attack(e) {
    const q = p();
    const { spec } = e;
    const hurtNear = (x, dx, maxY, scale = 1) => {
      if (Math.abs(q.x - x) <= dx && q.y <= maxY) damage(Math.round(spec.hit * scale), sign(q.x - e.x));
    };
    const aim = () => Math.atan2(e.targetY - (e.y + 49), e.targetX - e.x);
    switch (e.attack) {
      case 'orb': {
        const angle = Math.atan2(e.targetY - (e.y + 52), e.targetX - e.x);
        const speed = 316 + 19*s.room.chapter;
        shoot(e, angle, speed, spec.hit);
        if (s.index >= 15 && e.phase % 2 === 0) {
          shoot(e, angle - .26, speed*.89, spec.hit);
          shoot(e, angle + .26, speed*.89, spec.hit);
        }
        signal('orb');
        break;
      }
      case 'shot':
        shoot(e, aim(), e.id === 'h' ? 448 : 380, spec.hit, e.id === 'h');
        signal('arrow');
        break;
      case 'fan': {
        const a = aim();
        const width = 2 + e.part + Number(s.index>=15);
        for (let i = -width; i <= width; i++) shoot(e, a + .13 * i, 452 + e.part * 96, spec.hit, true);
        signal('arrow');
        break;
      }
      case 'rain':
        for (let i = -1; i <= 1 + e.part; i++) addHazard(clamp(e.targetX + 100 * i, 50, 1150), 30, spec.hit, .58 + .12 * Math.abs(i), 'rain');
        break;
      case 'quake':
        hurtNear(e.x, 178, 43);
        for (const d of [-1, 1]) shoot(e, d < 0 ? Math.PI : 0, 406 + e.part * 78, spec.hit, false, e.x + d * 30, 16);
        fx('pulse', e.x, 10, '#ff9b73', .48, { reach: 200 });
        s.shake = .26;
        signal('slam');
        break;
      case 'slam': {
        const impact = e.x + 95 * e.face;
        hurtNear(impact, 125, 64);
        fx('pulse', impact, 0, '#ffac83', .4, { reach: 125 });
        s.shake = .24;
        signal('slam');
        break;
      }
      case 'eclipse':
        for (let i = -2; i <= 2; i++) {
          if (i === -1 && !e.part) continue;
          addHazard(clamp(e.targetX + i * 139, 54, 1146), 34 + 7 * e.part, spec.hit, .54 + .1 * Math.abs(i), 'eclipse');
        }
        break;
      case 'lunge':
        e.mode = 'charge';
        e.timer = e.spec.boss ? .38 : .28;
        e.chargeSpeed = e.spec.boss ? 800 : 520;
        e.pulse = 0;
        fx('slash', e.x, e.y + 38, '#ff7b9f', .36, { dir: e.face, reach: 153, combo: 3 });
        signal('rush');
        return;
      case 'dive':
        e.mode = 'charge';
        e.timer = .39;
        e.chargeSpeed = e.id === 'f' ? 475 : 387;
        e.pulse = 0;
        signal('rush');
        return;
      default: {
        const impact = e.x + 53 * e.face;
        hurtNear(impact, 60, 64);
        fx('slash', e.x, 32, '#ee799b', .26, { dir: e.face, reach: 100, combo: 1 });
        break;
      }
    }
    e.mode = 'recover';
    e.timer = spec.boss ? .43 : .25;
    e.cooldown = spec.delay * (e.part ? .72 : 1) + jitter(-.10, .16);
  }

  function think(e, dt) {
    const q = p();
    const { spec } = e;
    e.hit = Math.max(0, e.hit - dt);
    if (!e.alive) {
      e.dead -= dt;
      return;
    }
    e.x = clamp(e.x + e.knock * dt, 40, WORLD - 40);
    e.knock = damp(e.knock, 690 * dt);
    e.moving = false;
    e.timer = Math.max(0, e.timer - dt);
    const delta = q.x - e.x;
    if (e.mode === 'enter' || e.mode === 'recover') {
      if (e.timer <= 0) e.mode = 'idle';
      return;
    }
    if (e.mode === 'wind') {
      if (e.timer <= 0) attack(e);
      return;
    }
    if (e.mode === 'charge') {
      e.x = clamp(e.x + e.face * e.chargeSpeed * dt, 37, WORLD - 37);
      if (spec.fly) e.y = Math.max(8, e.y - 335 * dt);
      if (!e.pulse && Math.abs(q.x - e.x) < spec.r + 35 && Math.abs(q.y + 24 - e.y) < spec.r + 38) {
        e.pulse = 1;
        damage(spec.hit, e.face);
      }
      if (e.timer <= 0) {
        e.mode = 'recover';
        e.timer = .42;
        e.cooldown = spec.delay * (e.part ? .73 : 1);
      }
      return;
    }
    e.face = sign(delta);
    e.cooldown -= dt;
    if (s.intro > 0) return;
    if (spec.fly) {
      const base = 103 + Math.sin(s.t * 3 + e.serial) * 27;
      e.y += clamp(base - e.y, -165 * dt, 190 * dt);
    }
    const distance = Math.abs(delta);
    const want = spec.ranged ? (e.id === 'r' ? 344 : e.id === 'H' ? 290 : 245) : (spec.fly ? 142 : spec.r + 65);
    if (distance > want || (spec.ranged && distance < 125)) {
      const d = spec.ranged && distance < 125 ? -e.face : e.face;
      const next = clamp(e.x + d * spec.speed * dt * (e.part ? 1.23 : 1), 49, WORLD - 49);
      e.moving = next !== e.x;
      e.x = next;
    }
    if (e.cooldown > 0 || distance > spec.reach) return;
    e.phase++;
    let pattern = 'strike';
    if (spec.boss && s.index >= 15) {
      const sequence = e.id==='G' ? ['slam','quake','lunge','quake'] :
        e.id==='H' ? ['fan','rain','fan','eclipse'] : ['lunge','eclipse','quake','fan','slam'];
      pattern = sequence[(e.phase-1)%sequence.length];
      if (e.part && e.phase%2===0) addHazard(q.x,46,spec.hit,.96,'pillar');
    }
    else if (e.id === 'G') pattern = e.phase % 2 ? 'slam' : 'quake';
    else if (e.id === 'H') pattern = e.phase % 2 ? 'fan' : 'rain';
    else if (e.id === 'L') pattern = ['lunge', 'eclipse', 'slam'][(e.phase - 1) % 3];
    else if (e.id === 'k') pattern = e.phase % 2 ? 'lunge' : 'strike';
    else if (e.id === 'r') pattern = 'orb';
    else if (spec.ranged) pattern = 'shot';
    else if (spec.fly) pattern = 'dive';
    if (spec.boss && q.platform && ['slam','quake','lunge'].includes(pattern)) {
      pattern = e.id === 'G' ? 'rain' : 'fan';
    }
    wind(e, pattern);
  }

  function moveHero(dt, input) {
    const q = p();
    for (const key of ['inv', 'slashCD', 'slash', 'comboTime', 'skillCD', 'cast', 'dashCD', 'stun']) {
      q[key] = Math.max(0, q[key] - dt);
    }
    q.move = clamp(input.move || 0, -1, 1);
    if (q.move && q.dash <= 0) q.face = sign(q.move);
    if (input.jump && (q.platform || q.y < .5) && q.stun <= 0) {
      q.platform = null;
      q.y += 1;
      q.vy = 627;
      fx('dust', q.x, q.y, '#dbb3a0', .27);
      signal('jump');
    }
    if (input.dash && q.dashCD <= 0 && q.stun <= 0) {
      q.dashCD = dashTime(q);
      q.dash = .227;
      q.dashFace = q.face;
      q.inv = Math.max(q.inv, .27 + .10 * perk('dodge'));
      q.dashHit = [];
      fx('trail', q.x, q.y + 25, '#c8b9fc', .29, { dir: q.face });
      signal('dash');
    }
    if (q.dash > 0) {
      const prev = q.x;
      q.dash = Math.max(0, q.dash - dt);
      q.x = clamp(q.x + q.dashFace * 760 * dt, 34, WORLD - 34);
      if (perk('tide')) {
        for (const e of s.enemies) {
          if (e.x >= Math.min(q.x, prev) - e.spec.r - 30 && e.x <= Math.max(q.x, prev) + e.spec.r + 30 &&
            Math.abs(e.y - q.y) < 65 && !q.dashHit.includes(e.serial) &&
            hitFoe(e, 46 * perk('tide'), q.dashFace, true)) q.dashHit.push(e.serial);
        }
      }
    } else if (q.stun <= 0) {
      q.x = clamp(q.x + q.move * 328 * dt * (q.slash > 0 ? .69 : 1), 34, WORLD - 34);
    }
    const over = platform => Math.abs(q.x - platform.x) <= platform.w * .5;
    if (q.platform && !over(q.platform)) q.platform = null;
    if (!q.platform && (q.y > 0 || q.vy > 0)) {
      const lastY = q.y;
      q.y += q.vy * dt;
      q.vy -= 1740 * dt;
      // One-way platforms. A jump can pass through them from below.
      if (q.y < lastY) {
        q.platform = s.platforms.find(ledge =>
          lastY >= ledge.y && q.y <= ledge.y && over(ledge)) || null;
      }
      if (q.platform || q.y <= 0) {
        q.y = q.platform ? q.platform.y : 0;
        q.vy = 0;
        fx('dust', q.x, q.y, q.platform ? '#83fbff' : '#ac9ac4', .24);
      }
    }
    if (input.skill && s.intro <= 0) cast();
    if (input.attack) melee();
  }

  function projectiles(dt) {
    const q = p();
    for (const a of s.arrows) {
      a.life -= dt;
      a.x += a.dx * dt;
      a.y += a.dy * dt;
      if (a.x < -25 || a.x > WORLD + 25 || a.y < -12 || a.y > 500) a.life = 0;
      if (a.life > 0 && Math.abs(q.x - a.x) < 16 + a.r && a.y >= q.y - a.r && a.y < q.y + 61 + a.r && q.inv <= 0) {
        a.life = 0;
        damage(a.hit, sign(a.dx));
      }
    }
    s.arrows = s.arrows.filter(a => a.life > 0);
    for (const h of s.hazards) {
      h.time -= dt;
      if (h.time <= 0 && !h.lit) {
        h.lit = true;
        if (Math.abs(q.x - h.x) < h.r + 12 && (h.kind !== 'pillar' || q.y < 72)) damage(h.hit, sign(q.x - h.x));
        fx('pillar', h.x, 0, h.kind === 'rain' ? '#9ae7ff' : '#ff9a79', .34, { reach: h.r, kind: h.kind });
        signal('impact');
      }
    }
    s.hazards = s.hazards.filter(h => h.time > -.27);
  }

  function tick(dt, input = {}) {
    if (s.phase !== 'fight') return;
    if (s.hitStop > 0) {
      s.hitStop = Math.max(0, s.hitStop - dt);
      if (s.hitStop < 1e-7) s.hitStop = 0;
      return false;
    }
    s.chainTTL = Math.max(0, s.chainTTL - dt);
    if (s.chainTTL < 1e-7) s.chain = s.chainTTL = 0;
    s.t += dt;
    s.intro = Math.max(0, s.intro - dt);
    s.shake = Math.max(0, s.shake - dt);
    s.total += dt;
    s.stageTime += dt;
    for (const e of s.effects) e.life -= dt;
    s.effects = s.effects.filter(e => e.life > 0);
    moveHero(dt, input);
    if (s.echo) {
      s.echo.time -= dt;
      if (s.echo.time <= 0) {
        burst(s.echo.x, s.echo.y, s.echo.power, true);
        s.echo = null;
      }
    }
    for (const e of s.enemies) think(e, dt);
    if (s.room.hazard && s.enemies.some(e => e.alive)) {
      s.hazardTimer -= dt;
      if (s.hazardTimer <= 0) {
        s.hazardTimer = s.index < 10 ? 6.25 : s.index<20 ? 5.4 : 4.55;
        addHazard(clamp(p().x, 58, 1142), 36, 9 + Math.floor(s.index / 4), 1.02);
      }
    }
    projectiles(dt);
    if (s.phase !== 'fight') return;
    s.enemies = s.enemies.filter(e => e.alive || e.dead > 0);
    s.remaining = s.enemies.filter(e => e.alive).length;
    if (s.remaining) return;
    if (!s.interlude) {
      s.interlude = s.wave+1===s.room.waves.length ? .55 : .32;
      s.arrows = [];
      s.hazards = [];
    }
    s.interlude -= dt;
    if (s.interlude > 0) return;
    s.interlude = 0;
    if (s.wave + 1 < s.room.waves.length) {
      s.wave++;
      spawn();
      signal('wave');
    } else {
      reward();
    }
  }

  return {
    state: s, start, tick, choose, openShop, closeShop, purchase, pause, resume, confirmLeave, title,
    get skillMax() { return skillTime(p()); }, get dashMax() { return dashTime(p()); }
  };
}
