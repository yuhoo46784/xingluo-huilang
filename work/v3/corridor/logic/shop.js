export const GOODS = [
  { name: '星露瓶', desc: '立即回复 28 点生命', cost: 20, step: 4, icon: 'drop' },
  { name: '月光盾', desc: '下一关获得 25 点护盾', cost: 24, step: 6, icon: 'shield' },
  { name: '焰心石', desc: '下一关伤害 +25%', cost: 32, step: 8, icon: 'meteor' }
];
export const price = (s,i) => GOODS[i].cost + GOODS[i].step*s.room.chapter;
export function status(s,i) {
  if (s.stock[i]) return '已购买';
  if (i===0 && s.hero.hp>=s.hero.maxHp) return '生命已满';
  if (s.coins<price(s,i)) return '星币不足';
  return '';
}
export function buy(s,i) {
  if (s.phase !== 'shop' || !Number.isInteger(i) || !GOODS[i] || status(s,i)) return false;
  s.coins -= price(s,i);
  s.stock[i] = true;
  if(i===0) s.hero.hp = Math.min(s.hero.maxHp,s.hero.hp+28);
  if(i===1) s.nextShield = 25;
  if(i===2) s.nextPower = .25;
  return true;
}
