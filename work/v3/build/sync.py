"""Mirror the playable sources, retaining the mobile host's scene loader and SDK."""
from pathlib import Path
import shutil
base=Path(__file__).resolve().parent.parent
src=base/'corridor'
dst=base/'douyin'
if not (dst/'main.js').is_file():
    shutil.copytree(base.parent/'corridor',dst,ignore=shutil.ignore_patterns('.douyin-interact-bridge-cli'),dirs_exist_ok=True)
for child in ['assets','detail','fonts','logic','scenes']:
    shutil.copytree(src/child,dst/child,dirs_exist_ok=True)
for child in ['paint.js','media.js','sound.js']:
    shutil.copy2(src/child,dst/child)
p=dst/'scenes/detail.js'
s=p.read_text('utf8')
s=s[:s.index("  function mouseButton(")]+"  function pointer(type,p,e) {\n"+s[s.index("    const id=e.pointerId??1;"):]
s=s.replace("    if(app?.canvas?.style) app.canvas.style.cursor='default';\n",'').replace("onMouse:mouseButton, ",'')
p.write_text(s,'utf8')
# The mobile Canvas2D host only supports the basic compositing operators.
fx=dst/'scenes/aurora.js'
fx.write_text(fx.read_text('utf8').replace("c.globalCompositeOperation='overlay'; c.globalAlpha=.44;", "c.globalAlpha=.105;"),'utf8')
