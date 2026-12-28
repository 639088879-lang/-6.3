"""Bake the three meadow cells. Requires Pillow and NumPy.
"""
from pathlib import Path
from random import Random
from math import sin, cos, pi, degrees
import numpy as np
from PIL import Image, ImageDraw, ImageOps

out = Path(__file__).resolve().parents[1] / 'assets'
rng = Random(3821)
rand = rng.uniform
S = 640


def blank():
    return Image.new('RGBA', (S, S))


def color(rgb, light):
    return tuple(max(0, min(255, round(v*light))) for v in rgb)


def draw_stem(draw, a, b, radius, hue=(91, 64, 35)):
    draw.line([a, b], hue, max(1, round(radius)))
    if radius >= 3:
        draw.line([a, b], color(hue, 1.45), max(1, round(radius*.44)))


def place(im, leaf, x, y, w, h, angle):
    layer = leaf.resize((max(1, round(w)), max(1, round(h))), Image.Resampling.LANCZOS)
    layer = layer.rotate(-degrees(angle), resample=Image.Resampling.BICUBIC, expand=True)
    im.alpha_composite(layer, (round(x-layer.width*.5), round(y-layer.height*.5)))


def meadow(flowers):
    im = blank()
    d = ImageDraw.Draw(im)
    for i in range(216):
        x, y = rand(105,535), rand(108,537)
        dx = rand(-133,133)
        hue = color(rng.choice([(119,139,59),(160,161,69),(109,138,61),(202,172,93)]), rand(.68,1.16))
        last = (x,639)
        for j in range(1,14):
            t = j/13
            tip = (x+dx*t*t, 639+(y-639)*t + abs(dx)*.65*t**4)
            d.line([last,tip], color(hue,.68+.39*t), max(1,round(7-6*t)))
            last = tip
        if i % 13 == 0:
            for j in range(24):
                a = j/23
                px, py = tip[0]+dx*.18*a, tip[1]-69*a
                d.line([tip,(px,py)],(152,140,73),1)
                d.line([(px,py),(px+(-1)**j*rand(2,7),py-rand(6,16))], (208,178,112),2)
    if flowers:
        for flower in range(14):
            x,y = rand(55,583),rand(55,359)
            draw_stem(d, (x+rand(-78,78),640), (x,y), 3, (99,120,49))
            hue = rng.choice([(244,231,210),(202,170,222),(247,188,53),(198,186,230)])
            size = rand(11,23)
            tilt = rand(.33,.98)
            for petal in range(13):
                a = petal*2*pi/13+rand(-.06,.06)
                length = size * rand(.74,1.06)
                dx, dy = cos(a)*length, sin(a)*length*tilt
                d.line((x,y,x+dx,y+dy),color(hue,rand(.78,1.09)),round(size*.29))
                d.line((x,y,x+dx*.8,y+dy*.8),color(hue,.88),1)
            r=size*.29
            d.ellipse((x-r,y-r*tilt,x+r,y+r*tilt), (198,111,24))
            for i in range(20):
                d.point((x+rand(-r,r),y+rand(-r,r)*tilt),(255,203,67))
    return im


tiles = [meadow(False), meadow(True)]
grass = blank()
for i in range(16):
    place(grass,tiles[i%2],rand(45,595),rand(254,447),186,rand(352,535),rand(-.28,.28))
tiles.append(grass)

# Leave a gutter at every mip boundary. Derive tangent-space relief and
# roughness from the luminance of veins, cuticles and fibres, not the alpha edge.
atlas = Image.new('RGBA',(S*2,S*2))
normal = Image.new('RGB',atlas.size)
rough = Image.new('L',atlas.size)
for i,tile in enumerate(tiles):
    tile = tile.convert('RGBA')
    tile = ImageOps.expand(tile.crop(tile.getbbox()).resize((S-20,S-20),Image.Resampling.LANCZOS),10)
    rgba=np.array(tile)
    col=rgba[:,:,:3]
    mask=rgba[:,:,3]>0
    avg=np.mean(col[mask],axis=0)
    col[~mask]=avg
    v=col[:,:,1].astype(float)/255
    dy,dx=np.gradient(v)
    n=np.stack([-dx*1.7,dy*1.7,np.ones_like(v)],axis=-1)
    n/=np.linalg.norm(n,axis=-1,keepdims=True)
    detail=Image.fromarray(np.uint8((n+1)*127.5))
    gloss=np.clip(.90-.15*v,.73,.96)
    offset=(i%2*S,i//2*S)
    atlas.paste(Image.fromarray(rgba),offset)
    normal.paste(detail,offset)
    rough.paste(Image.fromarray(np.uint8(gloss*255)),offset)
atlas.save(out/'woodland.webp',quality=93,method=5,exact=True)
normal.save(out/'woodland-normal.webp',quality=86,method=5)
rough.resize((512,512)).save(out/'woodland-roughness.webp',quality=90,method=5)
