import { picture, ART } from './media.js';

export const C = { ink: '#100e22', cream: '#fff0d0', gold: '#e8ae6b', quiet: '#c0b8d5',
  faint: '#9d91b7', red: '#f48c84', mint: '#9be0d8', stroke: '#7c6589' };
export const SCHOOL_COLOR = ['#ffcb85', '#b9afff', '#85ded5'];
export const REGION_COLOR = ['#ffd198', '#a6f1f4', '#ffb1a4','#f6b1eb','#92cfff','#ffdb82'];
export const inside = (r, p) => r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
export const rect = (x, y, w, h) => ({ x, y, w, h });
export const width = b => b.right - b.left;
export const height = b => b.bottom - b.top;
export const mid = b => (b.left + b.right) / 2;
export const minmax = (n, a, b) => Math.max(a, Math.min(b, n));

export function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

export function plate(ctx, r, fill, outline, bevel = 11, line = 1.2) {
  const { x, y, w, h } = r, d = Math.max(0, Math.min(bevel, w * .26, h * .27));
  poly(ctx, [[x + d, y], [x + w - d, y], [x + w, y + d], [x + w, y + h - d],
    [x + w - d, y + h], [x + d, y + h], [x, y + h - d], [x, y + d]]);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = line; ctx.stroke(); }
}

export function label(ctx, font, text, x, y, size = 24, color = C.cream, align = 'left', weight = 500, max) {
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (max != null) ctx.fillText(String(text), x, y, max);
  else ctx.fillText(String(text), x, y);
}

export function wrapped(ctx, font, text, x, y, max, size, gap, color = C.cream, align = 'left', lineMax = 4) {
  ctx.font = '500 ' + size + 'px ' + font;
  const rows = [];
  let row = '';
  for (const c of text) {
    if (row && ctx.measureText(row + c).width > max) { rows.push(row); row = ''; }
    row += c;
  }
  if (row) rows.push(row);
  if (rows.length === 2 && rows[1].length <= 3) {
    const halves = text.split('，');
    if (halves.length === 2 && halves.every(v => ctx.measureText(v).width <= max)) {
      rows[0] = halves[0];
      rows[1] = halves[1];
    } else {
      let split = Math.ceil(text.length * .5);
      while (split < text.length - 1 && /[0-9.%]/.test(text[split])) split++;
      if (ctx.measureText(text.slice(0,split)).width <= max &&
          ctx.measureText(text.slice(split)).width <= max) {
        rows[0] = text.slice(0,split); rows[1] = text.slice(split);
      }
    }
  }
  for (let i = 0; i < Math.min(rows.length, lineMax); i++) {
    label(ctx, font, rows[i], x, y + i * gap, size, color, align, 500, max);
  }
  return rows.length;
}

export function line(ctx, x1, y1, x2, y2, fill, weight = 1) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = fill; ctx.lineWidth = weight; ctx.stroke();
}

export function diamond(ctx, x, y, r, color, tall = 1) {
  poly(ctx, [[x, y - r * tall], [x + r, y], [x, y + r * tall], [x - r, y]]);
  ctx.fillStyle = color; ctx.fill();
}

export function star(ctx, x, y, r, color) {
  const d = .21 * r;
  poly(ctx, [[x, y - r], [x + d, y - d], [x + r * .8, y], [x + d, y + d], [x, y + r],
    [x - d, y + d], [x - r * .8, y], [x - d, y - d]]);
  ctx.fillStyle = color; ctx.fill();
}

export function rule(ctx, x, y, w, tint = C.gold) {
  line(ctx, x + 5, y, x + w - 5, y, tint, 1);
  diamond(ctx, x, y, 4, tint);
  diamond(ctx, x + w, y, 4, tint);
}

export function cover(ctx, key, x, y, w, h, ax = .5, ay = .5) {
  const a = picture(key), img = a.image;
  if (!a.ok || !img.width || !(w > 0 && h > 0)) return false;
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale, sh = h / scale;
  ctx.drawImage(img, (img.width - sw) * ax, (img.height - sh) * ay, sw, sh, x, y, w, h);
  return true;
}

export function image(ctx, key, x, y, w, h) {
  const a = picture(key);
  if (a.ok) ctx.drawImage(a.image, x, y, w, h);
  return a.ok;
}

export function sheet(ctx, key, x, y, w, h, sx, sy, sw, sh, flip = false) {
  const a = picture(key);
  if (!a.ok) return false;
  if (flip) {
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(a.image, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();
  } else ctx.drawImage(a.image, sx, sy, sw, sh, x, y, w, h);
  return true;
}

export function fade(ctx, x, y, w, h, stops, horizontal = false) {
  const g = ctx.createLinearGradient(x, y, x + (horizontal ? w : 0), y + (horizontal ? 0 : h));
  for (const [pos, color] of stops) g.addColorStop(pos, color);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

const relics = {"sword": 0, "left": 1, "right": 2, "up": 3, "dash": 4, "meteor": 5, "wind": 6, "arc": 7, "bell": 8, "bolt": 9, "time": 10, "echo": 11, "diamond": 12, "wave": 13, "heart": 14, "shield": 15, "drop": 16, "wing": 17, "light": 18, "pause": 19, "book": 20, "play": 21, "exit": 22, "retry": 23, "home": 24};
export function icon(ctx,name,x,y,s=24) {
  const i = relics[name];
  if (i === undefined) return;
  sheet(ctx,ART.relics,x-s/2,y-s/2,s,s,(i%5)*40,Math.floor(i/5)*40,40,40);
}

export function cap(c,f,text,x,y,h,pressed=false,tint='#f6d291'){
  const w=(text.length===1?1.21:.7+text.length*.397)*h;
  plate(c,rect(x-w/2,y-h/2+2,w,h),'#09071b',null,4);
  plate(c,rect(x-w/2,y-h/2,w,h),pressed?tint:'#211931',tint,4,1.3);
  label(c,f,text,x,y-.35,h*.655,pressed?'#20142e':tint,'center',680,w-4);
}
export function button(ctx, font, r, text, mode = 'quiet', held = false, name = '') {
  const primary = mode === 'gold';
  const danger = mode === 'danger';
  const edge = danger ? '#ce867f' : primary ? '#ffdb9e' : '#897398';
  const fill = held ? (primary ? '#ffd593' : '#56415d') : (primary ? '#e8ad66' : danger ? '#45283c' : '#241d38');
  const color = primary ? '#23162a' : C.cream;
  plate(ctx, r, fill, edge, 11, primary ? 2 : 1.25);
  const center = r.x + r.w / 2;
  const size=Math.min(25, (r.w-18)/(text.length+(name?1.7:0)));
  const pad=name ? 1.68*size : 0;
  if(name) icon(ctx,name,center-(text.length*.5+.14)*size,r.y+r.h*.5,1.42*size);
  label(ctx,font,text,center+pad/2,r.y+r.h*.5,size,color,'center',720,r.w-pad-14);
}

export function dial(ctx, x, y, r, fill, stroke, progress = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.284);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
  if (progress < 1) {
    ctx.beginPath();
    ctx.arc(x, y, r - 3.5, -Math.PI / 2, -Math.PI / 2 + Math.max(0, progress) * Math.PI * 2);
    ctx.strokeStyle = '#f2cf94'; ctx.lineWidth = 3; ctx.stroke();
  }
}
