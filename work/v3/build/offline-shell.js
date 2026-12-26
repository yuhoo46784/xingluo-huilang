(() => {
  let memory = null, muted = false;
  const callbacks = [];
  const button=document.getElementById('mute');
  const key='starfall-corridor.runlog.v1';
  const touch=window.corridorTouch=navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches;
  const root=document.documentElement;
  root.classList.toggle('touch',touch);
  const size=()=>touch ? {
    width:Math.max(innerWidth,innerHeight),height:Math.min(innerWidth,innerHeight),rotated:innerHeight>innerWidth
  } : ({
    width:Math.round(Math.min(innerWidth,innerHeight*2.1)),height:Math.round(Math.min(innerHeight,innerWidth*.75)),rotated:false
  });
  window.corridorBox=size;
  const safe=()=>{
    const {width:w,height:h,rotated}=size();
    if(touch){
      root.classList.toggle('rotated',rotated);
      root.style.setProperty('--game-w',w+'px');
      root.style.setProperty('--game-h',h+'px');
      const css=getComputedStyle(document.body);
      const [top,right,bottom,left]=['Top','Right','Bottom','Left'].map(edge=>parseFloat(css['padding'+edge])||0);
      const ax=rotated?top:left, ay=rotated?right:top;
      const bx=rotated?bottom:right, by=rotated?left:bottom;
      return {safeArea:{
        left:Math.max(ax+6, w*.04),top:Math.max(ay+5,h*.036),
        right:w-Math.max(bx+40,w*.04),bottom:h-Math.max(by+4,h*.047)
      },avoidAreas:[]};
    }
    const gapX=Math.min(64,Math.max(40,w*.044)), gapY=Math.min(28,h*.048);
    return {safeArea:{left:gapX,top:gapY,right:w-gapX,bottom:h-gapY},avoidAreas:[]};
  };
  const expand=document.getElementById('full'), guide=document.getElementById('guide'), overlay=document.getElementById('keys');
  if(!document.documentElement.requestFullscreen)expand.hidden=true;
  window.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
  window.addEventListener('touchmove',e=>{if(e.target.tagName==='CANVAS') e.preventDefault();},{passive:false});
  function toggleHelp(){
    if(overlay.open){overlay.close();return;}
    window.dispatchEvent(new Event('corridorhelp'));
    overlay.showModal();
  }
  overlay.addEventListener('close',()=>{guide.blur();document.activeElement?.blur?.();});
  guide.addEventListener('click',()=>{guide.blur();toggleHelp();});
  document.getElementById('close').addEventListener('click',()=>overlay.close());
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{expand.title='请按 F11 切换全屏';}
    expand.blur();
  }
  expand.addEventListener('click',fullscreen);
  document.addEventListener('fullscreenchange',()=>{
    expand.setAttribute('aria-pressed',String(!!document.fullscreenElement));
    expand.title=document.fullscreenElement?'退出全屏（F）':'全屏（F）';
    expand.setAttribute('aria-label',expand.title);
  });
  window.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.altKey||event.metaKey)return;
    if(event.code==='KeyH'||event.code==='KeyF'&&!overlay.open){
      event.stopImmediatePropagation();event.preventDefault();
      if(!event.repeat)event.code==='KeyH'?toggleHelp():fullscreen();
    } else if(overlay.open){
      event.stopImmediatePropagation();
      if(event.code==='Escape'){event.preventDefault();overlay.close();}
    }
  },true);
  function audio() {
    const a=new Audio();
    a.preload='auto';a.playsInline=true;
    return {
      set src(v){a.src=v;},get src(){return a.src;},
      set loop(v){a.loop=v;},set volume(v){a.volume=v;},set autoplay(v){a.autoplay=v;},
      play(){const p=a.play();if(p)p.catch(()=>{});},
      pause(){a.pause();}, stop(){a.pause();a.currentTime=0;},
      destroy(){a.pause();a.removeAttribute('src');a.load();}
    };
  }
  function showMute() {
    button.setAttribute('aria-pressed',String(muted));
    button.setAttribute('aria-label',muted?'开启声音':'静音');
    window.dispatchEvent(new Event(muted?'musicOff':'musicOn'));
  }
  button.addEventListener('click',()=>{muted=!muted;showMute();button.blur();});
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){muted=!muted;showMute();}
  });
  window.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('visibilitychange',()=>{
    callbacks.forEach(fn=>fn({type:document.hidden?'hide':'show',visible:!document.hidden,scene:'detail'}));
  });
  window.dy={
    deferFeedReady:()=>()=>{},
    getSafeArea:safe, onSafeAreaChange:fn=>{window.addEventListener('resize',()=>fn(safe()));},
    onLifecycleChange(fn){callbacks.push(fn);fn({type:'init',visible:!document.hidden,scene:'detail'});},
    createInnerAudioContext:audio,
    async loadArchive(){
      let archive=memory;
      try{archive=localStorage.getItem(key)||memory;}catch(_){}
      return {ok:true,exist:archive!==null,archive};
    },
    async saveArchive(data) {memory=data;try{localStorage.setItem(key,data);}catch(_){}return {ok:true};},
    vibrateShort(){if(navigator.vibrate&&navigator.userActivation?.isActive)navigator.vibrate(11);}
  };
})();
