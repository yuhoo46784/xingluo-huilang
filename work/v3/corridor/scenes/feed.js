import { CHAPTERS, ROOMS } from '../logic/chapters.js';
import { ART, picture } from '../media.js';
import { C, REGION_COLOR, cover, image, sheet, label, rule, star, diamond, button } from '../paint.js';

// The primary action for leaving the portrait feed belongs to the host. A
// single local tap demonstrates one sword stroke, with no combo timing needed.
export function createScene() {
  let app = null, press = null, time = 0, strike = 0, visible = true, cached = null;
  let resources = [], painted = false;
  function layout() {
    const b = app?.box;
    if (!b) return null;
    if (cached?.box === b) return cached;
    const w = b.right - b.left, h = b.bottom - b.top, x = b.left + w / 2;
    const k = Math.min(w / 500, h / 785, 1.15);
    const lw = Math.min(w * .92, h * .53);
    const tw = Math.min(w * .66, 308 * k);
    const th = Math.min(h * .13, Math.max(82 * k, 43 / app.unit));
    const tap = { x: x - tw / 2, y: b.top + h * .755 - th / 2, w: tw, h: th };
    const foe = { x: x + 89 * k, y: b.top + h * .574, r: 80 * k };
    cached = { box: b, w, h, k, x, tap, foe, lw };
    return cached;
  }
  function hit(p, m) {
    const { tap, foe, box } = m;
    if (p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom) return false;
    return (p.x >= tap.x && p.x <= tap.x + tap.w && p.y >= tap.y && p.y <= tap.y + tap.h) ||
      Math.hypot(p.x - foe.x, p.y - foe.y) <= foe.r;
  }
  return {
    mount(host) {
      app = host;
      press = null; strike = 0; cached = null; painted = false;
      resources = [ART.relics, ART.cover, ART.logo, ART.hero, ART.foes].map(picture);
      for (const a of resources) a.promise.then(() => app?.invalidate());
    },
    unmount() { press = null; cached = null; app = null; },
    onLayout() { cached = null; press = null; },
    cancelPress() { press = null; },
    setVisible(v) { visible = v; },
    isReady() { return painted && resources.every(a => a.ready); },
    update(dt) {
      if (!visible) return false;
      time += dt;
      strike = Math.max(0, strike - dt);
      return true;
    },
    onPointer(type, p, e) {
      const m = layout();
      if (!m) return false;
      if (type === 'pointerdown') {
        if (press || !hit(p, m)) return false;
        press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false };
        app.invalidate();
        return true;
      }
      if (!press || press.id !== e.pointerId) return false;
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 18) press.moved = true;
      if (type === 'pointerup') {
        if (!press.moved && e.timeStamp - press.t <= 750 && hit(p, m)) {
          strike = .68;
          app.journey.previewScore++;
          app.progress.preview(app.journey.previewScore);
          app.vibrate();
        }
        press = null;
      }
      if (type === 'pointercancel') press = null;
      if (type !== 'pointermove' || press?.moved) app.invalidate();
      return true;
    },
    render(ctx) {
      if (!app) return;
      const W = app.W, H = app.H, m = layout();
      ctx.fillStyle = '#100d22'; ctx.fillRect(0, 0, W, H);
      cover(ctx, ART.cover, 0, 0, W, H, .5, .45);
      if (!m) return;
      const { x, k, h, lw, tap, foe, box, w } = m;
      const top = box.top, f = app.font;
      if (!image(ctx, ART.logo, x - lw / 2, top + .012 * h, lw, lw * 314 / 600)) {
        label(ctx, f, '星落回廊', x, top + h * .154, 60 * k, C.cream, 'center', 800);
      }
      const yy = top + h * .327;
      rule(ctx, x - 182 * k, yy, 68 * k, '#d7ae89');
      label(ctx, f, CHAPTERS[0], x, yy, 30 * k, '#fff0d6', 'center', 700);
      rule(ctx, x + 114 * k, yy, 68 * k, '#d7ae89');
      label(ctx, f, '沿红线找回失踪的领航员', x, top + h * .389, 24 * k, '#fff1db', 'center', 600, w * .94);

      const phase = 1 - strike / .68;
      const hitTime = Math.max(0, Math.sin(Math.PI * phase));
      const lift = hitTime * 9 * k, push = hitTime * 32 * k;
      const size = 214 * k, heroX = x - 87 * k + hitTime * 67 * k;
      const base = top + h * .645;
      ctx.fillStyle = 'rgba(17,12,39,.48)';
      ctx.fillRect(heroX - 56 * k, base - 4 * k, 112 * k, 8 * k);
      ctx.fillRect(foe.x - 49 * k + push, base - 4 * k, 98 * k, 8 * k);
      const idle = Math.floor(time * 6) % 6;
      const frame = strike > .14 ? Math.min(5, Math.floor(phase * 7.6)) : idle;
      ctx.imageSmoothingEnabled = false;
      sheet(ctx, ART.foes, foe.x - size / 2 + push, base - size * .81 - lift, size, size, (strike > .22 ? 5 : 0) * 128, 0, 128, 128, true);
      sheet(ctx, ART.hero, heroX - size / 2, base - size * .82, size, size,
        frame * 128, strike > .14 ? 3 * 128 : 0, 128, 128, false);
      ctx.imageSmoothingEnabled = true;
      if (strike > 0) {
        const alpha = Math.min(1, strike * 4);
        ctx.save(); ctx.globalAlpha = alpha;
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4, reach = (18 + 79 * phase) * k;
          star(ctx, foe.x + Math.cos(a) * reach, foe.y + Math.sin(a) * reach, (9 - 5 * phase) * k, '#ffdeb0');
        }
        label(ctx, f, '−27', foe.x + push, foe.y - (60 + phase * 54) * k, 32 * k, '#ffdf90', 'center', 800);
        ctx.restore();
      }
      button(ctx, f, tap, '点按斩击', 'gold', !!press && !press.moved, 'sword');
      const count = app.journey.previewScore, best = app.progress.best;
      if (count) label(ctx, f, '本次试斩  ' + count + '  次', x, top + h * .851,
        21 * k, '#f4d2a3', 'center', 550, w * .9);
      const trackW = Math.min(394 * k, w * .85), tx = x - trackW / 2, ty = top + h * .912;
      rule(ctx, tx, ty, trackW, '#9d8297');
      for (let i = 0; i < ROOMS.length; i++) {
        const px = tx + trackW * i / (ROOMS.length-1), boss = i % 5 === 4;
        diamond(ctx, px, ty, (boss ? 6.6 : 3.7) * k, i < best ? REGION_COLOR[Math.floor(i / 5)] : '#887590', boss ? 1.25 : 1);
      }
      label(ctx, f, '已通关  ' + best + ' / '+ROOMS.length, x, top + h * .964, 22 * k, C.cream, 'center', 600);
      painted = true;
    },
  };
}
