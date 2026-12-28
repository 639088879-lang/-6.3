"""Bake the foliage PBR atlas from the repository's CC0 Poly Haven tree.
Run with Pillow and NumPy. Coordinates in tile space are pixels, origin top left.
"""
from io import BytesIO
from pathlib import Path
from random import Random
from math import sin, cos, pi, degrees
import json
import struct
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageFilter

out = Path(__file__).resolve().parents[1] / 'assets'
file = out.parents[1] / 'staging_inspect/assets/cc0/models/trees/island_tree_02_lod0.glb'
source = file.read_bytes()
end = 20 + struct.unpack_from('<I', source, 12)[0]
model = json.loads(source[20:end])
rng = Random(3821)
rand = rng.uniform
S = 640
tiles = []


def texture(i):
    view = model['bufferViews'][model['images'][i]['bufferView']]
    start = end + 8 + view.get('byteOffset', 0)
    return Image.open(BytesIO(source[start:start + view['byteLength']]))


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


# Preserve the photographed venation, margins and alpha of the GLB leaves.
leaves = texture(4)
samples = [leaves.crop(rect) for rect in [(6, 5, 157, 435), (176, 6, 345, 428),
                                         (356, 15, 492, 382), (513, 4, 671, 378)]]
palettes = {'oak': [(250, 176, 47), (236, 125, 35), (220, 93, 31), (254, 204, 72)],
            'apple': [(161, 167, 65), (121, 147, 49), (198, 179, 58)],
            'bamboo': [(91, 145, 74), (137, 174, 83), (68, 122, 72)]}
foliage = {}
for kind, hues in palettes.items():
    foliage[kind] = []
    for hue in hues:
        for leaf in samples:
            a = np.array(leaf)
            light = np.clip((a[:, :, 1].astype(float)-95)/94 + .84, .28, 1.45)
            a[:, :, :3] = np.clip(light[:, :, None] * hue, 0, 255)
            foliage[kind].append(Image.fromarray(a))


def apple(im, x, y, radius):
    # Uneven shoulders, recessed stalk and a russet-to-carmine skin.
    d = ImageDraw.Draw(im)
    draw_stem(d, (x-4,y-radius*1.46), (x,y-radius*.55), 2)
    base = rng.choice([(192,46,19), (204,80,18), (169,28,25)])
    for j in range(-radius, radius+1):
        for i in range(-radius, radius+1):
            u, v = i/radius, j/radius
            r = (u*(1+.14*v))**2 + (v+.15*(1-abs(u))**4)**2
            if r > 1: continue
            k = .52 + .55*(1-r)**.5 - .18*(u+v) + rand(-.09,.09)
            light = 65*np.exp(-((u+.41)**2+(v+.36)**2)*23)
            d.point((x+i, y+j), tuple(min(255, int(c+light)) for c in color(base, k)))


def spray(kind, dense=False):
    im = blank()
    d = ImageDraw.Draw(im)
    bamboo = kind == 'bamboo'
    for j in range(12 if dense else 8):
        side = (-1)**j
        start = (316+rand(-15,15), 565-j*27)
        tip = (320+side*rand(95,255)*(1-j*.034), rand(79,304)-j*3)
        draw_stem(d, (317,630), start, 7-j*.32)
        last = start
        for k in range(1,9):
            t = k/8
            x = start[0]*(1-t)+tip[0]*t+side*23*sin(pi*t)
            y = start[1]*(1-t)+tip[1]*t-40*sin(t*pi)
            draw_stem(d, last, (x,y), 5-4*t, (112,100,47) if bamboo else (87,58,32))
            last = x,y
            for s in (-1,1):
                a = side*.6 + s*rand(.25,1.37) + (side*.48 if bamboo else 0)
                h = rand(82,153) if bamboo else rand(46,98)
                w = h * (rand(.07,.14) if bamboo else rand(.38,.68))
                xx, yy = x + sin(a)*h*.39, y - cos(a)*h*.39
                place(im, rng.choice(foliage[kind]), xx, yy, w, h, a)
            if kind == 'apple' and k in (3,6) and rng.random() < .43:
                apple(im, round(x), round(y+15), rng.randrange(11,20))
    return im


tiles.extend([texture(0).convert('RGBA').resize((S,S)), spray('oak'), spray('oak'), spray('apple')])
# Internode photographed-leaf pigments, fine longitudinal fibres and raised sheath ring.
culm = blank()
pen = ImageDraw.Draw(culm)
for x in range(S):
    tone = .89+.12*sin(x*.048)+.035*sin(x*.21)+rand(-.065,.065)
    pen.line((x,0,x,S), color((117,148,70), tone))
    for y, hue, w in [(598,(78,103,47),15),(591,(151,169,88),8),(581,(194,191,131),6),(574,(88,117,59),3)]:
        k = y+4*sin(x*.01)
        pen.line((x,k,x,k+w),color(hue,tone))
tiles.extend([culm, spray('bamboo')])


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


tiles.extend([meadow(False), meadow(True)])
dense = spray('oak', True)


def tree(orchard=False, old=False):
    im = blank()
    d = ImageDraw.Draw(im)
    forks = []
    def branch(x,y,a,length,w,n):
        for step in range(5):
            a += rand(-.19,.19)
            nx,ny = x+sin(a)*length/5, y-cos(a)*length/5
            draw_stem(d,(x,y),(nx,ny),w)
            x,y,w = nx,ny,w*.963
        if n:
            for j in (-1,0,1):
                branch(x,y,a*.68+j*rand(.37,1.05),length*rand(.56,.79),w*rand(.47,.76),n-1)
        elif 45 < x < 595 and 38 < y < 448:
            forks.append((x,y,a))
    branch(319,645,rand(-.16,.16),164 if old or orchard else 195,55 if old else 27,4)
    for x,y,a in forks:
        for j in range(3):
            card = tiles[3] if orchard else rng.choice([tiles[1],tiles[2],dense])
            place(im,card,x+rand(-31,31),y+rand(-29,29),rand(96,184),rand(96,180),a+rand(-1,1))
    return im


tiles.extend([tree(), tree(), tree(orchard=True)])
bamboo = blank()
for i in range(13):
    x = rand(176,461)
    lean = rand(-121,121)
    h = rand(411,591)
    draw_stem(ImageDraw.Draw(bamboo),(x,640),(x+lean,640-h),rand(3,7),(91,122,61))
    for j in range(13):
        t=rand(.32,.98)
        place(bamboo,tiles[5],x+lean*t,640-h*t,rand(66,164),rand(67,131),rand(-1.35,1.35))
tiles.append(bamboo)
grass = blank()
for i in range(16):
    place(grass,tiles[6+i%2],rand(45,595),rand(254,447),186,rand(352,535),rand(-.28,.28))
tiles.extend([grass,tree(old=True),dense, Image.open(out/'wheat.webp').crop((1024,1024,2048,2048)).resize((S,S))])

# Leave a gutter at every mip boundary. Derive tangent-space relief and
# roughness from the luminance of veins, cuticles and fibres, not the alpha edge.
atlas = Image.new('RGBA',(S*4,S*4))
normal = Image.new('RGB',atlas.size)
rough = Image.new('L',atlas.size)
for i,tile in enumerate(tiles):
    tile = tile.convert('RGBA')
    if i not in (0,4):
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
    if i==0: detail=texture(1).resize((S,S))
    gloss=np.clip((.94 if i==0 else .90)-.15*v,.73,.96)
    if i==3: gloss[(col[:,:,0].astype(float)>col[:,:,1]*1.75)&mask]=.62
    offset=(i%4*S,i//4*S)
    atlas.paste(Image.fromarray(rgba),offset)
    normal.paste(detail,offset)
    rough.paste(Image.fromarray(np.uint8(gloss*255)),offset)
atlas.save(out/'woodland.webp',quality=93,method=5,exact=True)
normal.save(out/'woodland-normal.webp',quality=86,method=5)
rough.resize((1024,1024)).save(out/'woodland-roughness.webp',quality=90,method=5)
