from sprites import *

RAMPS.update({k: [rgb(c) for c in v.split()] for k, v in {
    'skin': '#5a2c3c #8c4c48 #c07c60 #e4a880 #f8cca0 #fee4c0 #fff6e0',
    'lava': '#5c1c34 #a03038 #dc5038 #f48848 #fcbc60 #fee498 #fffbd8',
    'ember': '#241830 #3c2840 #5a3c4c #7c5458 #a07468 #c49c80 #e4c8a0',
    'plate': '#1c2844 #2e4060 #465e7c #628098 #86a2b0 #b0c6c8 #dce8dc',
    'acid': '#1e3a34 #35603a #5c8c3c #8cb848 #b8dc5c #dcf48c #f8ffd4',
    'storm': '#1c2c5c #2c4c88 #4078b0 #60a8d0 #90d0e4 #c4ecec #f4fff4',
    'orange': '#4a2030 #844030 #bc6834 #e09044 #f4b864 #fcdc94 #fff6d0',
    'core': '#144048 #20706c #38a48c #64d0ac #a0f0cc #d4fce4 #ffffff',
}.items()})


def visage(b, mood, x, y, gap, r, skin, fierce=True, mouth=9, wide=5, lid=0):
    fight = mood == 'act'
    for s in (-1, 1):
        eye(b, x + s * gap, y, r, r * 1.08, mood, (-s * .9 + (1 if fight else 0), .5), 0 if mood else lid, skin, (1.3, 1.7), skin)
        if mood in ('', 'act'):
            top = y - r * 1.08
            ends = ((s * (gap + r), top - 2.4), (s * (gap - r * .7), top + 1.2)) if fierce or fight else ((s * (gap + r * .8), top + .2), (s * (gap - r * .4), top - 2.6))
            b.stroke([(x + p[0], p[1]) for p in ends], 1.15 if fierce else .8, skin, 0)
    if mood in ('win', 'act'):
        grin(b, x, y + mouth - 2, wide, 5 if mood == 'win' else 3.6)
    elif mood == 'lose':
        b.stroke([(x - wide, y + mouth + 1), (x - wide * .4, y + mouth - 1), (x + wide * .4, y + mouth + 1), (x + wide, y + mouth - 1)], .7)
    else:
        b.stroke([(x - wide, y + mouth - .6), (x, y + mouth + 1), (x + wide, y + mouth - 1.4)], .7)


def limbs(b, mood, ramp, hand, sx=13, sy=-19, r=2.4, size=3.6):
    poses = {'': ((19, -13),) * 2, 'act': ((21, -28), (25, -20)), 'win': ((20, -36),) * 2, 'lose': ((17, -8),) * 2}[mood]
    for s, p in zip((-1, 1), poses):
        b.part([Cap(s * sx, sy, s * p[0], p[1], r)], ramp, 3, 1.2, 3.6)
        b.part([Ell(s * p[0], p[1], size, size)], hand, 3, 1.6, 4)
    return [(s * p[0], p[1]) for s, p in zip((-1, 1), poses)]


def boots(b, mood, ramp, leg=None, gap=7, r=3.2):
    for s in (-1, 1):
        k = 3 * s if mood == 'act' else 0
        b.part([Cap(s * gap + k, -9, s * gap + k, -4, r * .8)], leg or ramp, 2.6, 1.1, 3.4)
        b.part([Cap(s * gap + k, -2.8, s * (gap + 4) + k, -2.8, r)], ramp, 3, 1.3, 4)


def warrior(a, mood='', ox=CX, oy=FOOT, sc=1.0):
    b = Brush(a, ox, oy, sc, .07 if mood == 'act' else 0)
    b.part([Cap(1, -46, 10, -50, 4.4, 3.6), Cap(10, -50, 18, -44, 3.6, 1.6)], 'coral', 3.4, 1.4, 4, tex=lambda u, v: .8 * math.sin(u * 1.6 + v))
    boots(b, mood, 'steel', 'ink')
    b.part([Box(-13, -21, 13, -5, 5)], 'steel', 5, 1.2, 4.2)
    b.part([Box(-13, -11, 13, -7.6, .6)], 'wood', 1.6, 1.8, 3)
    b.part([Box(-2.6, -12, 2.6, -6.8, .6)], 'gold', 1.6, 2, 3.8)
    left, right = limbs(b, mood, 'steel', 'steel', 12, -18)
    b.part([Ell(0, -32, 18, 16)], 'steel', 7, 1.2, 4.6)
    b.part([Box(-2, -49, 2, -37, 1)], 'gold', 1.8, 2, 3.8)
    b.part([Box(-14, -38, 14, -20, 6)], 'skin', 4, 2.6, 2, out='steel')
    visage(b, mood, 0, -30, 6, 4.8, 'skin', True, 7.6)
    if mood == '':
        b.part([Box(1, -22.4, 4, -19.4, .4)], 'cream', 1.4, 3, 2.6, out='skin', shadow=False)
    x, y = right
    b.part([Cap(x, y + 5, x + 1, y - 9, 1.2)], 'wood', 1.6, 1.6, 3.4)
    boulder(b, [(x - 4, y - 8), (x - 5, y - 14), (x, y - 18), (x + 5, y - 16), (x + 7, y - 11), (x + 3, y - 7)], 9, bright=.3)
    x, y = left
    b.part([Ell(x - 1, y, 8.6, 9)], 'brass', 2, 1.6, 4)
    boulder(b, [(x - 7, y - 2), (x - 5, y - 6.4), (x + 1, y - 7.4), (x + 5, y - 4), (x + 5, y + 3), (x + 1, y + 7), (x - 5, y + 5)], 4, bright=.2)
    b.part([Ell(x - 1, y, 2.2, 2.2)], 'gold', 2, 2, 4)
    return b


def mage(a, mood='', ox=CX, oy=FOOT, sc=1.0, bandage=False):
    b = Brush(a, ox, oy, sc, .06 if mood == 'act' else 0)
    boots(b, mood, 'wood', None, 5, 2.8)
    b.part([Poly([(-9, -23), (9, -23), (16, -5), (10, -3), (0, -4.4), (-10, -3), (-16, -5)])], 'plum', 6, 1.3, 4, tex=lambda u, v: .7 * math.sin(u * .9))
    b.part([Cap(-13, -6, 13, -6, .9)], 'gold', 1, 2.4, 3)
    left, right = limbs(b, mood, 'plum', 'skin', 9, -19, 3.2, 3)
    x, y = right
    b.part([Cap(x + 1, y + 11, x + 1, y - 17, 1.2)], 'wood', 1.8, 1.6, 3.6)
    b.part([Cap(x + 1, y - 17, x + 5, y - 21, 1.2), Cap(x + 1, y - 17, x - 3, y - 21, 1.2)], 'wood', 1.8, 1.6, 3.6)
    b.part([Ell(x + 1, y - 22, 3.8, 3.8)], 'storm', 3, 2, 4.4)
    x, y = left
    b.part([Poly([(x - 5, y - 6), (x + 3, y - 7), (x + 4, y + 6), (x - 4, y + 7)])], 'sheet', 2, 2.8, 3)
    for k in (-3, 0, 3):
        b.stroke([(x - 3, y + k), (x + 2, y + k - .4)], .45, 'blue', 3)
    b.part([Ell(0, -29, 13, 10)], 'skin', 5, 2.4, 2.6)
    lock = lambda u, v: .8 * math.sin(u * 1.3 + v * .3)
    b.part([Poly([(-13, -28), (-6, -23.6), (0, -25), (6, -23.6), (13, -28), (12, -18), (7, -12), (1, -5), (-5, -12), (-12, -18)])], 'sheet', 5, 2, 3.6, tex=lock)
    visage(b, mood, 0, -30.4, 5.4, 4.4, 'skin', False, 11.6, 3.6)
    b.part([Ell(0, -25.6, 2.6, 2.2)], 'coral', 2, 2.4, 3.4, shadow=False)
    b.part([Poly([(-13, -38), (-7, -50), (3, -58), (13, -54), (9, -51), (11, -38)])], 'plum', 6, 1.4, 4.4)
    b.part([Ell(0, -37, 20, 4)], 'plum', 3, 1.6, 4.2)
    b.part([Box(-11.6, -42.4, 10.8, -39, .6)], 'gold', 1.8, 2, 3.6, shadow=False)
    b.part([Poly([(math.cos(i * math.pi / 5 - 1.7) * (4 if i % 2 == 0 else 1.8) + 1, math.sin(i * math.pi / 5 - 1.7) * (4 if i % 2 == 0 else 1.8) - 48) for i in range(10)])], 'gold', 1.6, 3, 3)
    return b


def ranger(a, mood='', ox=CX, oy=FOOT, sc=1.0):
    b = Brush(a, ox, oy, sc, .08 if mood == 'act' else 0)
    b.part([Poly([(-10, -24), (10, -24), (19, -6), (12, -8), (6, -4), (-3, -7), (-10, -4), (-18, -7)])], 'pine', 5, 1, 3.6, tex=lambda u, v: .7 * math.sin(u * .8))
    boots(b, mood, 'wood', 'leaf', 6, 2.8)
    b.part([Poly([(-8, -22), (8, -22), (11, -7), (-11, -7)])], 'leaf', 4, 1.2, 3.8)
    b.part([Box(-10.6, -12, 10.6, -9, .6)], 'wood', 1.6, 1.8, 3)
    b.part([Poly([(-17, -24), (-18, -36), (-12, -46), (-2, -51), (8, -57), (7, -49), (14, -43), (18, -34), (17, -24), (8, -18), (-8, -18)])], 'leaf', 7, 1.2, 4.6)
    b.flat([Box(-13.4, -40, 13.4, -20, 8)], 'leaf', 0)
    b.part([Box(-12, -37, 12, -20.4, 7)], 'skin', 4, 2.2, 2.2, shadow=False, out='leaf')
    visage(b, mood, 0, -30, 5.6, 4.6, 'skin', True, 7.2, 4)
    b.part([Ell(0, -17.4, 2.6, 2.6)], 'gold', 2, 2, 4)
    for s in (-1, 1):
        if mood in ('', 'lose'):
            hx, hy, tx, ty = s * 14, -7, -s * 9, -20
        elif mood == 'win':
            hx, hy, tx, ty = s * 18, -30, s * 25, -47
        else:
            hx, hy, tx, ty = s * 19, -20, s * (30 if s > 0 else 27), -35
        n = math.hypot(tx - hx, ty - hy)
        ux, uy = (tx - hx) / n, (ty - hy) / n
        px, py = -uy, ux
        b.part([Cap(s * 10, -18, hx, hy, 2.4)], 'leaf', 2.4, 1.2, 3.6)
        b.part([Poly([(hx + px * 2.4, hy + py * 2.4), (tx - ux * 4 + px * 2.4, ty - uy * 4 + py * 2.4), (tx, ty), (tx - ux * 4 - px * 2.4, ty - uy * 4 - py * 2.4), (hx - px * 2.4, hy - py * 2.4)])], 'steel', 1.8, 2, 4)
        b.part([Cap(hx + px * 4, hy + py * 4, hx - px * 4, hy - py * 4, 1.3)], 'gold', 1.6, 2, 3.8)
        b.part([Ell(hx - ux * 3, hy - uy * 3, 3, 3)], 'skin', 2.4, 2, 3.4)
    return b


def dragon(a, kind, mood='', ox=CX, oy=FOOT, sc=1.0):
    ramp = {'rock': 'coral', 'paper': 'acid', 'scissors': 'storm'}[kind]
    b = Brush(a, ox, oy, sc, .06 if mood == 'act' else 0)
    lift = {'': 0, 'act': -7, 'win': -9, 'lose': 9}[mood]
    for s in (-1, 1):
        wing = [(s * 8, -22), (s * 17, -34 + lift), (s * 28, -38 + lift * 1.3), (s * 27, -28 + lift), (s * 30, -21 + lift), (s * 23, -19 + lift * .6), (s * 21, -12 + lift * .4), (s * 14, -14)]
        b.part([Poly(wing)], ramp, 3, .6, 3)
        for p in wing[2:7:2]:
            b.stroke([(s * 10, -21), (p[0] * .94, p[1] + 1)], .6, ramp, 4)
    b.part([Cap(8, -7, 17, -5, 4, 2.6), Cap(17, -5, 23, -10, 2.6, 1.2)], ramp, 3, 1.2, 4)
    if kind == 'rock':
        b.part([Poly([(20, -9), (21, -17), (24, -14), (28, -19), (27, -10), (23, -7)])], 'lava', 2.4, 3, 3)
    boots(b, mood, ramp, None, 7, 3.4)
    b.part([Ell(0, -14, 13, 12)], ramp, 6, 1.2, 4.4)
    b.part([Ell(0, -11.6, 8.4, 9)], 'cream', 4, 2, 2.8, shadow=False, out=ramp, tex=lambda u, v: -.9 if int(v + 60) % 4 == 0 else 0)
    limbs(b, mood, ramp, ramp, 11, -18, 2.2, 2.8)
    if kind == 'rock':
        b.part([Poly([(-12, -43), (-11, -52), (-6, -49), (-2, -59), (3, -50), (9, -55), (12, -43)])], 'lava', 5, 2.4, 3.6)
        for s in (-1, 1):
            b.part([Cap(s * 13, -41, s * 19, -49, 3, 1)], 'cream', 2, 1.8, 3.6)
    elif kind == 'paper':
        for s in (-1, 1):
            b.part([Cap(s * 10, -43, s * 17, -48, 3.2, 2.4), Cap(s * 17, -48, s * 14, -54, 2.4, 1)], 'cream', 2, 1.8, 3.6)
    else:
        for s in (-1, 1):
            b.part([Poly([(s * 7, -43), (s * 14, -50), (s * 11, -51), (s * 21, -60), (s * 18, -51), (s * 21, -50), (s * 13, -41)])], 'gold', 2.4, 2.2, 3.8)
    b.part([Ell(0, -34, 17, 13)], ramp, 7, 1.4, 4.8)
    b.part([Ell(0, -26.4, 13, 7.4)], ramp, 5, 1.8, 4)
    for s in (-1, 1):
        b.flat([Ell(s * 3.4, -29.4, 1.2, .9)], ramp, 0)
    visage(b, mood, 0, -36.6, 7, 5.2, ramp, kind != 'paper', 12.4, 6)
    if mood == '':
        for s in (-1, 1):
            b.flat([Poly([(s * 5.4, -24.6), (s * 3, -24.2), (s * 4.2, -21)])], 'cream', 6)
    if kind == 'paper':
        b.part([Cap(-7, -47, 6, -48, 2.8), Cap(-8, -47, -8, -43, 2), Cap(5, -47, 5, -44, 1.6)], 'acid', 2.4, 3, 3)
        b.part([Cap(9, -22, 9, -16, 1.5, 2.2)], 'acid', 2, 3.4, 3, shadow=False)
        for x, y, r in ((-23, -48, 3), (-19, -55, 2), (22, -45, 2.2)):
            b.part([Ell(x, y, r, r)], 'acid', 2, 3, 3.6)
    if kind == 'scissors':
        for ps in ([(-27, -44), (-23, -47), (-24, -50), (-19, -53)], [(23, -44), (27, -46), (25, -49), (29, -52)]):
            b.stroke(ps, 1.3, 'storm', 0)
            b.stroke(ps, .7, 'gold', 6)
    if kind == 'rock' and mood in ('act', 'win'):
        b.part([Cap(9, -23, 17, -24, 2.4, 4), Cap(17, -24, 24, -28, 4, 1)], 'lava', 3, 3, 3)
    return b


def robot(a, kind, mood='', ox=CX, oy=FOOT, sc=1.0, bandage=False):
    main, trim = {'rock': ('orange', 'stone'), 'paper': ('blue', 'sheet'), 'scissors': ('coral', 'steel')}[kind]
    b = Brush(a, ox, oy, sc, .06 if mood == 'act' else 0)
    for s in (-1, 1):
        k = s * 3 if mood == 'act' else 0
        b.part([Cap(s * 5, -14, s * 7 + k, -8, 2.8)], trim, 2.6, 1.2, 3.6)
        b.part([Poly([(s * 3.6 + k, -9), (s * 10 + k, -9), (s * 14 + k, -3), (s * 13.4 + k, -.6), (s * 3.6 + k, -.6)])], main, 4, 1.3, 4.4)
        b.part([Cap(s * 4.6 + k, -9, s * 10 + k, -9, 1)], trim, 1.4, 2, 3)
    b.part([Box(-9, -23, 9, -10, 4)], main, 5, 1.3, 4.4)
    b.part([Ell(0, -15, 3, 3)], 'core', 2.2, 2.6, 3.6)
    poses = {'': ((21, -15), (18, -11)), 'act': ((21, -24), (22, -20)), 'win': ((20, -36), (20, -36)), 'lose': ((17, -8), (17, -8))}[mood]
    for s, (x, y) in zip((-1, 1), poses):
        b.part([Cap(s * 8, -20, s * x, y, 2.4)], trim, 2.4, 1.2, 3.6)
        if kind == 'scissors':
            tilt = {'': 0, 'act': 3, 'win': 2, 'lose': 4}[mood]
            for side in (-1, 1):
                w = side * 3.6
                b.part([Poly([(s * x + side * .6, y), (s * x + w * 1.3, y - 7), (s * (x + tilt) + w * 1.5, y - 19), (s * (x + tilt) + side * .8, y - 9)])], 'steel', 1.8, 2, 4)
            b.part([Ell(s * x, y, 4.2, 4.2)], main, 3, 1.4, 4.2)
            b.part([Ell(s * x, y - .4, 1.5, 1.5)], 'gold', 1.4, 2.6, 3.4)
        elif s < 0 or mood in ('act', 'win'):
            up = mood == 'win'
            ex, ey = (s * x, y - 6) if up else (s * (x + 6), y - 1)
            b.part([Cap(s * (x - 2), y + (1 if up else 0), ex, ey, 4, 5)], main, 4, 1.3, 4.4)
            b.flat([Ell(ex + (0 if up else s * 3), ey - (3 if up else 0), 2.6 if up else 1.8, 1.8 if up else 2.8)], 'core', 4)
        else:
            b.part([Ell(s * x, y, 4, 4)], main, 3, 1.4, 4.2)
    if kind == 'rock':
        boulder(b, [(-18, -23), (-20, -34), (-15, -46), (-4, -52), (8, -51), (17, -44), (20, -33), (18, -23), (10, -19), (-10, -19)], 7, bright=.2)
        b.part([Box(-3, -53, 3, -42, 1)], 'orange', 2, 1.8, 4)
    elif kind == 'paper':
        b.part([Poly([(-17, -20), (-17, -52), (7, -52), (17, -42), (17, -20)])], 'sheet', 3, 2.4, 3.2)
        for y in (-48, -44.4):
            b.stroke([(-13, y), (4, y)], .5, 'blue', 4)
        b.part([Poly([(7, -52), (17, -42), (7.4, -41.6)])], 'blue', 3, 1.8, 3.6)
        for s in (-1, 1):
            b.part([Ell(s * 17.4, -31, 4, 5)], 'blue', 3, 1.4, 4.4)
            b.part([Ell(s * 18, -31, 1.7, 2.2)], 'core', 1.4, 3, 3, shadow=False)
    else:
        b.part([Ell(0, -33, 17, 15)], 'coral', 6, 1.4, 4.8)
        b.part([Poly([(-3, -40), (-2.4, -56), (3, -58), (3, -40)])], 'gold', 2.2, 1.8, 4)
        for s in (-1, 1):
            b.part([Ell(s * 16.6, -31, 3.4, 4.6)], 'steel', 2.6, 1.4, 4.2)
    b.part([Box(-13, -39, 13, -21, 6.4)], 'skin', 4, 2.6, 2.2, out=main)
    visage(b, mood, 0, -31.4, 5.8, 4.8, 'skin', kind != 'paper', 8, 4.4)
    return b


def plasters(b):
    for x0, y0, x1, y1 in ((-11, -43, -4, -40), (5, -9, 11, -12), (6, -38, 12, -40)):
        b.part([Cap(x0, y0, x1, y1, 2)], 'roof', 2, 3, 3)
        b.flat([Ell((x0 + x1) / 2, (y0 + y1) / 2, 1.4, 1.2)], 'coral', 5)


def frog(a):
    b = Brush(a, CX, FOOT)
    for s in (-1, 1):
        b.part([Ell(s * 15, -8, 8, 7)], 'leaf', 4, 1.4, 4)
        b.part([Cap(s * 13, -2.4, s * 21, -2.4, 2.4)], 'leaf', 2.4, 1.6, 4)
    b.part([Ell(0, -14, 17, 13)], 'leaf', 7, 1.6, 4.6, tex=lambda u, v: .8 if hash2(u // 3, v // 3, 6) > .86 else 0)
    b.part([Ell(0, -8.6, 11, 7)], 'cream', 4, 2.2, 2.8, shadow=False, out='leaf')
    for s in (-1, 1):
        b.part([Ell(s * 8.6, -26, 7, 7)], 'leaf', 4, 1.6, 4.4)
        eye(b, s * 8.6, -26.6, 5, 5.2, '', (-s, .4), 0, 'leaf', (2.6, 1.9), 'leaf')
        b.flat([Ell(s * 13, -16, 2.2, 1.3)], 'coral', 5)
    b.stroke([(-10, -17), (-5, -14), (5, -14), (10, -17)], .8, 'leaf', 0)
    b.part([Cap(1, -42, 9, -46, 2.6, 1.4)], 'coral', 2.4, 1.6, 4)
    b.part([Sub(Ell(0, -33, 9, 8), Box(-20, -32, 20, 0))], 'steel', 4, 1.4, 4.4)
    b.part([Cap(-9.6, -32, 9.6, -32, 1.3)], 'gold', 1.4, 2, 3.6)
    return b


def slimed(a):
    b = dragon(a, 'rock', 'lose')
    glob = lambda u, v: .9 if hash2(u // 3, v // 3, 8) > .9 else 0
    b.part([Ell(0, -2, 26, 4)], 'acid', 3, 2, 4)
    b.part([Ell(0, -50, 17, 7), Cap(-15, -48, -16, -30, 4.4, 3), Cap(-6, -48, -6, -42, 3.4, 3), Cap(4, -48, 4, -44, 3, 2.6), Cap(14, -48, 16, -24, 4.4, 3.4)], 'acid', 5, 2.2, 4, tex=glob)
    for s in (-1, 1):
        eye(b, s * 5, -51, 2.6, 2.8, 'win')
    return b


def folded(a):
    b = robot(a, 'rock', 'lose')
    b.part([Poly([(-22, -24), (0, -13), (22, -24), (22, -3), (-22, -3)])], 'sheet', 4, 2.2, 3.6)
    b.stroke([(-22, -3), (-5, -14)], .6, 'sheet', 1)
    b.stroke([(22, -3), (5, -14)], .6, 'sheet', 1)
    b.part([Ell(0, -11.6, 4.2, 4.2)], 'coral', 3, 1.8, 4)
    for s in (-1, 1):
        eye(b, s * 11, -8, 2.8, 2.8, 'win')
    return b


def tick_hat(a, name):
    b = Brush(a, 30, 60)
    if name == 'medieval':
        b.part([Poly([(-8, -39), (-9.4, -52), (-4.4, -46), (0, -55), (4.4, -46), (9.4, -52), (8, -39)])], 'gold', 3, 1.8, 4.2, out='brass')
        for x, r in ((-4.6, 'coral'), (0, 'storm'), (4.6, 'coral')):
            b.part([Ell(x, -42, 1.3, 1.5)], r, 1.2, 3, 3, shadow=False)
    if name == 'dragon':
        for s in (-1, 1):
            b.part([Cap(s * 4.6, -38, s * 8, -48, 3, 2.2), Cap(s * 8, -48, s * 4.6, -56, 2.2, .8)], 'cream', 2.4, 1.6, 4, out='roof', tex=lambda u, v: -.8 if int(-v) % 4 == 0 else 0)
    if name == 'robot':
        b.part([Sub(Ell(0, -25, 16.6, 17), Box(-30, -32, 30, 10))], 'blue', 4, 1.6, 4.4)
        b.part([Box(-2.4, -49, 2.4, -34, 1)], 'core', 1.8, 2, 4)


def secret(a):
    b = card_frame(a)
    for y in range(4, CH - 4):
        for x in range(4, CW - 4):
            u, v = x + .5 - CW / 2, y + .5 - CH / 2
            d = math.hypot(u / 23, v / 36)
            swirl = (math.hypot(u, v) * .5 + math.atan2(v, u) * 3) % 6.28
            a.put(x, y, 'plum', clamp(3.6 - d * 2.6 + (.8 if swirl < 2 else 0) + (3 if hash2(x, y, 9) > .985 else 0), 0, 6))
    e = Brush(a, CW / 2, CH / 2 + 2)
    e.part([Cap(p[0], p[1], q[0], q[1], 3.2) for p, q in zip([(-8, -11), (-6, -17), (0, -19), (7, -17), (9, -11), (6, -5), (0, -1), (0, 4)], [(-6, -17), (0, -19), (7, -17), (9, -11), (6, -5), (0, -1), (0, 4), (0, 4)])] + [Ell(0, 14, 3.8, 3.8)], 'gold', 3, 2, 4)
    studs(b)


def orb(a):
    Brush(a, 9, 9).part([Ell(0, 0, 6.6, 6.6)], 'core', 5, 2, 4.6)


def shot(a):
    Brush(a, 7, 6).part([Ell(0, 0, 5, 3.8)], 'gold', 3, 3, 3.4)


CAST = {
    'medieval': {'rock': warrior, 'paper': mage, 'scissors': ranger},
    'dragon': {k: (lambda a, *r, k=k, **o: dragon(a, k, *r, **o)) for k in ('rock', 'paper', 'scissors')},
    'robot': {k: (lambda a, *r, k=k, **o: robot(a, k, *r, **o)) for k in ('rock', 'paper', 'scissors')},
}
WRAPPED = {'medieval': frog, 'dragon': slimed, 'robot': folded}


def setting(a, name, kind):
    if name == 'medieval' and kind == 'paper':
        return vista(a, 'paper')
    for y in range(4, 62):
        for x in range(4, CW - 4):
            n, d = hash2(x, y, 3) - .5, bayer(x, y) * .7
            floor = y > 49
            if name == 'medieval' and kind == 'rock':
                row = y // 6
                seam = y % 6 == 0 or (x + row % 2 * 5) % 10 == 0
                window = abs(x - 28) < 9 and y > 8 and (y > 17 or math.hypot(x - 28, y - 17) < 9) and y < 38
                q = ('blue', 2.6 + y * .05 + d) if window else ('stone', 2.7 - seam * 1.1 + (hash2((x + row % 2 * 5) // 10, row, 2) - .5) + n * .4)
                if floor:
                    q = ('wood', 2.8 - ((x + y) % 9 == 0) + n * .5)
            elif name == 'medieval':
                q = ('haze', 3 + y * .03 + d)
                for tx, w in ((9, 4), (22, 2.4), (39, 3), (50, 4)):
                    if abs(x - tx) < w:
                        q = ('wood', 2 - (x - tx) / w + n)
                if y < 16 + 6 * noise(x * .3, 1, 4) or y > 46:
                    q = ('leaf', 2.4 + (noise(x * .5, y * .5, 7) - .5) * 4)
            elif name == 'dragon' and kind == 'rock':
                cave = (noise(x * .16, y * .16, 5) - .5) * 3
                q = ('ember', 2 + cave - abs(x - 28) * .02)
                if y > 43 + 3 * math.sin(x * .4):
                    q = ('lava', 4 - (y - 43) * .12 + math.sin(x * .7 + y) + d)
                elif y > 34:
                    q = (q[0], q[1] + (y - 34) * .14)
            elif name == 'dragon' and kind == 'paper':
                q = ('plum', 1.2 + y * .035 + d)
                if y > 40 + 2 * math.sin(x * .3):
                    q = ('acid', 2 + math.sin(x * .5 + y * .9) + (y - 40) * .04 + d)
                for bx, by, r in ((13, 34, 3), (44, 26, 4), (36, 12, 2.4), (10, 14, 2)):
                    k = math.hypot(x - bx, y - by)
                    if k < r:
                        q = ('acid', 5 - (x - bx + y - by) * .5)
            elif name == 'dragon':
                q = ('blue', 1 + noise(x * .13, y * .2, 9) * 3 + d)
                for ps in (((14, 4), (9, 18), (15, 18), (8, 36)), ((44, 4), (48, 14), (42, 16), (49, 32))):
                    if min(Cap(*p, *r, .8)[0](x, y) for p, r in zip(ps, ps[1:])) < 0:
                        q = ('gold', 6)
                if floor:
                    q = ('stone', 2.2 + n * 1.5)
            else:
                ramp = {'rock': 'plate', 'paper': 'teal', 'scissors': 'plum'}[kind]
                seam = x % 12 == 4 or y % 14 == 6
                rivet = x % 12 in (6, 2) and y % 14 in (8, 4)
                q = (ramp, 2.6 + y * .015 - seam * 1.2 + rivet * 1.8 + d * .6)
                gear = math.hypot(x - 28, y - 26)
                teeth = 20 + (2.6 if int(math.atan2(y - 26, x - 28) / math.tau * 12 + 12.5) % 2 else 0)
                if 12 < gear < teeth:
                    q = ('brass', 2 + (28 - x + 26 - y) * .05 + d)
                if floor:
                    q = ('gold', 4) if (x + y) % 12 < 6 else ('ink', 1)
                    if y > 54:
                        q = ('plate', 3 + n)
            a.put(x, y, *q)
    for y in range(4, 62):
        a.add(4, y, -1.4)
        a.add(CW - 5, y, -.6)
    for x in range(4, CW - 4):
        a.add(x, 4, -1.4)
        a.add(x, 5, -.7)


def portrait(a, name, kind, full):
    b = card_frame(a)
    setting(a, name, kind)
    b.part([Box(3, 63, CW - 3, CH - 4, 2)], 'cream', 2, 3, 2.4, out='brass')
    if full:
        for i in range(-20, 21):
            for j in range(-3, 4):
                if (i / 20) ** 2 + (j / 3.4) ** 2 < 1:
                    a.add(CW / 2 + i, 58 + j, -1.3)
        CAST[name][kind](a, '', CW / 2, 61, .9)
    studs(b, (4.5,))


def cast_sprites(name):
    out = {}
    make = lambda key, w, h, fn: out.__setitem__(key, sprite(fn, w, h).pixels())
    for kind, fn in CAST[name].items():
        for mood in MOODS:
            make(pose_key(kind, mood), FW, FH, lambda a: fn(a, mood))
        make(f'card-{kind}', CW, CH, lambda a: portrait(a, name, kind, True))
        make(f'card-{kind}-empty', CW, CH, lambda a: portrait(a, name, kind, False))
    make('paper-bandaged', FW, FH, lambda a: plasters(CAST[name]['paper'](a, 'lose')))
    make('rock-wrapped', FW, FH, WRAPPED[name])
    make('tick-hat', 60, 64, lambda a: tick_hat(a, name))
    if name == 'robot':
        make('orb', 18, 18, orb)
        make('shot', 14, 12, shot)
    return out
