from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from pathlib import Path
import re
base=Path(__file__).resolve().parent
game=base.parent/'corridor'
files=[p for p in game.rglob('*.js') if '.douyin-interact-bridge-cli' not in p.parts and 'sdk' not in p.stem]
chars=''.join(p.read_text('utf-8-sig') for p in files)
want=set(chr(i) for i in range(32,127))|set(c for c in chars if ord(c)>126)
want.update('：？！“”……·×—–−…，。•／～')
font=TTFont('C:/Windows/Fonts/NotoSansSC-VF.ttf')
# Preserve CJK kerning first, then keep only the glyphs needed by the local UI.
available=font.getBestCmap()
keep=''.join(sorted(c for c in want if ord(c) in available))
miss=''.join(sorted(c for c in want if ord(c) not in available))
print('Font requested',len(want), 'provided',len(keep),'missing',miss)
opt=subset.Options()
opt.recalc_timestamp=False
opt.layout_features=['kern','ccmp','locl']
ss=subset.Subsetter(options=opt)
ss.populate(text=keep)
ss.subset(font)
instantiateVariableFont(font,{'wght':535},inplace=True)
dest=game/'fonts/NotoSansSC-Subset.ttf'
font.save(dest)
check=TTFont(dest).getBestCmap()
assert not [c for c in want if '\u4e00'<=c<='\u9fff' and ord(c) not in check]
print('Font subset',dest.stat().st_size)
