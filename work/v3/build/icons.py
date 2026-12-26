from PIL import Image, ImageDraw, ImageFilter, ImageOps
from pathlib import Path
import json
root=Path(__file__).resolve().parent.parent
out=Image.new('RGBA',(200,200))
idx={}
ink='#241633'
snow='#fffbe2'
gold='#ffbf48'
amber='#ce5b29'
sun='#fff598'
blue='#5aa5fc'
ice='#afffff'
navy='#4943ad'
violet='#ac66fc'
pink='#ff82d7'
mint='#4ff4cd'
sea='#118eaf'
red='#ff415d'
ruby='#a82257'
def init():
 global im,d
 im=Image.new('RGBA',(40,40))
 d=ImageDraw.Draw(im)
def p(col,*v): d.polygon(v,col)
def l(col,w,*v): d.line(v,col,w)
def b(col,*v): d.rectangle(v,col)
def dot(col,x,y,r): d.ellipse([x-r,y-r,x+r,y+r],col)
def gem(x,y,r,c=snow):
 p(c,x,y-r,x+2,y-2,x+r,y,x+2,y+2,x,y+r,x-2,y+2,x-r,y,x-2,y-2)
def end(name):
 i=len(idx);idx[name]=i
 a=im.getchannel('A')
 layer=Image.new('RGBA',im.size,ink);layer.putalpha(a.filter(ImageFilter.MaxFilter(3)))
 layer.alpha_composite(im)
 out.alpha_composite(layer,(i%5*40,i//5*40))
 init()
init()
# Golden guard, blue inlaid blade and garnet
p(snow,10,23,26,7,36,3,33,14,17,29)
p(blue,13,25,35,4,32,14,17,29)
p(ice,16,25,32,9,30,14,17,28)
l(navy,5,6,34,15,25);l(gold,2,5,34,14,25)
p(amber,5,17,12,19,23,29,24,36,19,34,6,21)
p(sun,5,16,12,18,22,28,24,34,17,30,8,22)
p(gold,7,19,13,21,21,30,18,30)
dot(amber,14,26,5);dot(gold,14,25,4);dot(ruby,14,25,3);dot(pink,13,24,1)
dot(gold,5,35,2);gem(18,9,5);end('sword')
for name,flip in [('left',True),('right',False)]:
 for x,c1,c2 in [(3,blue,navy),(15,snow,gold)]:
  p(c1,x,5,x+7,5,x+22,20,x+7,35,x,35,x+12,20)
  p(c2,x+12,20,x+22,20,x+7,35,x,35)
  l(ice if x==3 else sun,2,x,5,x+7,5,x+21,19)
 if flip:im=ImageOps.mirror(im)
 end(name)
p(snow,3,21,20,3,37,21,27,19,25,30,15,30,13,19)
p(blue,20,9,34,20,25,17,23,30,17,30,16,17,7,20)
p(ice,20,10,20,28,17,28,16,16,9,19)
b(mint,16,33,24,35);gem(7,27,4,sun);gem(33,31,3)
end('up')
for i in range(3):
 y=10+i*10
 p([ice,mint,blue][i],3,y+2,21,y-3,24,y+2)
p(snow,12,34,24,18,15,14,34,4,30,15,37,17,26,29)
p(mint,12,34,28,17,20,14,34,4,30,15,37,17,26,29)
p(sea,13,34,35,17,26,29)
gem(12,13,4);end('dash')
p(violet,4,24,20,5,19,12,37,2,29,19,35,17,19,34)
p(pink,6,25,30,9,26,21,30,20,17,32)
l(snow,2,11,27,29,10);dot(navy,13,27,10);dot(gold,13,26,9);dot(amber,13,27,7)
gem(13,26,8,snow);gem(7,10,5,sun);gem(31,29,4,ice);end('meteor')
p(amber,6,34,9,21,20,9,36,4,33,19,26,26)
p(sun,6,32,9,20,20,9,36,4,28,17,34,14,28,22,19,23,24,25)
p(snow,8,27,10,20,20,9,36,4,24,14,14,18,18,19)
l(amber,2,4,36,29,11);gem(9,9,5,ice);end('wind')
p(gold,3,34,7,23,14,14,24,8,37,5,25,12,19,18,16,26)
p(snow,3,34,7,23,14,14,24,8,37,5,22,12,11,22)
p(amber,6,36,16,32,26,22,30,15,20,25)
gem(29,29,7,sun);gem(9,9,4);end('arc')
dot(gold,20,7,4);dot(amber,20,32,4)
p(amber,5,30,10,23,12,13,18,8,23,8,28,13,30,23,35,30)
p(gold,5,28,10,22,12,13,18,8,22,8,26,13,27,22,31,28)
p(sun,10,24,15,13,19,11,15,23)
b(sun,5,27,35,29);b(amber,5,30,35,31);gem(21,19,5,snow)
l(snow,2,4,17,6,11,9,8);l(snow,2,31,8,34,11,36,17);end('bell')
p(amber,19,4,33,4,23,16,34,16,9,37,15,23,6,23)
p(gold,19,3,32,3,21,15,33,15,10,35,17,21,6,21)
p(snow,19,3,26,3,14,18,24,18,12,32,17,21,6,21)
gem(8,9,4,sun);gem(31,30,5,sun);end('bolt')
for x in [9,29]:b(amber,x,7,x+2,32)
p(blue,11,8,29,8,26,15,22,20,27,25,29,32,11,32,13,25,18,20,13,15)
p(ice,12,8,26,8,21,19,19,20,14,15)
p(violet,14,13,26,13,20,20);p(pink,13,30,20,24,27,30);l(snow,1,20,19,20,24)
for y in [5,31]:
 b(amber,6,y,34,y+3);b(gold,6,y,34,y+2);b(sun,7,y,32,y)
gem(32,16,4);end('time')
d.arc([4,4,36,36],55,226,blue,2);d.arc([4,4,36,36],237,410,violet,2)
for x,y,a,c in [(12,25,pink,violet),(27,13,ice,blue)]:
 p(c,x,y-11,x+4,y-4,x+11,y,x+4,y+4,x,y+11,x-4,y+4,x-11,y,x-4,y-4)
 gem(x,y,9,a);gem(x,y,5,snow)
end('echo')
p(navy,20,2,32,17,20,37,8,17)
p(ice,20,2,32,17,8,17);p(blue,8,17,20,5,20,34);p(violet,20,17,31,17,20,34)
l(snow,2,9,17,20,3,30,17);gem(20,17,7);gem(6,8,4,sun);gem(33,27,4,sun);end('diamond')
p(navy,3,33,9,26,15,13,22,8,32,9,37,18,29,15,25,21,28,26,37,26,31,33)
p(blue,3,32,9,26,15,13,22,8,32,9,37,18,28,14,21,20,22,25,30,30,23,32)
p(ice,3,30,10,22,14,13,21,7,31,7,37,18,29,13,23,14,13,26)
l(snow,2,4,29,11,20,15,12,22,7,31,7)
gem(8,11,4);gem(31,22,4,mint);end('wave')
def heart():
 p(ruby,3,13,9,7,15,7,20,12,25,7,31,7,37,13,37,20,20,36,3,20)
 p(red,3,13,9,7,15,7,20,12,25,7,31,7,35,13,33,20,20,31,3,18)
 p('#ff8f88',3,13,9,7,15,7,20,12,25,7,31,7,24,14,20,24,8,19)
 l(snow,3,7,15,11,11,14,11)
heart();b(snow,18,15,22,26);b(snow,14,19,26,22);end('heart')
p(gold,4,8,20,3,36,8,33,25,27,32,20,37,12,32,7,25)
p(sun,4,8,20,3,20,36,12,32,7,25)
p(sea,8,11,20,7,32,11,29,24,20,32,11,24)
p(mint,8,11,20,7,20,32,11,24);gem(20,18,9,snow);end('shield')
p(red,8,20,20,2,32,20);dot(ruby,20,24,12);dot(red,19,23,10)
p('#ff9b8c',9,19,20,3,15,20,12,25);l(snow,2,12,23,13,18,17,12)
gem(22,24,7,snow);gem(31,10,4,mint);end('drop')
for side in [-1,1]:
 def wing(c,*v):p(c,*[20+x*side if i%2==0 else x for i,x in enumerate(v)])
 wing(sea,1,32,3,15,18,7,15,17,12,17,15,20,10,25,6,25,9,27)
 wing(mint,1,30,3,14,18,6,15,14,7,18,14,18,10,22,5,23,7,25)
 wing(snow,3,17,3,14,18,6,16,11)
gem(20,14,5,sun);p(gold,15,32,20,23,25,32,20,37);end('wing')
p(mint,5,13,16,10,16,16,3,19);p(mint,35,13,24,10,24,16,37,19)
p(blue,9,36,15,19,25,19,31,36);p(snow,10,35,16,20,20,20,20,35)
b(ruby,13,24,27,27);b(gold,14,11,26,18);b(sun,16,11,23,18)
p(red,11,10,20,3,29,10);b(amber,11,18,29,20);gem(20,14,5);end('light')
for x in [9,23]:
 b(gold,x,7,x+8,33);b(sun,x,7,x+6,30);b(snow,x,7,x+3,30)
end('pause')
b(amber,3,9,36,33)
for x in [5,21]:
 b(sun,x,7,x+14,29);b(snow,x+1,9,x+12,27)
 for y in [14,19,24]: l(amber,2,x+2,y,x+10,y)
b(red,27,7,31,21);end('book')
p(amber,9,5,35,20,9,35);p(sun,9,5,35,20,9,29);p(snow,9,5,35,20,9,17);end('play')
b(blue,5,5,22,35);b(navy,9,9,22,35);p(ice,5,5,17,9,17,32,5,35)
p(gold,16,18,27,18,27,11,37,21,27,30,27,24,16,24);end('exit')
d.arc([6,6,34,34],-110,181,sun,6);p(gold,14,4,14,18,27,15);gem(20,23,6,ice);end('retry')
p(amber,8,18,20,6,32,18,32,34,8,34);p(sun,8,18,20,6,32,18,32,30,8,30);b(navy,17,23,23,34);l(red,5,4,21,20,6,36,21);end('home')
out.save(root/'corridor/assets/relics.png',optimize=True)
bg=Image.new('RGB',out.size,ink);bg.paste(out,mask=out);bg.resize((600,600),0).save(root/'qa/icons.png')
(root/'build/icons.json').write_text(json.dumps(idx),encoding='utf8')

