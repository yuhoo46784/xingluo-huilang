const images = Object.create(null);
export function assetURL(path) { return path; }

export function picture(path) {
  if (images[path]) return images[path];
  const image = new Image();
  const entry = { image, ready: false, ok: false };
  entry.promise = new Promise(resolve => {
    image.onload = () => {
      entry.ready = true;
      entry.ok = true;
      resolve(entry);
    };
    image.onerror = () => {
      entry.ready = true;
      delete images[path];
      console.warn('[画面] 素材加载失败', path);
      resolve(entry);
    };
  });
  images[path] = entry;
  image.src = assetURL(path);
  return entry;
}

export const ART = {
  relics:'assets/relics.png', logo: 'assets/insignia.png', cover: 'assets/waypoint.png', hero: 'assets/keeper.png',
  mage: 'detail/assets/mage.png', foes: 'assets/watchers.png', bridge: 'detail/assets/bridge.png',
  traveler: 'detail/assets/voyager.png', ribbons: 'detail/assets/ribbons.png',
  boss: 'detail/assets/warden.png', seraph: 'detail/assets/seraph.png', vista: 'detail/assets/panorama.png',
  worlds: ['detail/assets/world0.png', 'detail/assets/world1.png', 'detail/assets/world2.png']
};
