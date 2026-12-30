from px import *

RAMPS['win'] = [rgb(c) for c in '#12163c #191d4a #222858 #2c3566 #384474 #465684 #586c94'.split()]


def ring(cx, cy, rx, ry, a0=0, a1=360, n=18):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


LETTERS = {
    'A': (10, [[(0, 14), (5, 0), (10, 14)], [(2, 9.4), (8, 9.4)]]),
    'B': (8, [[(0, 0), (0, 14)], [(0, 0), (4, 0)] + ring(4, 3.4, 3.4, 3.4, -90, 90, 8) + [(0, 6.8), (4.4, 6.8)] + ring(4.4, 10.4, 3.8, 3.6, -90, 90, 8) + [(0, 14)]]),
    'C': (9, [ring(5, 7, 5, 7, -48, -312)]),
    'D': (8.4, [[(0, 0), (0, 14)], [(0, 0), (3, 0)] + ring(3, 7, 5.4, 7, -90, 90, 10) + [(0, 14)]]),
    'E': (7, [[(7, 0), (0, 0), (0, 14), (7, 14)], [(0, 6.8), (5.4, 6.8)]]),
    'F': (7, [[(7, 0), (0, 0), (0, 14)], [(0, 6.8), (5.4, 6.8)]]),
    'G': (9.4, [ring(5, 7, 5, 7, -48, -330) + [(9.4, 7.8), (5.6, 7.8)]]),
    'H': (8.6, [[(0, 0), (0, 14)], [(8.6, 0), (8.6, 14)], [(0, 7), (8.6, 7)]]),
    'I': (1, [[(.5, 0), (.5, 14)]]),
    'K': (8.4, [[(0, 0), (0, 14)], [(8, 0), (0, 8)], [(3, 5.6), (8.4, 14)]]),
    'L': (7, [[(0, 0), (0, 14), (7, 14)]]),
    'M': (11, [[(0, 14), (.8, 0), (5.5, 9), (10.2, 0), (11, 14)]]),
    'N': (9, [[(0, 14), (0, 0), (9, 14), (9, 0)]]),
    'O': (10, [ring(5, 7, 5, 7)]),
    'P': (8, [[(0, 14), (0, 0), (4, 0)] + ring(4, 4, 4, 4, -90, 90, 8) + [(0, 8)]]),
    'R': (8.4, [[(0, 14), (0, 0), (4, 0)] + ring(4, 3.8, 4, 3.8, -90, 90, 8) + [(0, 7.6)], [(3.6, 7.6), (8.4, 14)]]),
    'S': (8, [ring(4, 3.6, 4, 3.6, -30, -270, 9) + ring(4, 10.5, 4, 3.5, -90, 150, 9)]),
    'T': (9, [[(0, 0), (9, 0)], [(4.5, 0), (4.5, 14)]]),
    'W': (13, [[(0, 0), (3, 14), (6.5, 3), (10, 14), (13, 0)]]),
    'Z': (8, [[(0, 0), (8, 0), (0, 14), (8, 14)]]),
    '!': (1, [[(.5, 0), (.5, 8.6)], [(.5, 13.6), (.5, 14)]]),
    '0': (8, [ring(4, 7, 4, 7)]),
    '1': (4, [[(0, 3), (3.4, 0), (3.4, 14)]]),
    '5': (8, [[(7.4, 0), (1, 0), (.4, 6.4)] + ring(4, 9.8, 4, 4.2, -120, 150, 10)]),
    '9': (8, [ring(4, 4.2, 4, 4.2), [(8, 4.2), (7.4, 9.4), (3, 14)]]),
    ' ': (4, []),
}


def lettering(rows, size=1.0, weight=1.7, gap=4.6, ramp='gold', pad=6, step=None, w=None, arc=0, halo='plum'):
    step = step or 19 * size
    sizes = [r[1] if isinstance(r, tuple) else size for r in rows]
    rows = [r[0] if isinstance(r, tuple) else r for r in rows]
    widths = [sum(LETTERS[c][0] + gap for c in r) * z - gap * z for r, z in zip(rows, sizes)]
    w = w or int(max(widths) + pad * 2)
    ys, y = [], pad + arc
    for z in sizes:
        ys.append(y)
        y += 14 * z + step * .34
    a = Art(w, int(y - step * .34 + pad + 2))
    strokes = []
    for r, z, wd, y in zip(rows, sizes, widths, ys):
        x = (w - wd) / 2
        for c in r:
            lw, polys = LETTERS[c]
            u = (x + lw * z / 2 - w / 2) / (w / 2)
            lift = -arc * (1 - u * u)
            caps = []
            for poly in polys:
                for (ax, ay), (bx, by) in zip(poly, poly[1:]):
                    thin = .74 if abs(by - ay) < abs(bx - ax) * .5 else 1
                    caps.append(Cap(x + ax * z, y + lift + ay * z, x + bx * z, y + lift + by * z, weight * z * thin))
            if caps:
                strokes.append((caps, y + lift, 14 * z))
            x += (lw + gap) * z
    b = Brush(a)
    big = [(lambda f: (lambda u, v: f(u, v) - 2.6))(f) for caps, _, _ in strokes for f, _ in caps]
    boxes = [bb for caps, _, _ in strokes for _, bb in caps]
    fat = [(f, (bb[0] - 3, bb[1] - 3, bb[2] + 3, bb[3] + 3)) for f, bb in zip(big, boxes)]
    for (x, y), d in b.field(fat).items():
        if d <= 0:
            a.put(x, y, halo, 0)
            a.put(x, y + 1, halo, 0)
    for caps, y0, h in strokes:
        g = b.field(caps)
        ins = {k for k, d in g.items() if d <= 0}
        for x, y in ins:
            k = (y - y0) / h
            t = 5.6 - k * 3.4 + (.5 if k < .46 else -.35) + bayer(x, y) * .55
            if (x, y - 1) not in ins or (x - 1, y) not in ins:
                t += 1.4
            if (x, y + 1) not in ins or (x + 1, y) not in ins:
                t -= 1.5
            a.put(x, y, ramp, clamp(t, 1, 6))
    return a


def frame(a):
    n = 24
    for y in range(n):
        for x in range(n):
            d = min(x, y, n - 1 - x, n - 1 - y)
            corner = min(x, n - 1 - x) + min(y, n - 1 - y)
            if corner < 2:
                continue
            lit = min(x, y) < min(n - 1 - x, n - 1 - y)
            if d == 0 or corner == 2:
                a.put(x, y, 'brass', 0)
            elif d == 1:
                a.put(x, y, 'brass', 5 if lit else 2)
            elif d == 2:
                a.put(x, y, 'brass', 3.6 if lit else 3)
            elif d == 3:
                a.put(x, y, 'brass', 1 if lit else 4.6)
            elif d == 4:
                a.put(x, y, 'win', 0)
    b = Brush(a)
    for x in (4, n - 4):
        for y in (4, n - 4):
            b.part([Ell(x, y, 3, 3)], 'gold', 2.2, 1.8, 4, out='brass')


def weave(a):
    for y in range(a.h):
        for x in range(a.w):
            k = y / a.h
            t = 4.4 - 3.6 * k + bayer(x, y) * .8
            u, v = (x + y) % 12, (x - y) % 12
            if u == 0 or v == 0:
                t += .55
            a.put(x, y, 'win', clamp(t, 0, 6))


def pointer(a, down):
    b = Brush(a, 8, 8, 1, math.pi / 2 if down else 0)
    b.part([Cap(-6, 0, 0, 0, 1.2)], 'brass', 2, 2, 4)
    b.part([Ell(-5.4, 0, 2.2, 2.2)], 'gold', 2, 2, 4, out='brass')
    b.part([Poly([(-.6, -5), (7, 0), (-.6, 5), (1, 0)])], 'gold', 2.6, 2.2, 4, out='brass')


def puff(a):
    Brush(a, 15, 15).part([Ell(-4, 2, 8, 7), Ell(4, 1, 9, 8), Ell(0, -4, 8, 7)], 'cream', 7, 2, 4, out='cream')


def star(a, r=6.4):
    ps = [(math.cos(i * math.pi / 5 - math.pi / 2) * (r if i % 2 == 0 else r * .46), math.sin(i * math.pi / 5 - math.pi / 2) * (r if i % 2 == 0 else r * .46)) for i in range(10)]
    Brush(a, a.w / 2, a.h / 2).part([Poly(ps)], 'gold', 3, 2.2, 4)


def burst(a, k):
    c = a.w / 2
    for y in range(a.h):
        for x in range(a.w):
            u, v = x + .5 - c, y + .5 - c
            ang, d = math.atan2(v, u), math.hypot(u, v)
            spike = abs(((ang / math.tau * 11 + k * .3) % 1) * 2 - 1)
            r = c * (.46 + .5 * spike ** 1.6 * (.7 + .3 * hash2(int((ang / math.tau + .5) * 11), k)))
            inner = r * (.0 if k == 0 else .5)
            if inner < d < r:
                a.put(x, y, 'gold' if d > r * .72 else 'cream', 4 if d > r * .86 else 5 if d > r * .72 else 6)


def slash(a):
    for i in range(400):
        k = i / 399
        x, y = 4 + k * 56, 50 - k * 42 - math.sin(k * math.pi) * 6
        w = math.sin(k * math.pi) * 3.4
        for j in range(-int(w) - 1, int(w) + 2):
            a.put(x + j * .5, y + j, 'cream' if abs(j) < w * .6 else 'blue', 6 if abs(j) < w * .6 else 4)


def shadow(a):
    for y in range(a.h):
        for x in range(a.w):
            if ((x + .5 - a.w / 2) / (a.w / 2)) ** 2 + ((y + .5 - a.h / 2) / (a.h / 2)) ** 2 < 1:
                a.put(x, y, 'ink', 0)


WORDS = {
    'classic': {'BONK': 'gold', 'SNIP': 'steel', 'FLAP': 'cream', 'OOF': 'coral', 'SPLAT': 'gold', 'WRAP': 'cream', 'SLAP': 'coral', 'OW OW': 'coral', 'CLINK': 'steel', 'LET GO': 'cream', 'STOMP': 'gold', 'POP': 'coral'},
    'medieval': {'CLONK': 'steel', 'SLASH': 'steel', 'RIBBIT': 'leaf'},
    'dragon': {'ROAST': 'coral', 'ZAP': 'gold', 'SPLOSH': 'leaf'},
    'robot': {'CLANG': 'steel', 'SLICE': 'coral', 'FOLDED': 'cream', 'PEW PEW': 'gold'},
}
