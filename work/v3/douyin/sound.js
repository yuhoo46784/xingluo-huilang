import { assetURL } from './media.js';

// All synthesis, mixing and mastering is done offline in work/build/music.py.
// Entries are [file, gain, minimum interval in ms]. Multiple hits on one frame
// share a voice, so a group of enemies cannot overload a phone's audio mixer.
const CUES = {
  start:    ['depart', .40, 200],
  swing:    ['slice', .26, 90],
  hit:      ['cut', .55, 80],
  heavy:    ['cleave', .61, 100],
  combo:    ['chime', .31, 450],
  orb:      ['bolt', .34, 150],
  shop:     ['pick', .40, 110],
  hurt:     ['hurt', .43, 135],
  jump:     ['jump', .29, 160],
  dash:     ['dash', .41, 100],
  rush:     ['dash', .26, 120],
  skill:    ['nova', .48, 250],
  arrow:    ['bolt', .26, 105],
  warning:  ['alert', .36, 310],
  phase:    ['alert', .39, 220],
  impact:   ['rumble', .30, 135],
  slam:     ['rumble', .47, 200],
  bossDown: ['rumble', .49, 100],
  wave:     ['pick', .19, 280],
  choose:   ['pick', .38, 95],
  clear:    ['chime', .43, 350],
  revive:   ['chime', .45, 200],
  victory:  ['home', .46, 480],
  fail:     ['lost', .40, 480],
};

export function createSound() {
  let enabled = true, unlocked = false, disposed = false, score = null;
  const voices = [];
  function open(name, volume, looping) {
    if (typeof dy.createInnerAudioContext !== 'function') return null;
    let player = null;
    try {
      player = dy.createInnerAudioContext();
      player.loop = looping;
      player.autoplay = false;
      player.volume = volume;
      player.src = assetURL('detail/audio/' + name + '.mp3');
      return player;
    } catch (_) {
      if (player) release(player);
      return null;
    }
  }
  function release(player) {
    try { player.destroy(); } catch (_) {}
  }
  function music() {
    if (disposed || !enabled || !unlocked) return;
    if (!score) score = open('thread', .235, true);
    if (score) {
      try { score.play(); } catch (_) { release(score); score = null; }
    }
  }
  function enable(value) {
    if (disposed || !!value === enabled) return;
    enabled = !!value;
    if (enabled) { music(); return; }
    if (score) {
      try { score.pause(); } catch (_) { release(score); score = null; }
    }
    for (const v of voices) {
      try { v.player.stop(); } catch (_) {}
    }
  }
  function unlock() {
    if (disposed || !enabled) return;
    if (unlocked && score) return;
    unlocked = true;
    music();
  }
  function signal(event) {
    if (disposed || !enabled || !unlocked || !CUES[event]) return;
    const [name, gain, interval] = CUES[event];
    const now = performance.now();
    let index = voices.findIndex(v => v.name === name);
    let voice;
    if (index >= 0) {
      voice = voices[index];
      if (now - voice.at < interval) return;
      voices.splice(index, 1);
      try { voice.player.stop(); } catch (_) {}
    } else {
      // Keep at most five effects and one music stream alive. Reuse the most
      // frequently played effects, and evict the least recently used one.
      if (voices.length >= 5) release(voices.shift().player);
      const player = open(name, gain, false);
      if (!player) return;
      voice = { name, player };
    }
    try {
      voice.player.volume = gain;
      voice.player.play();
      voice.at = now;
      voices.push(voice);
    } catch (_) { release(voice.player); }
  }
  function dispose() {
    disposed = true;
    if (score) release(score);
    score = null;
    for (const voice of voices) release(voice.player);
    voices.length = 0;
  }
  return { enable, unlock, signal, dispose };
}
