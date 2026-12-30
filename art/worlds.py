from grade import *
from cast import RAMPS


def recolour(a, y0, old, fn):
    for y in range(y0, H):
        for x in range(W):
            q = a.p[y][x]
            if q and q[0] == old:
                a.p[y][x] = fn(x, y, q[1])


def castle(a, x, base, s):
    b = Brush(a, x, base, s)
    stone = lambda u, v: (.4 if (int(v + 200) // 4 + int(u + 200) // 6) % 3 == 0 else 0) - (.8 if int(v + 200) % 5 == 0 else 0)
    crown = lambda x0, x1, y: [Box(k, y - 3.4, k + 2.6, y + 1) for k in [x0 + i * 4.6 for i in range(int((x1 - x0) / 4.6) + 1)]]
    b.part([Box(-24, -48, -8, 0)] + crown(-24, -10, -48), 'stone', 6, 1.6, 4, tex=stone)
    b.part([Box(-70, -20, 70, 3)] + crown(-70, 68, -20), 'stone', 4, 1.5, 3.8, tex=stone)
    for tx, top, w, roof in ((-36, -38, 7, 'blue'), (6, -40, 8, 'blue'), (27, -30, 6.4, 'plum'), (-62, -32, 6.4, 'plum'), (58, -34, 7, 'blue')):
        b.part([Box(tx - w, top, tx + w, 3)], 'stone', 6, 1.6, 4, tex=stone)
        b.part([Poly([(tx - w - 2.4, top + 1), (tx, top - w * 2.5), (tx + w + 2.4, top + 1)])], roof, 6, 1.2, 4, tex=lambda u, v: -.7 if int(v + 200) % 4 == 0 else 0)
        b.stroke([(tx, top - w * 2.5 - 6), (tx, top - w * 2.5)], .5, 'brass', 3)
        b.flat([Poly([(tx, top - w * 2.5 - 6), (tx + 6, top - w * 2.5 - 4), (tx, top - w * 2.5 - 2)])], 'coral', 4)
        b.flat([Box(tx - 1.5, top + 7, tx + 1.5, top + 13, 1.4)], 'gold', 4)
    b.flat([Box(-18, -38, -14.6, -31, 1.6)], 'gold', 4)
    b.part([Box(-7, -14, 5, 6, 5)], 'wood', 3, .8, 2.6, out='stone')
    for u in (-4, -1, 2):
        b.stroke([(u, -12), (u, 3)], .4, 'wood', 0)


def volcano(a, x, base, s):
    b = Brush(a, x, base, s)
    rough = lambda u, v: (noise(u * .3 + 40, v * .22 + 40, 5) - .5) * 2.6
    b.part([Poly([(-66, 4), (-40, -16), (-22, -38), (-12, -52), (-5, -49), (4, -53), (12, -50), (24, -32), (42, -12), (66, 4)])], 'ember', 22, 1.3, 3.8, tex=rough)
    b.part([Ell(0, -50.4, 12, 3)], 'lava', 2, 4, 2, out='ember')
    for ps in ([(-4, -49), (-7, -38), (-2, -28), (-9, -16), (-6, 0)], [(6, -48), (9, -36), (17, -26), (16, -16), (27, -4)], [(-2, -28), (5, -20), (3, -8)]):
        b.part([Cap(*p, *q, 1.2, 1.8) for p, q in zip(ps, ps[1:])], 'lava', 1.6, 3, 2.6, out='ember')
    for px, py, r in ((-3, -60, 7), (6, -66, 9), (-5, -72, 7), (12, -76, 6)):
        X, Y = b.fwd(px, py)
        leaf_blob(a, int(X), int(Y), r * s, 'ember', 2.4, px)


def factory(a, x, base, s):
    b = Brush(a, x, base, s)
    plates = lambda u, v: -.7 if int(v + 200) % 7 == 0 or int(u + 200) % 11 == 0 else 0
    for tx, top, w in ((-58, -40, 5), (-44, -50, 5), (22, -56, 6), (38, -44, 5)):
        b.part([Box(tx - w, top, tx + w, 2)], 'plate', 6, 1.4, 4, tex=plates)
        b.part([Box(tx - w - 1, top - 3, tx + w + 1, top + 1, 1)], 'orange', 2, 1.8, 3.8)
        b.part([Box(tx - w, top + 7, tx + w, top + 10)], 'coral', 2, 1.8, 3.4)
        for i in range(4):
            X, Y = b.fwd(tx + i * 4, top - 8 - i * 6)
            leaf_blob(a, int(X), int(Y), (3.4 + i * 1.2) * s, 'cloud', 2.8, i + tx)
    b.part([Poly([(-34, 2), (-34, -26), (-22, -34), (-22, -26), (-10, -34), (-10, -26), (2, -34), (2, -26), (14, -34), (14, 2)])], 'steel', 5, 1.1, 3.6, tex=plates)
    b.part([Box(-72, -18, 72, 3)], 'plate', 4, 1.3, 3.6, tex=plates)
    for k in range(-66, 70, 11):
        b.flat([Box(k, -13, k + 5, -8, .6)], 'gold', 4)
    teeth = [(math.cos(i * math.tau / 32) * (13 if i % 4 < 2 else 10) - 10, math.sin(i * math.tau / 32) * (13 if i % 4 < 2 else 10) - 15) for i in range(32)]
    b.part([Poly(teeth)], 'brass', 4, 1.6, 4)
    b.part([Ell(-10, -15, 4.4, 4.4)], 'core', 2.4, 2.4, 3.6, out='brass')


def crystal(a, x, base, h, ramp, lean=0):
    b = Brush(a, x, base)
    facet = lambda u, v: 1.1 if u < lean * v / -h else -.9
    b.part([Poly([(-h * .17, 0), (-h * .2 + lean * .6, -h * .7), (lean, -h), (h * .17 + lean * .6, -h * .66), (h * .16, 0)])], ramp, 3, 2, 2.6, tex=facet)


def brazier(a, x, y):
    b = Brush(a, x, y)
    a.add(x - 4, y + 1, -1)
    b.part([Poly([(-4, 0), (-2.4, -24), (2.4, -24), (4, 0)])], 'pave', 3, 1.2, 3.8)
    b.part([Poly([(-8, -32), (8, -32), (5, -24), (-5, -24)])], 'brass', 3, 1.4, 4)
    b.part([Poly([(-6, -32), (-7, -39), (-3, -37), (0, -47), (3, -38), (7, -41), (6, -32)])], 'lava', 4, 3, 3)


def nest(a, x, y, ramp):
    b = Brush(a, x, y)
    b.part([Ell(0, 0, 13, 5)], 'wood', 4, 1, 3.4, tex=lambda u, v: 1.4 * math.sin(u * 1.7 + v * 2))
    for dx, r in ((-5, ramp), (5, 'cream')):
        b.part([Ell(dx, -6, 4.8, 6.4)], r, 4, 1.8, 4, tex=lambda u, v: -.9 if hash2(u // 2, v // 2, 7) > .8 else 0)


def pipe(a, x, y0, y1, r):
    b = Brush(a, x, 0)
    b.part([Box(-r, y0, r, y1)], 'steel', r, 1, 4)
    for y in range(y0 + 16, y1, 34):
        b.part([Box(-r - 2, y, r + 2, y + 5, 1)], 'brass', 3, 1.4, 4)


def lamp(a, x, y):
    b = Brush(a, x, y)
    b.part([Box(-2, -44, 2, 0)], 'steel', 2, 1.2, 4)
    b.part([Box(-5, -3, 5, 1, 1)], 'plate', 2, 1.4, 3.6)
    b.part([Ell(0, -48, 6, 6)], 'gold', 4, 3, 3.6, out='steel')
    b.part([Box(-6, -43.6, 6, -41, 1)], 'plate', 1.6, 1.6, 3.6)


def terrain(name, hy, cx, cy, rx, ry, dais, size, landmark):
    a, rnd = Art(W, H), random.Random(7)
    back, near = {'medieval': ('far', 'haze'), 'dragon': ('plum', 'ember'), 'robot': ('far', 'plate')}[name]
    ridge(a, hy - 8, 34 * size, .035, 11, back, 2.3, hy + 4, 7 if name == 'medieval' else 0)
    ridge(a, hy - 2, 18 * size, .05, 23, near, 2.2, hy + 6, 0)
    {'medieval': castle, 'dragon': volcano, 'robot': factory}[name](a, landmark, hy + 3, size)
    ground(a, hy)
    path(a, landmark - 7, hy + 1, cx, int(cy - ry + 6), 4, 17)
    if name == 'dragon':
        recolour(a, hy, 'grass', lambda x, y, t: ('lava', 3.6 + noise(x * .3, y * .3, 3)) if .485 < noise(x * .055, y * .09, 41) < .505 else ('ember', t + .1))
        recolour(a, hy, 'dirt', lambda x, y, t: ('lava', t + .5 + math.sin(y * .6 + x * .2) * .6))
    if name == 'robot':
        def plate(x, y, t):
            z = math.sqrt((y - hy + 6) * 9)
            col = (x - cx) / (.55 + (y - hy) / 260)
            edge = z % 9 < .55 or col % 26 < 1.4
            return 'plate', 2.7 + (t - 2.55) * .45 + (hash2(int(z // 9), int(col // 26), 3) - .5) * .8 - edge * 1.3
        recolour(a, hy, 'grass', plate)
        recolour(a, hy, 'dirt', lambda x, y, t: ('gold', 3.4) if (y - hy) % 8 < 3 else ('ink', 2 + (t - 3.7) * .3))
    disc(a, cx, cy, rx, ry, 6, ((0, 1), (.33, 9), (.635, 16), (.82, 22)))
    for x, y, w, h in dais:
        disc(a, x, y, w, h, 4, ((0, 1), (.62, 10)), False, x)
    return a, rnd


def world(name, home):
    hy = HOME_HY if home else PLAY_HY
    cx, cy, rx, ry = (97, 275, 92, 34) if home else (97, 206, 90, 66)
    dais = () if home else ((97, 119, 33, 11), (45, 290, 33, 10))
    size = 1.3 if home else .8
    a, rnd = terrain(name, hy, cx, cy, rx, ry, dais, size, 134 if home else 146)
    outside = lambda x, y: math.hypot((x - cx) / (rx + 6), (y - cy - 3) / (ry + 9)) > 1 and all(math.hypot((x - q[0]) / (q[2] + 5), (y - q[1] - 2) / (q[3] + 7)) > 1 for q in dais)
    if name == 'medieval':
        tufts(a, hy, 330, rnd, lambda x, y: outside(x, y) and y > hy + 8 and a.p[min(H - 1, y)][min(W - 1, x)][0] == 'grass')
        flowers(a, ((18, hy + 66, 'cream'), (180, hy + 68, 'coral'), (176, 326 if home else 288, 'plum')), rnd)
        trees = ((0, 150, 22, 30, 2.6), (198, 226, 14, 20, 2.4)) if home else ((-2, 66, 20, 26, 2.6), (196, 142, 12, 16, 2.4), (0, 142, 12, 14, 2.4), (196, 262, 12, 16, 2.6))
        frame_trees(a, rnd, 0, 0, trees)
        if not home:
            for x in (30, 164):
                post(a, x, 140, 46)
            bunting(a, 30, 95, 164, 95, 12, 11)
    if name == 'dragon':
        recolour(a, hy, 'grass', lambda x, y, t: ('ember', t))
        ledge = hy + 40
        for x, y, h, ramp, lean in ((4, ledge, 54, 'plum', 5), (17, ledge + 8, 32, 'storm', 6), (192, ledge - 4, 46, 'plum', -5), (180, ledge + 6, 26, 'acid', -6), (194, 280, 34, 'storm', -4), (-1, 262, 34, 'plum', 4)):
            crystal(a, x, y, h, ramp, lean)
        if home:
            nest(a, 22, 330, 'coral')
            nest(a, 174, 330, 'storm')
        else:
            brazier(a, 32, 146)
            brazier(a, 163, 146)
            nest(a, 106, 297, 'acid')
    if name == 'robot':
        recolour(a, hy, 'grass', lambda x, y, t: ('teal', t + 1))
        for side, x in ((1, 3), (-1, 192)):
            pipe(a, x, hy - 74 if home else 40, hy + 66, 7)
            pipe(a, x + side * 14, hy - 40 if home else 66, hy + 58, 4)
        if not home:
            lamp(a, 34, 146)
            lamp(a, 161, 146)
        for x in range(W):
            for y in range(H - 118, H):
                if home and y in range(334, 340):
                    a.put(x, y, 'gold' if (x + y) % 12 < 6 else 'ink', 4 if (x + y) % 12 < 6 else 1)
    return a


LIGHTS = {'medieval': ((39, 103, 62, 1.5), (173, 103, 62, 1.5), (97, 206, 110, .8)), 'dragon': ((32, 106, 64, 1.7), (163, 106, 64, 1.7), (146, 52, 60, 1.2), (97, 206, 110, .8)), 'robot': ((34, 98, 60, 1.5), (161, 98, 60, 1.5), (97, 206, 110, .8))}


def world_images(name):
    play = world(name, False)
    out = {'land-' + k: play.pixels(GRADE[k], LIGHTS[name] if k == 'night' else ()) for k in GRADE}
    out['land-home'] = world(name, True).pixels(GRADE['dusk'])
    return out
