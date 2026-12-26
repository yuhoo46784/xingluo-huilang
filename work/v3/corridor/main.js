/// <reference path="./.dy/dy.d.ts" />
import { createProgress } from './logic/progress.js';
import { assetURL } from './media.js';
import { pointerToCanvasUV } from './pointer-coordinates.js';
import { createScene as createFeed } from './scenes/feed.js';

const ready = dy.deferFeedReady();
const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
const view = { dpr: 1, unit: 1, scale: 1, w: 720, h: 1560, cssW: 720, cssH: 1560 };
let wanted = 'feed', activeName = '', active = null, visible = false, box = null;
let fixed = null, font = 'sans-serif', fontReady = false, readyCalled = false;
let loading = false, loadFailed = false, detailModule = null, detailScene = null;
let frameId = null, last = 0, pressedRetry = null, vibrated = -1000;
let mediaAllowed = true;
const feed = createFeed();
const progress = createProgress(invalidate);
const journey = { previewScore: 0 };

function configureView() {
  const cssW = Math.max(1, window.innerWidth);
  const cssH = Math.max(1, window.innerHeight);
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const unit = wanted === 'feed' ? Math.min(cssW / 720, cssH / 1160) : Math.min(cssW / 760, cssH / 600);
  const changed = cssW !== view.cssW || cssH !== view.cssH || dpr !== view.dpr || unit !== view.unit;
  Object.assign(view, { cssW, cssH, dpr, unit, scale: dpr * unit, w: cssW / unit, h: cssH / unit });
  const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  return changed;
}
configureView();
const ctx = canvas.getContext('2d');

function fallback() {
  const w = view.w, h = view.h;
  return wanted === 'feed'
    ? { left: w * .075, top: h * .148, right: w * .803, bottom: h * .774 }
    : { left: w * .065, top: h * .10, right: w * .92, bottom: h * .915 };
}

function safeBox(snapshot) {
  const src = snapshot?.safeArea;
  if (!src) return fallback();
  const u = view.unit;
  const from = rect => ({ left: rect.left / u, top: rect.top / u, right: rect.right / u, bottom: rect.bottom / u });
  const inside = r => r.right > r.left && r.bottom > r.top;
  const fit = r => ({ left: Math.max(0, r.left), top: Math.max(0, r.top),
    right: Math.min(view.w, r.right), bottom: Math.min(view.h, r.bottom) });
  let candidates = [fit(from(src))].filter(inside);
  for (const rect of snapshot.avoidAreas || []) {
    const a = from(rect);
    candidates = candidates.flatMap(r => {
      const x = Math.max(r.left, a.left), y = Math.max(r.top, a.top);
      const right = Math.min(r.right, a.right), bottom = Math.min(r.bottom, a.bottom);
      if (right <= x || bottom <= y) return [r];
      return [{ ...r, right: x }, { ...r, left: right }, { ...r, bottom: y }, { ...r, top: bottom }];
    }).filter(inside);
  }
  return candidates.reduce((best, r) => {
    if ((r.right - r.left) * u < 150 || (r.bottom - r.top) * u < 120) return best;
    const score = (r.right - r.left) * (r.bottom - r.top);
    return !best || score > (best.right - best.left) * (best.bottom - best.top) ? r : best;
  }, null);
}

function layout(snapshot) {
  const changed = configureView();
  const next = safeBox(snapshot);
  const match = box === next || (box && next && box.left === next.left && box.top === next.top &&
    box.right === next.right && box.bottom === next.bottom);
  box = next;
  if (changed || !match) active?.onLayout?.();
  invalidate();
}

function apply(target) { target.setTransform(view.scale, 0, 0, view.scale, 0, 0); }

const app = {
  canvas, progress, journey, invalidate, apply,
  title: '星落回廊',
  get box() { return box; }, get W() { return view.w; }, get H() { return view.h; },
  get unit() { return view.unit; }, get font() { return font; },
  get readyFont() { return fontReady; }, get mediaAllowed() { return mediaAllowed; },
  vibrate() {
    const now = performance.now();
    if (now - vibrated < 95) return;
    vibrated = now;
    if (typeof dy.vibrateShort === 'function') dy.vibrateShort({});
  },
};

function loadDetail() {
  if (!detailModule) detailModule = import('./scenes/detail.js').catch(error => {
    detailModule = null;
    throw error;
  });
  return detailModule;
}

function mount(scene, name) {
  active?.unmount?.();
  active = scene;
  activeName = name;
  active.mount(app);
  active.setMedia?.(mediaAllowed);
  active.setVisible?.(visible);
  invalidate();
}

function changeScene(name) {
  if (wanted !== name) {
    loadFailed = false;
    active?.cancelPress?.();
    active?.setVisible?.(false);
  }
  wanted = name;
  fixed = dy.getSafeArea();
  layout(fixed);
  if (name === activeName) {
    active.setVisible?.(visible);
    return;
  }
  if (name === 'feed') {
    mount(feed, name);
    return;
  }
  if (detailScene) {
    mount(detailScene, name);
    return;
  }
  if (loading || loadFailed) return;
  loading = true;
  loadDetail().then(async mod => {
    await mod.prepareScene?.();
    detailScene = mod.createScene();
    if (wanted === 'detail') mount(detailScene, 'detail');
  }).catch(error => {
    console.warn('[回廊] 详情载入失败', error);
    loadFailed = true;
    invalidate();
  }).finally(() => { loading = false; });
}

function loadFont() {
  const fontPath = 'fonts/NotoSansSC-Subset.ttf';
  function use(family) {
    if (family) font = JSON.stringify(family) + ', sans-serif';
    fontReady = true;
    invalidate();
  }
  try {
    const native = typeof dy.loadFont === 'function' ? dy.loadFont(fontPath) : null;
    if (native) { use(native); return; }
    if (typeof FontFace === 'function' && document.fonts) {
      new FontFace('Corridor', 'url(' + assetURL(fontPath) + ')')
        .load().then(face => { document.fonts.add(face); use(face.family); }).catch(() => use(null));
    } else use(null);
  } catch (_) { use(null); }
}

const fontTimer = setTimeout(() => { fontReady = true; invalidate(); }, 1350);
loadFont();
if (fontReady) clearTimeout(fontTimer);

function retryBox() {
  const r = box || fallback();
  const left = (r.left + r.right) / 2 - 136, top = (r.top + r.bottom) / 2 + 22;
  return { left, top, right: left + 272, bottom: top + 78 };
}
const contains = (b, p) => b && p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom;

function drawLoading() {
  ctx.fillStyle = '#171126';
  ctx.fillRect(0, 0, view.w, view.h);
  const r = box || fallback(), mid = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f1d5a6';
  ctx.font = '31px ' + font;
  ctx.fillText(loadFailed ? '暂时无法进入回廊' : '正在点亮回廊…', mid, y - 20);
  if (loadFailed) {
    const b = retryBox();
    ctx.fillStyle = '#46304d';
    ctx.fillRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
    ctx.fillStyle = '#fff1d5';
    ctx.fillText('重试', mid, (b.top + b.bottom) / 2);
  }
}

function invalidate() {
  if (!visible || frameId !== null) return;
  last = performance.now();
  frameId = requestAnimationFrame(frame);
}

function frame(now) {
  frameId = null;
  if (!visible) return;
  const dt = Math.min(.075, Math.max(0, (now - last) / 1000));
  last = now;
  ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
  let animated = false;
  if (active && activeName === wanted) {
    animated = active.update?.(dt) === true;
    active.render(ctx);
    if (!readyCalled && box && fontReady && active.isReady?.() !== false) {
      readyCalled = true;
      ready();
      void progress.start();
      if (wanted === 'feed') setTimeout(() => {
        if (visible && wanted === 'feed') loadDetail().catch(() => {});
      }, 800);
    }
  } else drawLoading();
  if (animated && frameId === null) frameId = requestAnimationFrame(frame);
}

for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
  canvas.addEventListener(type, event => {
    if (!visible) return;
    if (event.pointerType === 'touch' && event.cancelable && type === 'pointerdown') event.preventDefault();
    const uv = pointerToCanvasUV(event, canvas);
    if (!uv) return;
    const p = { x: uv.x * view.w, y: uv.y * view.h };
    if (active && activeName === wanted) {
      const handled = active.onPointer?.(type, p, event) === true;
      if (handled && wanted === 'detail' && type === 'pointerdown') {
        // Pointer capture is optional in the native adapter. Browser touch input also has implicit capture.
        if (event.pointerType !== 'touch' && typeof canvas.setPointerCapture === 'function') {
          try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
        }
      }
      if (handled) invalidate();
    } else if (loadFailed && wanted === 'detail') {
      if (type === 'pointerdown') pressedRetry = contains(retryBox(), p) ? event.pointerId : null;
      if (type === 'pointerup' && pressedRetry === event.pointerId && contains(retryBox(), p)) {
        loadFailed = false;
        changeScene(wanted);
      }
      if (type === 'pointerup' || type === 'pointercancel') pressedRetry = null;
    }
  });
}

// A mouse can press the two buttons together. Pointer events alone do not
// deliver a second pointerdown while another button is already held.
for (const type of ['mousedown','mouseup']) {
  window.addEventListener(type,e=>{
    if (e.sourceCapabilities?.firesTouchEvents || (type==='mousedown' && e.target!==canvas)) return;
    const uv=pointerToCanvasUV(e,canvas);
    if(!visible || !uv)return;
    const p = { x: uv.x * view.w, y: uv.y * view.h };
    if(active?.onMouse?.(type,p,e)){
      e.preventDefault();invalidate();
    }
  });
}
for (const type of ['keydown', 'keyup']) {
  window.addEventListener(type, e => {
    if(type==='keydown' && e.target instanceof HTMLButtonElement && ['Enter','Space'].includes(e.code))return;
    if (visible && activeName === wanted && active?.onKey?.(type, e)) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      invalidate();
    }
  });
}
window.addEventListener('blur', () => { active?.focusLost?.(); active?.cancelPress?.(); invalidate(); });
window.addEventListener('resize', () => { fixed = dy.getSafeArea(); layout(fixed); });
dy.onSafeAreaChange(next => { fixed = next; layout(fixed); });
dy.setPreferredFramesPerSecond?.(60);
dy.onLifecycleChange(state => {
  visible = state.visible;
  if (!visible) {
    active?.cancelPress?.();
    active?.setVisible?.(false);
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    return;
  }
  if (state.type === 'show') void progress.start();
  changeScene(state.scene || 'feed');
  active?.setVisible?.(true);
  invalidate();
});

window.addEventListener('musicOn', () => { mediaAllowed = true; active?.setMedia?.(true); });
window.addEventListener('musicOff', () => { mediaAllowed = false; active?.setMedia?.(false); });

window.addEventListener('corridorhelp',()=>{active?.focusLost?.();active?.cancelPress?.();invalidate();});
