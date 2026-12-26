import { ROOMS } from '../logic/chapters.js';
import { createCombat, STEP } from '../logic/combat.js';
import { ART, picture } from '../media.js';
import { createSound } from '../sound.js';
import { inside } from '../paint.js';
import { arenaLayout, battle } from './arena.js';
import { menuLayout, drawMenu } from './menus.js';

let prepared = false;
export async function prepareScene() {
  const keys = [ART.relics, ART.vista, ART.traveler, ART.ribbons, ART.logo, ART.hero, ART.foes,
    ART.bridge, ART.boss, ART.seraph, ART.mage, ...ART.worlds];
  const loaded = await Promise.all(keys.map(k => picture(k).promise));
  if (loaded.some(img => !img.ok)) throw new Error('画面未能完整载入');
  prepared = true;
}

const KEYS = { KeyA:'left', ArrowLeft:'left', KeyD:'right', ArrowRight:'right',
  KeyJ:'attack', Space:'jump', KeyK:'jump', KeyW:'jump', ArrowUp:'jump',
  KeyL:'dash', ShiftLeft:'dash', ShiftRight:'dash', KeyE:'skill', MouseLeft:'attack', MouseRight:'skill' };

export function createScene() {
  let app, a, m, audio, game, page=0, visible=false, media=true, desktop=false;
  let accumulator=0, t=0, pausedAuto=false, hover='';
  const touches=new Map(), keys=new Set(), buffers={};
  const state=()=>game.state;
  const held=key=>{
    if(hover===key && state().phase!=='fight') return true;
    for(const code of keys) if(KEYS[code]===key)return true;
    for(const p of touches.values()) if(p.name===key && !p.cancelled)return true;
    return false;
  };
  function reset() {
    touches.clear(); keys.clear(); accumulator=0;
    hover='';
    if(app?.canvas?.style) app.canvas.style.cursor='default';
    for(const key in buffers) buffers[key]=0;
  }
  function layout() {
    reset();
    if(!app?.box){a=null; m=null; return;}
    a=arenaLayout(app); m=menuLayout(a);
  }
  function suspend() {
    reset();
    if(game && state().phase==='fight') { game.pause(); pausedAuto=true; }
    audio?.enable(false);
  }
  function signal(name) {
    if (name==='hurt' || name==='bossDown' || name==='choose' || name==='heavy' || name==='shop') app?.vibrate();
    audio?.signal(name);
  }
  function unlock() {
    if(!audio)return;
    audio.enable(media && visible);
    audio.unlock();
  }
  function command(name) {
    if(!name)return false;
    const s=state();
    if (name==='pause') {
      if(!game.pause()) return false;
      pausedAuto=false;
      audio.enable(false);
    } else if (name==='resume') {
      game.resume(); pausedAuto=false;
      audio.enable(visible && media);
      if(visible&&media)audio.unlock();
    } else if (name==='leave') {
      if(s.phase==='pause')game.confirmLeave();
      else if(s.phase==='leave'){game.title(); page=0; pausedAuto=false;}
    } else if (name==='start'||name==='again') { page=0; game.start(); }
    else if (name==='quit') { game.title(); page=0; }
    else if (name==='log') page=Math.max(1,app.progress.best);
    else if (name==='back')page=0;
    else if (name==='next')page=page%ROOMS.length+1;
    else if (name==='prev')page=(page+ROOMS.length-2)%ROOMS.length+1;
    else if (name.startsWith('page'))page=Number(name.slice(4));
    else if (name==='shop') game.openShop();
    else if (name==='closeShop') game.closeShop();
    else if (name.startsWith('buy')) game.purchase(Number(name.slice(3)));
    else if (name.startsWith('pick'))game.choose(Number(name.slice(4)));
    else return false;
    reset(); app.invalidate(); return true;
  }
  function locate(p) {
    if(!a||!m)return '';
    const b=a.b;
    if(p.x<b.left||p.x>b.right||p.y<b.top||p.y>b.bottom)return '';
    const phase=state().phase;
    if(page) {
      for(const key of ['back','prev','next']) if(inside(m[key],p))return key;
      const index=m.pages.findIndex(r=>inside(r,p));
      return index<0?'':'page'+(index+1);
    }
    if(phase==='shop') {
      if(inside(m.closeShop,p))return 'closeShop';
      const index=m.cards.findIndex(r=>inside(r,p));
      return index<0?'':'buy'+index;
    }
    if(phase==='fight'||phase==='reward') {
      if(inside(a.pause,p))return 'pause';
      if(phase==='reward') {
        if(inside(m.shop,p))return 'shop';
        const index=m.cards.findIndex(r=>inside(r,p));
        return index<0?'':'pick'+index;
      }
      for(const d of Object.values(a.controls)) {
        if(Math.hypot(d.x-p.x,d.y-p.y)<d.r*1.14)return d.key;
      }
      return '';
    }
    const buttons=phase==='title'?['start','log']:phase==='pause'||phase==='leave'?['resume','leave']:['again','quit'];
    for(const key of buttons)if(inside(m[key],p))return key;
    return '';
  }
  function queue(name) {
    if(name==='skill') buffers.skill=Math.max(.28, state().intro+.08);
    else if(name==='attack'||name==='jump'||name==='dash') buffers[name]=.14;
  }
  function mouseButton(type, p, event) {
    const code=event.button===0?'MouseLeft':event.button===2?'MouseRight':'';
    if(!code) return false;
    if(type==='mouseup') return keys.delete(code);
    if(state().phase!=='fight' || !visible || page || locate(p)==='pause')return false;
    if(code==='MouseLeft' && locate(p))return false;
    unlock();
    keys.add(code);
    queue(KEYS[code]);
    return true;
  }
  function pointer(type,p,e) {
    if(e.pointerType==='mouse' && type==='pointerdown' && e.button!==0) return false;
    if(e.pointerType==='mouse' && type==='pointermove'){
      const target=locate(p);
      if(target!==hover) {
        hover=target;
        if(app.canvas?.style)app.canvas.style.cursor=hover?'pointer':'default';
        if(state().phase==='shop' && target.startsWith('buy')) state().selected=Number(target.slice(3));
        if(state().phase==='reward' && target.startsWith('pick')) state().selected=Number(target.slice(4));
        app.invalidate();
      }
    }
    const id=e.pointerId??1;
    if(type==='pointerdown') {
      const name=locate(p);
      if(!name)return false;
      if(e.pointerType==='touch')desktop=false;
      if(state().phase!=='pause'&&state().phase!=='leave')unlock();
      const control=state().phase==='fight'&&name!=='pause';
      touches.set(id,{name, control, cancelled:false});
      if(control) queue(name);
      app.invalidate();
      return true;
    }
    const down=touches.get(id);
    if(!down)return false;
    if(type==='pointermove') {
      if(down.control && (down.name==='left'||down.name==='right')) {
        const to=locate(p);
        if(to==='left'||to==='right'){down.name=to; down.cancelled=false;}
        else down.cancelled=true;
      } else if(!down.control) down.cancelled=locate(p)!==down.name;
      return true;
    }
    touches.delete(id);
    if(type==='pointerup'&&!down.control&&!down.cancelled&&locate(p)===down.name)command(down.name);
    app.invalidate(); return true;
  }
  function keyInput(type,e) {
    const code=e.code||e.key;
    if(!code)return false;
    if(type==='keyup'){const used=keys.delete(code);return used||!!KEYS[code];}
    if(e.ctrlKey||e.altKey||e.metaKey)return false;
    if(e.repeat||keys.has(code))return !!KEYS[code];
    const phase=state().phase;
    desktop=true;
    if(!['pause','leave'].includes(phase)) unlock();
    if(page) {
      if(code==='ArrowLeft'||code==='KeyA')return command('prev');
      if(code==='ArrowRight'||code==='KeyD')return command('next');
      if(code==='Escape'||code==='Enter')return command('back');
      return false;
    }
    if(phase==='shop' && (code==='Escape'||code==='KeyB'||code==='Backspace'))return command('closeShop');
    if(phase==='reward' && code==='KeyB')return command('shop');
    if(code==='Escape'||code==='KeyP') {
      if(phase==='pause'||phase==='leave')return command('resume');
      if(phase==='fight'||phase==='reward')return command('pause');
      if(phase==='victory'||phase==='defeat')return command('quit');
      return false;
    }
    if(phase==='title') {
      if(code==='Enter'||code==='Space')return command('start');
      if(code==='KeyB')return command('log');
    }
    if(phase==='pause'||phase==='leave') {
      if(code==='Enter')return command('resume');
      if(code==='KeyQ')return command('leave');
    }
    if(phase==='reward'||phase==='shop') {
      const s=state();
      const action=phase==='shop'?'buy':'pick';
      if(/^(Digit|Numpad)[123]$/.test(code))return command(action+(Number(code.slice(-1))-1));
      if(code==='ArrowLeft'||code==='KeyA'||code==='ArrowRight'||code==='KeyD'){
        hover='';
        s.selected=(s.selected+(code==='KeyA'||code==='ArrowLeft'?2:1))%3;
        app.invalidate();return true;
      }
      if(code==='Enter'||code==='NumpadEnter')return command(action+s.selected);
    }
    if((phase==='defeat'||phase==='victory')&&code==='Enter')return command('again');
    if(phase==='fight'&&KEYS[code]) { keys.add(code); queue(KEYS[code]); return true; }
    return false;
  }
  function update(dt) {
    if(!app||!visible||!a)return false;
    t+=dt;
    const s=state();
    if(s.phase==='fight') {
      accumulator+=dt;
      while(accumulator>=STEP&&s.phase==='fight') {
        const q=s.hero;
        const move=Number(held('right'))-Number(held('left'));
        const attack=held('attack')||buffers.attack>0;
        const jump=buffers.jump>0&&(q.y<.5||!!q.platform)&&q.stun<=0;
        const dash=buffers.dash>0&&q.dashCD<=STEP&&q.stun<=0;
        const skill=buffers.skill>0&&q.skillCD<=STEP&&q.stun<=0&&s.intro<=STEP;
        const swing=q.slashCD;
        const advanced=game.tick(STEP,{move,attack,jump,dash,skill});
        accumulator-=STEP;
        if(advanced===false)continue;
        if(jump&&q.vy>0)buffers.jump=0;
        if(dash&&q.dashCD>0)buffers.dash=0;
        if(skill&&q.skillCD>0)buffers.skill=0;
        if(q.slashCD>swing)buffers.attack=0;
        for(const key in buffers)buffers[key]=Math.max(0,buffers[key]-STEP);
      }
      if(s.phase!=='fight'){reset();s.selected=0;}
    }
    return s.phase==='fight'||(s.phase==='title'&&!page);
  }
  return {
    mount(host) {
      app=host; visible=true; media=app.mediaAllowed;
      desktop=app.desktop===true;
      audio=createSound();
      if(!game)game=createCombat({cleared:(n,time)=>app.progress.clear(n,time),signal});
      layout();
    },
    unmount() {
      suspend();
      visible=false; audio?.dispose(); audio=null;
      app=null; a=null; m=null;
    },
    onLayout:layout,
    setVisible(value) {
      visible=value;
      if(!value)suspend();
      else if(!pausedAuto&&state().phase!=='pause'&&state().phase!=='leave')audio?.enable(media);
    },
    setMedia(value) {
      media=value;
      audio?.enable(visible&&media&&state().phase!=='pause'&&state().phase!=='leave');
      if(value&&visible&&state().phase==='fight')audio?.unlock();
    },
    cancelPress:reset, focusLost:suspend, onPointer:pointer, onMouse:mouseButton, onKey:keyInput,
    isReady:()=>!!a&&prepared,
    update,
    render(c) {
      if(!a||!app) return;
      if(state().phase==='fight')battle(c,app,game,a,t,held);
      else drawMenu(c,app,state(),a,m,t,page,held,desktop);
    }
  };
}
