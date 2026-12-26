const path=require('node:path'), fs=require('node:fs'),assert=require('node:assert/strict'),url=require('node:url');
const { chromium } = require('playwright');
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const entry=url.pathToFileURL(path.resolve(process.argv[2]||'outputs/星落回廊-加强版.html')).href;
const out=__dirname;fs.mkdirSync(out,{recursive:true});
const delay=t=>new Promise(resolve=>setTimeout(resolve,t));
function observe(){
  const p=CanvasRenderingContext2D.prototype, saved=p.fillText, oldImage=p.drawImage;
  window.framesLog={n:0,text:[],images:[],errors:[]};
  let fresh=true;
  function present(ctx){
    const log=window.framesLog;
    if(fresh){fresh=false;log.n++;log.text=[];log.images=[];queueMicrotask(()=>fresh=true);}
    return log;
  }
  p.fillText=function(str,x,y,...rest){
    const r=saved.call(this,str,x,y,...rest), log=present(this),m=this.getTransform(),canvas=this.canvas;
    let u=(m.a*x+m.c*y+m.e)/canvas.width,v=(m.b*x+m.d*y+m.f)/canvas.height;
    const b=canvas.getBoundingClientRect();
    if(getComputedStyle(canvas).transform.startsWith("matrix(0, 1,"))[u,v]=[1-v,u]; log.text.push({t:String(str),x:b.left+u*b.width,y:b.top+v*b.height});
    return r;
  };
  p.drawImage=function(img,...args){
    const r=oldImage.call(this,img,...args),log=present(this),m=this.getTransform();
    if(args.length===8) {
      const [sx,sy,sw,sh,x,y,w,h]=args;
      const u=(m.a*(x+w/2)+m.c*(y+h/2)+m.e)/this.canvas.width;
      const v=(m.b*(x+w/2)+m.d*(y+h/2)+m.f)/this.canvas.height;
      log.images.push([img.naturalWidth,img.naturalHeight,sx,sy,u,v,m.a<0,Math.abs(m.a*w)/this.canvas.width,this.globalAlpha]);
    }
    return r;
  };
}
async function launch(){
  const browser=await chromium.launch({executablePath:chrome,headless:true});
  return browser;
}
async function setup(browser,w,h,touch=false,dpr=1) {
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,hasTouch:touch,isMobile:touch,offline:true});
  await ctx.addInitScript(observe);
  const page=await ctx.newPage(), errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text().slice(0,160));}});
  const read=()=>page.evaluate(()=>window.framesLog);
  async function find(regex,ms=5000) {
    const end=Date.now()+ms;
    while(Date.now()<end){
      const current=await read(),target=current.text.find(el=>regex.test(el.t));
      if(target)return target;
      await delay(55);
    }
    throw new Error('Missing '+regex+': '+JSON.stringify((await read()).text));
  }
  const tap=async(regex)=>{const target=await find(regex);if(touch)await page.touchscreen.tap(target.x,target.y);else await page.mouse.click(target.x,target.y);await delay(95);};
  const snap=async(name)=>await page.screenshot({path:path.join(out,name+'.png')});
  await page.goto(entry);await find(/^开始远征$/);await delay(450);
  return {page,ctx,errors,read,find,tap,snap};
}

// Real keys, mouse and canvas output only. No changes to game state or code.
const heroSprites = log=>log.images.filter(a=>a[0]===768 && a[1]===896);
const hero = log=>heroSprites(log).at(-1);
const has = (log,re)=>log.text.some(el=>re.test(el.t));

async function runCase(browser,id,w,h) {
 const touch=id!=='desktop';
 const {ctx,page,read,tap,find,snap,errors}=await setup(browser,w,h,touch,touch?2:1);
 const shot=name=>snap(id+'-'+name),k=page.keyboard;
 const session=touch?await ctx.newCDPSession(page):null;
 const controls={};
 let active=[];
 async function fingers(...names) {
   if(names.join()===active.join())return;
   if(active.length)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   active=[];
   for(const name of names) {
     active.push(name);
     const touchPoints=active.map((n,i)=>({id:i+1,x:controls[n].x,y:controls[n].y,radiusX:3,radiusY:3,force:.9}));
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
   }
 }
 async function expectFrame(test,activity,ms=3000) {
   const until=Date.now()+ms;
   while(Date.now()<until){
     const log=await read();
     if(test(log))return log;
     await delay(18);
   }
   const log=await read();
   throw Error('Failed '+activity+' '+JSON.stringify(hero(log))+' '+log.text.map(e=>e.t).join(','));
 }
 let dir='';
 async function combat(next,skill=false){
   if(touch){
     await fingers('斩击',...(next?[next==='a'?'左':'右']:[]),...(skill?['星陨']:[]));
   }else{
     if(dir!==next){if(dir)await k.up(dir);if(next)await k.down(next);}
     if(skill)await k.press('e');
   }
   dir=next;
 }
 try{
   await shot('title');
   if(touch)await tap(/^开始远征$/);else await k.press('Enter');
   await find(/熄灯码头/);
   const initial=hero(await expectFrame(l=>hero(l),'start'));
   if(touch)for(const n of ['左','右','斩击','星陨','跳跃','闪避'])controls[n]=await find(new RegExp('^'+n+'$'));
   if(touch)await tap(/^跳跃$/);else await k.press('Space');
   await expectFrame(l=>hero(l)?.[3]===256,'jump');
   const standing=l=>hero(l)?.[3]===0&&hero(l)[5]<initial[5]-.065;
   await expectFrame(standing,'platform landing');
   await delay(130);assert(standing(await read()),'platform stability');
   await shot('platform');
   if(touch)await fingers('右','闪避');else{await k.down('d');await k.press('Shift');}
   await expectFrame(l=>heroSprites(l).length>=3,'dash');
   await expectFrame(l=>hero(l)?.[4]>initial[4]+.1,'move right');
   if(touch)await fingers();else await k.up('d');
   console.log('PASS',id,'jump, landing, dash, move');
   if(!touch){await page.mouse.move(w*.5,h*.49);await page.mouse.down();}
   await combat('d');
   const rows=new Set();let special=false,combo=false,cast=false,simultaneous=false;
   let firstX,firstDir='',nextSkill=Date.now()+1100,deadline=Date.now()+50000;
   while(Date.now()<deadline){
     const log=await read(),player=hero(log);
     if(has(log,/选择一项强化|红线暂断/))break;
     if(player){
       const row=player[3]/128;
       rows.add(row);
       if(row===6 && !cast){cast=true;await shot('skill');}
       if(has(log,/连击/)&&!combo){combo=true;await shot('combo');}
       if(dir&&row>=3&&row<=5){
         if(firstDir===dir&&Math.abs(firstX-player[4])>.01)simultaneous=true;
         else if(firstDir!==dir){firstDir=dir;firstX=player[4];}
       } else firstDir='';
       const foes=log.images.filter(a=>a[0]===768&&a[1]===1280&&a[8]>.3);
       const target=foes.sort((a,b)=>Math.abs(a[4]-player[4])-Math.abs(b[4]-player[4]))[0];
       const dx=target?target[4]-player[4]:0;
       const next=target&&(Math.abs(dx)>.068||((dx<0)!==player[6]&&Math.abs(dx)>.02))?(dx<0?'a':'d'):'';
       const skill=!!target&&Date.now()>=nextSkill;
       if(skill)nextSkill=Date.now()+6200;
       if(skill&&!touch&&!special){
         await page.mouse.click(w*.5,h*.49,{button:'right'});special=true;
         await combat(next);
       }else await combat(next,skill);
     }
     await delay(65);
   }
   if(touch)await fingers();else {await page.mouse.up();if(dir)await k.up(dir);}
   await find(/选择一项强化/);await shot('reward');
   console.log(id,'rows',Array.from(rows),'combo',combo,'cast',cast,'moving attack',simultaneous);
   if(touch)await tap(/^补给商店$/);else await k.press('b');
   await find(/^月光盾$/);await shot('shop');
   if(touch)await tap(/^月光盾$/);
   else {await k.press('ArrowRight'); await k.press('Enter');}
   await find(/已购买/);await shot('bought');
   if(touch)await tap(/^返回强化$/);else await k.press('Escape');
   await find(/选择一项强化/);
   await tap(/^(流星刃|风之羽|弧光|第三声钟|破晓)$/);
   await find(/回音长阶/);await find(/\+\s*25/);await shot('second');
   if(!touch){
     await k.down('j');dir='';
     let seen=false;
     const until=Date.now()+33000;
     while(Date.now()<until){
       const log=await read(),player=hero(log);
       if(log.images.some(x=>x[0]===768&&x[1]===128&&x[8]>.85)){
         if(dir)await k.up(dir);
         await k.up('j');await shot('mage');
         await delay(1750);await shot('orbs');seen=true;break;
       }
       if(player){
         const foes=log.images.filter(x=>x[0]===768&&x[1]===1280&&x[8]>.25);
         const target=foes.sort((a,b)=>Math.abs(a[4]-player[4])-Math.abs(b[4]-player[4]))[0];
         const dx=target?target[4]-player[4]:0;
         await combat(target&&(Math.abs(dx)>.064||((dx<0)!==player[6]&&Math.abs(dx)>.02))?(dx<0?'a':'d'):'',!!target);
       }
       await delay(90);
     }
     assert.ok(seen,'new mage sprite appears in stage two');
     await k.press('h'); await delay(180);
     assert.equal(await page.locator('#keys').isVisible(),true);
     await k.press('Escape');await delay(65);
     assert.equal(await page.locator('#keys').isVisible(),false);
   } else {
     await page.setViewportSize({width:h,height:w}); await delay(300);
     await tap(/^暂停$/);
   }
   await find(/^退出关卡$/);await shot('pause');
   await tap(/^退出关卡$/);await tap(/^确认退出$/);await find(/^开始远征$/);
   assert.deepEqual(errors,[]);
   assert([3,4,5,6].every(x=>rows.has(x)),'attack sequence and skill');
   assert(combo,'combo');assert(simultaneous,'movement and attack');
   console.log('PASS',id,'combo, skill, shop, shield, stage 2, exit');
 }catch(e){await shot('failed').catch(()=>{});console.error('FAIL',id,e.stack);process.exitCode=1;}
 finally{await ctx.close();}
}
(async()=>{
 const browser=await launch();
 try{
   const cases=[['desktop',1280,720],['landscape',844,390],['portrait',390,844]];
   for(const row of cases)if(!process.env.QA_CASE||process.env.QA_CASE===row[0])await runCase(browser,...row);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
