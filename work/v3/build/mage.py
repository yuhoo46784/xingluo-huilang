"""Draw six frames of the little star conjurer at native sprite resolution."""
from pathlib import Path
from PIL import Image, ImageDraw

dest=Path(__file__).resolve().parent.parent/'corridor'/'detail'/'assets'/'mage.png'
strip=Image.new('RGBA',(128*6,128))
for n in range(6):
    f=Image.new('RGBA',(128,128)); d=ImageDraw.Draw(f)
    ink='#130b27'; dusk='#28163f'; dark='#3e225f'; purple='#663795'; violet='#9861d7'
    mauve='#df9ded'; pink='#fd5cc6'; sun='#ffd58d'; gold='#ba6268'; light='#fff5df'
    tilt=[0,-1,-3,-4,-2,1][n]
    def points(xys):return [(x,y+tilt) for x,y in xys]
    def patch(c,*xy,b=None):d.polygon(points(xy),fill=c,outline=b)
    def line(c,*xy,w=1):d.line(points(xy),fill=c,width=w)
    def gem(x,y,w,h,col,edge=None):
        patch(col,(x,y-h),(x+w,y),(x,y+h),(x-w,y),b=edge)
    def sparkle(x,y,s,col):
        line(col,(x-s+1,y),(x+s-1,y));line(col,(x,y-s),(x,y+s))
        gem(x,y,s//2,s//2,col)
    # Windblown back hem and long purple trailing ribbons.
    for dx,dy in [(0,0),(6,11)]:
        y=dy+[0,2,3,1,-2,-3][n]
        patch(dark,(50,61+dy),(33,69+y),(15+dx,67+y),(31+dx,78+y),(18+dx,82+y),(42,84+dy),(54,78+dy),b=ink)
        line(violet,(48,63+dy),(34,71+y),(21+dx,70+y),(37+dx,77+y))
        line(pink,(24+dx,81+y),(37,81+y),(51,75+dy))
    patch(ink,(45,64),(72,63),(82,94),(76,90),(75,100),(66,92),(56,102),(54,93),(34,99))
    patch(purple,(48,70),(64,64),(55,89),(38,96))
    patch(violet,(47,75),(54,71),(44,89),(39,94))
    patch(dark,(50,80),(61,71),(57,98),(54,89),(46,94))
    patch(dusk,(63,71),(71,67),(78,89),(72,84),(74,95),(64,87),(59,95))
    line(gold,(40,94),(55,85),(60,90),(70,81),(77,87))
    line(sun,(40,93),(54,85),(58,88))
    patch(dark,(49,58),(69,54),(72,69),(66,83),(52,78),b=ink)
    line(violet,(56,62),(62,66),(64,77),(61,86))
    gem(61,74,6,9,ink);gem(61,74,4,6,gold);gem(61,73,3,4,pink);gem(61,72,1,3,light)
    # Casting sleeve and palm.
    h=[0,-2,-4,-6,-3,0][n]
    patch(purple,(65,60),(75,64),(84,63+h),(86,73+h),(74,79),(68,73),b=ink)
    patch(violet,(71,65),(79,65+h),(77,70+h),(71,70))
    line(sun,(81,65+h),(83,73+h),w=2)
    patch(dusk,(82,63+h),(87,60+h),(89,62+h),(96,60+h),(93,66+h),(85,70+h),b=ink)
    line(mauve,(85,64+h),(89,64+h),(94,62+h))
    # Star-encrusted cowl, black mask, slit eyes.
    patch(dusk,(44,45),(66,29),(79,48),(76,58),(66,65),(48,59),b=ink)
    patch(ink,(55,49),(75,45),(74,57),(68,62),(56,59))
    for x in [63,72]:
        gem(x,54,3,5,'#9e217e');gem(x,54,2,4,pink);line(light,(x,52),(x,56))
    patch(purple,(43,50),(50,50),(56,57),(64,63),(73,60),(68,67),(52,66),(37,59),b=ink)
    line(mauve,(43,56),(54,61),(64,64),(69,63))
    line(pink,(49,64),(62,68),(67,67))
    # Tall hooked hat with gilded brim and a floating jewel.
    patch(dark,(39,46),(50,29),(61,22),(37,21),(29,26),(32,18),(47,13),(69,17),(79,42),(71,48),(55,51),b=ink)
    patch(purple,(43,45),(53,29),(64,22),(49,18),(34,20),(47,15),(66,18),(70,30),(63,28),(57,39))
    patch(violet,(49,38),(56,29),(63,26),(57,36))
    line(mauve,(33,19),(46,14),(61,16),(67,18))
    patch(dusk,(43,40),(60,38),(76,33),(77,40),(61,45),(39,47),b=ink)
    line(sun,(45,39),(60,38),(74,33))
    patch(dark,(24,42),(39,43),(67,40),(88,32),(85,42),(74,48),(45,54),(33,52),b=ink)
    patch(violet,(26,43),(41,45),(63,42),(85,34),(75,41),(44,49),(34,48))
    line(sun,(26,43),(42,45),(65,41),(86,33))
    line(gold,(32,50),(42,52),(70,47),(84,41))
    gem(66,40,6,9,ink);gem(66,40,5,7,sun);gem(66,40,3,5,'#ad1e80');gem(66,39,2,4,pink);gem(66,38,1,2,light)
    line(gold,(31,23),(31,29));gem(31,31,3,5,ink);gem(31,31,2,4,sun)
    sparkle(52,32,3,sun)
    # Forearm and tasselled mantle.
    patch(purple,(38,59),(49,60),(56,70),(46,82),(37,79),(40,68),(32,65),b=ink)
    patch(violet,(35,64),(40,60),(49,62),(52,67),(42,65))
    line(mauve,(36,63),(41,60),(47,61))
    line(sun,(40,72),(47,76),(53,72))
    gem(47,67,3,4,ink);gem(47,67,2,3,pink)
    for j,(x,y) in enumerate([(21,52),(80,23),(35,95),(13,73),(89,82)]):
        sparkle(x,y-(n+j)%4,(j+n)%3+1,pink if j%2 else sun)
    strip.paste(f,(n*128,0))
strip.save(dest,optimize=True)
