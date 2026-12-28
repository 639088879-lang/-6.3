"""Bake the original bread-wheat and verge atlas. Requires Pillow and NumPy."""
from pathlib import Path
from math import cos, sin, pi
from random import Random
import numpy as np
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[1] / 'assets'
rng = Random(4128)
rand = rng.uniform
scale = 3
atlas = Image.new('RGBA', (2048, 2048))
relief = Image.new('L', atlas.size)


def shade(rgb, light):
    return tuple(min(255, int(c * light)) for c in rgb)


def stroke(points, width, rgb, height=100):
    coords = [(round(x * scale), round(y * scale)) for x, y in points]
    pen.line(coords, fill=tuple(map(int,rgb)), width=max(1, round(width * scale)), joint='curve')
    depth.line(coords, fill=height, width=max(1, round(width * scale)), joint='curve')


def leaf(x, y, length, side, base):
    # Folded flag leaf with a central vein and a curling, senescent tip.
    arch = rand(50, 145)
    tip = rand(.1, 1.22)
    width = rand(3.2, 7.5)
    for j in range(9):
        k = j / 8 - .5
        path = []
        for i in range(19):
            t = i / 18
            bend = k * width * (1 - t**2)
            path.append((x + side * (t * length + bend), y - arch * (t * 1.65 - t*t*tip) + bend))
        stroke(path, 1.25, shade(base, (.74 if k < 0 else 1.16) * rand(.85, 1.1)), 85 + int(88 * (1 - 2*abs(k))))
    stroke(path, .55, shade(base, 1.45), 85)


def wheat(x, y, base):
    slope = rand(-.33, .33)
    length = rand(82, 110)
    width = rand(7.5, 10)
    hue = (rand(200, 222), rand(143, 174), rand(58, 92))
    def pos(t, w=0):
        return x + t * slope + w + t*t*slope*.003, y - t + slope*w
    stroke([pos(0), pos(length)], 4, base)
    # Alternate staggered spikelets along a short, upright central rachis.
    for i in range(19):
        t = length * i / 19
        side = (-1)**i
        r = width * (.68 + .32 * sin(i * pi/19)) * rand(.85, 1.1)
        a = pos(t + 6, side*r*.72)
        tip = rand(28, 72)
        stroke([a, pos(t+tip*.6, side*r*1.55), pos(t+tip, side*r*rand(1.6, 2.65))],
               rand(.56, 1.02), shade(hue, rand(1.1, 1.46)), 90)
    for i in reversed(range(19)):
        t = length * i / 19
        side = (-1)**i
        r = width * (.63 + .37 * sin(i*pi/19)) * rand(.85, 1.1)
        for center in [False, True]:
            color = shade(hue, rand(.87, 1.13) * (1.08 if center else .95))
            for j in range(13):
                u = j / 6 - 1
                light = (.68 + .5*(1-u*u) - .15*u) * rand(.88, 1.1)
                path = []
                for k in range(11):
                    f = k / 10
                    w = (f**.7 - .26 if center else .05 + .98*f) + u*.44*sin(pi*f)**.76
                    path.append(pos(t + f * (12 if center else 17), side * r * w))
                stroke(path, 1, shade(color, light), int(108 + 99*(1-u*u)))
            stroke(path, .67, shade(hue, 1.53), 100)


def verge(x, y, flower):
    if flower:
        for i in range(9):
            angle = i*pi*2/9
            dx, dy = 11*cos(angle), 7*sin(angle)
            stroke([(x,y), (x+dx,y+dy)], 4.2, shade((236,223,192), rand(.84,1.12)), 145)
        stroke([(x-1,y),(x+1,y)], 7, (233,144,34), 182)
    else:
        lean = rand(-.5, .5)
        for i in range(170):
            t = rand(0, 108)
            a = x + lean * t
            stroke([(a,y-t), (a + rand(-9,9), y-t-rand(4,14))], 1.4,
                   shade((164,165,76),rand(.68,1.34)), 150)


for tile in range(10):
    width = 256 if tile < 8 else 1024
    size = (width*scale, 1024*scale)
    image = Image.new('RGBA', size)
    bump = Image.new('L', size, 80)
    pen, depth = ImageDraw.Draw(image), ImageDraw.Draw(bump)
    count = [4,5,5,4,6,4,5,6,24,57][tile]
    for j in range(count):
        x = (j + rand(.1,.9)) / count * (width - 52) + 26
        y = rand(174, 293) if tile < 6 or tile >= 8 else rand(180, 520)
        dx = rand(-48,48)
        points = [(x + dx * (1 - i/8)**2, 1035 + (y-1035) * i/8) for i in range(9)]
        base = (rand(156,196), rand(123,159), rand(52,79))
        if tile in (6,7):
            base = (108,133,56)
        for off, light, height in [(-1.7,.63,89), (1.5,.92,110), (-.4,1.18,164), (1,1.32,137)]:
            stroke([(a+off,b) for a,b in points], 1.7, shade(base, light), height)
        for i in [2,4,6]:
            a,b = points[i]
            stroke([(a-2,b),(a+2,b)], 4, shade(base,.72))
            leaf(a,b,rand(50,142),rng.choice([-1,1]), shade(base,rand(.78,1.16)))
        if tile in (6,7):
            verge(x,y,tile == 7)
        else:
            wheat(x,y,base)
    box = (tile*256,0) if tile<8 else ((tile-8)*1024,1024)
    atlas.paste(image.resize((width,1024), Image.Resampling.LANCZOS),box)
    relief.paste(bump.resize((width,1024), Image.Resampling.LANCZOS),box)

# Extend pigment into the transparent border before GPU mip generation.
rgba = np.asarray(atlas).copy()
rgba[rgba[:,:,3] == 0, :3] = (182,144,67)
Image.fromarray(rgba).save(out/'wheat.webp', quality=94, method=6, exact=True)
dy,dx = np.gradient(np.asarray(relief, dtype=np.float32) / 90)
normal = np.stack([-dx,dy,np.ones_like(dx)], axis=2)
normal /= np.linalg.norm(normal, axis=2, keepdims=True)
Image.fromarray(np.uint8(127.5*(normal+1))).save(out/'wheat-normal.webp', quality=88, method=6)
