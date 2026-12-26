// 32 x 32 inventory sprites. Dots are transparent.
const colors = {
  K: '#210f2a', D: '#4d2241', V: '#602053', P: '#a4194d', R: '#ed2049',
  C: '#ff4b65', L: '#ffa3aa', O: '#ff7427', F: '#ffaa32', H: '#ffe26d',
  Y: '#fff6b8', W: '#fffefb', A: '#a44e35', N: '#233573', T: '#2466a6',
  J: '#18a4ca', E: '#39e9e6', U: '#a1fff0', I: '#c6deff', S: '#8e77c7'
};
const sprites = {
  drop: [
    '................................',
    '...........KKKKKKKKKK...........',
    '..........KHYYHHHHHHAK..........',
    '..........KFYYFFFFAAAK..........',
    '..........KFFFFFOFAAAK..........',
    '......Y..KKKKKKKKKKKKKK...U.....',
    '.....YYY.KHWWWHHHHHHHAK..UUU....',
    '......Y..KFWWWFFFFFFAAK.UUUUU...',
    '.........KAAAAAAAAAFAAK..UUU....',
    '.........KKKKKKKKKKKKKK...U.....',
    '..........KWWYYYYYYYYYK.........',
    '......KKKKYWWYYYYYYYYYKKKK......',
    '..KKKKWWWWYWWPPPPPPYYYYYYIKKKK..',
    '.KWWWWWWYYYPPPPPPPLLLYYYYYYYYIK.',
    '.KIWWWYYPLLLLPPPLLLLCCCCYIIIIIK.',
    '.KIWPCLLLLLLLLLLHLCCCCCCCCRPIIK.',
    '..KIIPCLLLCCCLLLHCCCCCCCRRPIIK..',
    '...KSIPCCCCCCCCCWRRRRYRRRPIIK...',
    '....KSICCCCCCRRWWWRRRRRRPIISK...',
    '....KSSICCCRHHWWWWWHHRRPISSK....',
    '.....KSSSCRRRRRWWWRRRRPISSK.....',
    '......KSSPRRRRRRWRRRRRPISK......',
    '......KSSWRRRRRRHRRRRRPISK......',
    '......KSSWRRRRRRHPRRRRPISK......',
    '......KSPPRRRRPPPPPPRRPPIK......',
    '.....KSSPPRRPPPSSSPPPPPPISK.....',
    '.....KSSPPPPPSSSSSSSPPPPISK.....',
    '.....KSSPPSSSSSKKKSSSSPPISK.....',
    '.....KSSSSSSSKK...KKSSSSSSK.....',
    '......KSSSKKK.......KKSSSK......',
    '.......KKK............KKK.......',
    '................................'
  ],
  shield: [
    '...............KK...............',
    '.............KKYYKK.............',
    '...........KKYYYYYYKK...........',
    '.........KKYYYYYYYYYYKK.........',
    '.....KWKKYYYYYNNNYYYYYYKKKK.....',
    '..KKKWWWYYYYNNEETNNNHHYYYYYKKK..',
    '.KYYWWWWWNNNEEEEEETNNNHHHHHYYYK.',
    '.KYYYWWWNNEEEEEEEEEETTNNNHHYYYK.',
    '.KYYYNWNEEEEEWEJJJEEETTTNNYYYYK.',
    '.KAYYNEEEEEEWJNJJJJJTTTTTTYYYAK.',
    '.KAYYNJEEEEWWNJJYJTHTTTTTTYYYAK.',
    '..KYHNTEEJWWWNJJTTHHHTTTTTNYYK..',
    '..KYHHNJJJWWWNJTTHHWHHTTTTFYYK..',
    '..KAHHNJJJWWWNTTTTHHHTTTTNFYAK..',
    '..KAHHNTJUWWWWTTTTTHTTUTJNFYAK..',
    '..KAHHNTJTWWWWWTTTTTTTTJJNFFAK..',
    '..KAHHHNTTWWWWWWTTTTTWJJJNFFAK..',
    '...KAHHNTTUWWWWWWWWWWUNJNFFAK...',
    '...KAHHHNTTUWWWWWWWWUNJJNFFAK...',
    '....KHHHNTTNUWWWWWWUNNJNFFAK....',
    '....KAHHHNTTNUUUUUUNNJNNFFYK....',
    '.....KHHHNNJJJNNNNNEJNNFFYYY....',
    '.....KAHHHNNJEEJJEETNNFFAAY.....',
    '......KAFHHFNNEEEENNNFFAAK......',
    '.......KAAFFFNNNENNNFFAAK.......',
    '........KAAFFFNNNNFFFAAK........',
    '.........KAAYFFFNFFFYAK.........',
    '..........KAAYYFFFYYAK..........',
    '...........KAAYYYYYAK...........',
    '............KKAAYAAK............',
    '..............KKAKK.............',
    '................K...............'
  ],
  meteor: [
    '...............K................',
    '..............KPKK..............',
    '...............KRPKK............',
    '...............KROPPK....H......',
    '......O........KROORPK..HHH.....',
    '.....OOO...K..KPROOORPKHHWHH....',
    '......O...KPK.KPROOFRRPKHHH.....',
    '.........KPRKKPPROFFORPK.H......',
    '........KPRRKKPROOHFOORPK.......',
    '.......KPRORPPROOFHFFORPK..K....',
    '..H...KPROORPPOOFHHHFOOPK.KPK...',
    '.....KPRROORPROOFHHHFOOPKKPRK...',
    '.....KPROOORRROHHYHHFOOPKPRRPK..',
    '..K..KPOOOORROHHYYYHFOOPPRORPK..',
    '.KPK.KROOOOFRYYYYYYYYOOPROORRK..',
    '.KPPKPROOOYDDDDDDDDDDYRROFORRPK.',
    '.KPRPPROOYDDOOOOLCCCDDYOFFOORPK.',
    '.KPRRPRFOYDOYWOLLLCYCDDYHFOORPK.',
    '.KPRRROFYDOOWWWLLLCCCCDYHFFORPK.',
    '.KPPOROYDFFWWWWWFFFFFFFDYFFORPK.',
    '.KPPOOFHYDLLWWWRRRRVVVDYHFFOPPK.',
    '..KPROHHHYDLLWRRRRPVVDYHHFFRPPK.',
    '..KPPOFHHHYDLLLRRRVVDDYHFFORPK..',
    '...KPOOFHHHYDPLRRRVPDYHHFFOPPK..',
    '...KPPOFHHHHDDPLRVPDYHHFFORPK...',
    '....KPPOFHHHYDDPRPDYHHHFORPPK...',
    '.....KPPRFFHHYDDRDDHHHOORPPK....',
    '......KPPROFFHYDDDYHHORPPPK.....',
    '.......KPPPROOHYDYHORPPPKK......',
    '........KKPPPPOOYRPPPPKK........',
    '..........KKPPPPPKKKKK..........',
    '............KKKKK...............'
  ]
};

// Align adjacent color runs to physical pixels, including on high-DPI screens.
export function supplyIcon(c, key, x, y, size) {
  const sprite = sprites[key];
  const scale = c.getTransform?.()?.a || 1;
  const step = size / sprite.length;
  const edge = (pos, i) => Math.round((pos - size / 2 + i * step) * scale) / scale;
  sprite.forEach((row, j) => {
    const top = edge(y, j), height = edge(y, j + 1) - top;
    for (let i = 0; i < row.length;) {
      const start = i, color = row[i++];
      while (row[i] === color) i++;
      if (color === '.') continue;
      const left = edge(x, start);
      c.fillStyle = colors[color];
      c.fillRect(left, top, edge(x, i) - left, height);
    }
  });
}
