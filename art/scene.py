from px import *

W, H = 195, 422


def leaf_blob(a, x, y, r, ramp, tone, seed=0):
    for j in range(-int(r) - 1, int(r) + 2):
        for i in range(-int(r) - 1, int(r) + 2):
            ang = math.atan2(j, i)
            rr = r * (.82 + .18 * math.sin(ang * 5 + seed))
            d = math.hypot(i, j * 1.12)
            if d <= rr:
                lit = (-i * .55 - j * .8) / r
                a.put(x + i, y + j, ramp, clamp(tone + lit * 1.35 + (hash2(x + i, y + j, 3) - .5) * .9 - (1.1 if d > rr - 1 and lit < 0 else 0), 0, 6))


def canopy(a, cx, cy, rx, ry, ramp='leaf', tone=2.6, rnd=random, dense=1.0, r=4):
    for j in range(-int(ry), int(ry) + 1):
        for i in range(-int(rx), int(rx) + 1):
            if (i / rx) ** 2 + (j / ry) ** 2 < .86:
                a.put(cx + i, cy + j, ramp, 0 if hash2(i, j, 5) < .6 else 1)
    spots = []
    for _ in range(int(rx * ry * .16 * dense)):
        t, q = rnd.random() * math.tau, math.sqrt(rnd.random())
        spots.append((math.sin(t) * q, math.cos(t) * q))
    for u, v in sorted(spots, key=lambda p: p[1] * .6 + p[0] * .3, reverse=True):
        lit = -u * .8 - v * 1.25
        leaf_blob(a, int(cx + u * rx), int(cy + v * ry), r * (.75 + rnd.random() * .5), ramp, tone + lit * 1.3 + rnd.random() * .5 - .25, rnd.random() * 6)


def cumulus(a, cx, base, w, h, rnd, ramp='cloud', wrap=None):
    puffs = []
    for i in range(int(w / 3)):
        u = rnd.random() * 2 - 1
        top = h * (1 - u * u) * (.45 + rnd.random() * .55)
        puffs.append((cx + u * w / 2, base - top * rnd.random() ** .5, 3 + (1 - abs(u)) * h * .24))
    puffs.sort(key=lambda p: p[1])
    for x, y, r in puffs:
        for j in range(-int(r) - 1, int(r) + 2):
            for i in range(-int(r) - 1, int(r) + 2):
                if i * i + j * j <= r * r and y + j < base:
                    lit = (-i * .5 - j * .85) / r
                    depth = (base - y - j) / h
                    X = x + i
                    a.put(X % wrap if wrap else X, y + j, ramp, clamp(2.6 + lit * 1.6 + depth * 2.2 + bayer(int(X), int(y + j)) * .6, 1, 6))


def ridge(a, y0, amp, freq, seed, ramp, tone, floor, snow=99):
    hs = [y0 - amp * (noise(x * freq, 1, seed) * .7 + noise(x * freq * 2.7, 4, seed) * .3) for x in range(-1, W + 1)]
    for x in range(W):
        for y in range(int(hs[x + 1]), floor):
            dep = y - hs[x + 1]
            fold = noise(x * .16 + dep * .11, y * .05, seed + 1) - noise((x + 2) * .16 + dep * .11, y * .05, seed + 1)
            t = tone + fold * 9 + (hash2(x, y, seed) - .5) * .5 + dep * .015
            if dep < snow * (.6 + noise(x * .4, 0, 9) * .8):
                t += 1.9
            if dep < 1:
                t += .8
            a.put(x, y, ramp, clamp(t, 0, 6))


def tower(a, x, base, s=1.0):
    b = Brush(a, x, base, s)
    brick = lambda u, v: (.35 if (int(v) // 3 + int(u + 20) // 5) % 3 == 0 else 0) - (.8 if int(v) % 4 == 0 else 0)
    b.part([Box(-7, -40, 7, 3)], 'stone', 6, 1.6, 4, tex=brick)
    b.part([Box(-9, -43, 9, -39)], 'stone', 3)
    b.part([Box(-8, -58, 8, -43)], 'cream', 5, 1.2, 3.6, out='stone')
    b.part([Poly([(-11, -57), (0, -78), (11, -57)])], 'roof', 7, 1.2, 4, tex=lambda u, v: -.7 if int(v) % 4 == 0 else 0)
    b.part([Ell(0, -50.5, 5.6, 5.6)], 'brass', 2)
    b.flat([Ell(0, -50.5, 4, 4)], 'cream', 5)
    b.stroke([(0, -53.4), (0, -50.5), (2.2, -49.4)], .45)
    b.stroke([(0, -84), (0, -78)], .5, 'brass', 3)
    b.flat([Poly([(0, -84), (6, -82), (0, -80)])], 'coral', 4)
    for y in (-32, -18):
        b.flat([Box(-1.6, y, 1.6, y + 6, 1.4)], 'gold', 4)


def house(a, x, base, w, h, ramp='roof'):
    b = Brush(a, x, base)
    b.part([Box(-w / 2, -h, w / 2, 0)], 'cream', 3, 1, 3.4, out='wood')
    b.part([Poly([(-w / 2 - 3, -h + 1), (-w / 2 + 2, -h - w * .5), (w / 2 - 2, -h - w * .5), (w / 2 + 3, -h + 1)])], ramp, 4, 1.4, 3.6, tex=lambda u, v: -.7 if int(v) % 3 == 0 else 0)
    b.flat([Box(-1.5, -5, 1.5, 0)], 'wood', 1)
    for s in (-1, 1):
        b.flat([Box(s * w * .3 - 1.2, -h + 3, s * w * .3 + 1.2, -h + 6)], 'gold', 4)


def ground(a, hy, seed=3):
    for y in range(hy, H):
        z = (y - hy) / 60 + .35
        for x in range(W):
            n = noise(x * .06 / z + 9, y * .11 / z, seed) * .6 + noise(x * .2, y * .3, seed + 1) * .4
            t = 2.55 + (n - .5) * 2.4 + (hash2(x, y, 8) - .5) * .7
            a.put(x, y, 'grass', t)


def tufts(a, hy, n, rnd, keep):
    for y in sorted(int(hy + 4 + rnd.random() * (H - hy - 4)) for _ in range(n)):
        x = int(rnd.random() * W)
        if not keep(x, y):
            continue
        k = rnd.random()
        big = 1 + (y - hy) / 160
        for i, (dx, up) in enumerate(((-2, 2), (-1, 4), (0, 3), (1, 5), (2, 2))):
            for v in range(int(up * big * .8)):
                a.put(x + dx + (v > 2) * (1 if dx > 0 else -1 if dx < 0 else 0), y - v, 'grass', (1.2 if i % 2 else 1.8) + v * .7 + (.5 if k > .7 else 0))
        a.add(x - 2, y + 1, -1.2); a.add(x, y + 1, -1.4); a.add(x + 1, y + 1, -1.2)


def flowers(a, spots, rnd):
    for x, y, ramp in spots:
        for _ in range(7):
            X, Y = int(x + rnd.gauss(0, 7)), int(y + rnd.gauss(0, 4))
            for i, j, t in ((0, 2, None), (-1, 0, 4), (1, 0, 4), (0, -1, 5), (0, 1, 3)):
                a.put(X + i, Y + j, 'grass' if t is None else ramp, 1 if t is None else t)
            a.put(X, Y, 'gold', 5)


def disc(a, cx, cy, rx, ry, thick, rings, emblem=True, seed=0):
    for y in range(int(cy - ry) - 4, int(cy + ry + thick) + 8):
        for x in range(int(cx - rx) - 6, int(cx + rx) + 7):
            d = math.hypot((x - cx - 1) / (rx + 5), (y - cy - thick) / (ry + 5))
            if d < 1:
                a.add(x, y, -1.5 if d < .95 else -.8)
    for x in range(int(cx - rx), int(cx + rx) + 1):
        u = (x - cx) / rx
        if abs(u) > 1:
            continue
        edge = cy + ry * math.sqrt(1 - u * u)
        block = int((math.asin(clamp(u, -1, 1)) + 2) * rx / 9)
        nxt = int((math.asin(clamp((x + 1 - cx) / rx, -1, 1)) + 2) * rx / 9)
        for v in range(int(thick) + 1):
            t = 2.5 - u * 1.5 + (hash2(block, 3, seed) - .5) - (1.4 if block != nxt else 0) - (1 if v == thick else 0) + (hash2(x, v, 4) - .5) * .5
            a.put(x, int(edge) + v, 'pave', clamp(t, 0, 6))
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            u, v = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            rho = math.hypot(u, v)
            if rho > 1:
                continue
            ang = math.atan2(v, u)
            k = max(i for i, q in enumerate(rings) if rho >= q[0])
            r0, n = rings[k]
            r1 = rings[k + 1][0] if k + 1 < len(rings) else 1
            seg = (ang / math.tau + .5) * n + (k % 2) * .5
            cell = int(seg) % n
            fr, fa = (rho - r0) / (r1 - r0), seg - int(seg)
            pr, pa = (r1 - r0) * min(rx, 140), math.tau * rho / n * rx
            er, ea = min(fr, 1 - fr) * pr, min(fa, 1 - fa) * pa
            t = 4.05 + (hash2(cell, k, seed + 2) - .5) * 1.1 + (noise(x * .35, y * .5, 7) - .5) * 1.3 + (hash2(x, y, 2) - .5) * .5
            if min(er * .7, ea) < .75:
                t = 1.7 + hash2(x, y, 6)
                if hash2(x // 3, y // 2, 12) > .72:
                    a.put(x, y, 'grass', t + .6)
                    continue
            elif min(er * .7, ea) < 1.8:
                top = (fr > .5) == (v < 0)
                t += .9 if top else -.7
            a.put(x, y, 'pave', clamp(t, 0, 6))
    if emblem:
        inlay(a, cx, cy, rx, ry)


def inlay(a, cx, cy, rx, ry):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            u, v = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            rho, ang = math.hypot(u, v), math.atan2(v, u)
            wear = hash2(x // 2, y // 2, 21) > .16
            n = (noise(x * .3, y * .4, 5) - .5) * 1.2
            if .60 < rho < .635 and wear:
                a.put(x, y, 'brass', 3 + n)
            elif .30 < rho < .33 and wear:
                a.put(x, y, 'brass', 3.2 + n)
            elif rho <= .30:
                q = (ang / math.tau * 8) % 1
                far = .27 if int(ang / math.tau * 8 + .5) % 2 == 0 else .18
                k = abs(q - .5) * 2
                if rho < .06 or rho < far * k ** 1.3:
                    a.put(x, y, 'brass', 3.6 + n * .6 + (.9 if q < .5 else -.7))
                else:
                    a.put(x, y, 'teal', 2.4 + n)


def path(a, x0, y0, x1, y1, w0, w1):
    for y in range(y0, y1):
        k = (y - y0) / (y1 - y0)
        c = x0 + (x1 - x0) * k + math.sin(k * 5) * 7 * (1 - k)
        w = w0 + (w1 - w0) * k
        for x in range(int(c - w - 3), int(c + w + 4)):
            e = abs(x - c) + (hash2(x // 2, y // 2, 4) - .5) * 4
            if e < w:
                a.put(x, y, 'dirt', 3.7 + (noise(x * .2, y * .35, 6) - .5) * 2.4 + (hash2(x, y, 1) - .5) * .7 - (1 if e > w - 2 else 0))


def post(a, x, y, h=44):
    b = Brush(a, x, y)
    for i in range(-5, 7):
        a.add(x + i, y + 1, -1)
        a.add(x + i, y, -1)
    b.part([Cap(0, -h, 0, 0, 1.6)], 'wood', 2)
    b.part([Cap(0, -h + 3, 9, -h, 1)], 'wood', 2)
    b.part([Box(5.5, -h + 4, 12.5, -h + 13, 2)], 'gold', 4, 3, 3.6, out='wood')
    b.part([Box(6, -h + 2, 12, -h + 4, 1)], 'wood', 2)


def bunting(a, x0, y0, x1, y1, sag, n):
    pts = [(x0 + (x1 - x0) * i / 200, y0 + (y1 - y0) * i / 200 + sag * 4 * (i / 200) * (1 - i / 200)) for i in range(201)]
    for x, y in pts:
        a.put(x, y, 'wood', 1)
    for i in range(n):
        x, y = pts[int((i + .5) / n * 200)]
        ramp = ('coral', 'cream', 'teal', 'gold')[i % 4]
        for j in range(8):
            for k in range(-4 + (j + 1) // 2, 5 - (j + 1) // 2):
                a.put(x + k, y + 1 + j, ramp, 4 - (k > 0) * 1 - (j == 0) * 1 + (k < -1) * .8)


def trunk(a, x, y0, y1, r, ramp='wood'):
    for y in range(y0, y1):
        k = (y - y0) / (y1 - y0)
        w = r * (1 + max(0, k - .75) ** 2 * 9)
        for i in range(-int(w), int(w) + 1):
            u = i / w
            bark = noise((x + i) * .5, y * .12, 14)
            a.put(x + i, y, ramp, clamp(2.6 - u * 1.5 + (bark - .5) * 3 - (1 if abs(u) > .85 else 0), 0, 5))


def shafts(a, y0, y1, bands):
    for y in range(y0, y1):
        for x in range(W):
            if not a.p[y][x]:
                continue
            u = x + (y - y0) * .55
            for c, w, k in bands:
                d = abs(u - c) / w
                if d < 1:
                    a.add(x, y, k * min(1, (1 - d) * 2.2) + bayer(x, y) * .25)


def dapple(a, y0, y1, fn):
    for y in range(y0, y1):
        for x in range(W):
            k = fn(x, y)
            if k > 0 and noise(x * .13, y * .17, 31) < k:
                a.add(x, y, -1.05)


def sky(kind, hy, top=0, spot=None, stars=90):
    a = Art(W, H)
    ramp = 'sky_' + kind
    for y in range(H):
        for x in range(W):
            a.put(x, y, ramp, clamp((y - top) / (hy - top) * 6.2 + bayer(x, y) * .8, 0, 6))
    if kind == 'night':
        rnd = random.Random(8)
        for _ in range(stars):
            x, y = rnd.randrange(W), rnd.randrange(hy)
            a.put(x, y, 'cream', 4 + rnd.random() * 2)
    cx, cy, r = spot or {'day': (150, -20, 6), 'dusk': (138, int(hy * .74), 15), 'night': (48, int(hy * .58), 9)}[kind]
    for j in range(-r * 3, r * 3 + 1):
        for i in range(-r * 3, r * 3 + 1):
            d = math.hypot(i, j)
            if d <= r:
                spot = -.9 if kind == 'night' and noise(i * .35 + 9, j * .35, 2) > .55 else 0
                a.put(cx + i, cy + j, 'cream' if kind == 'night' else 'gold', 5.4 + spot - (d > r - 1 and kind != 'night'))
            elif d < r * 2.6 and bayer(cx + i, cy + j) + .5 < (1 - d / r / 2.6) * .9:
                a.add(cx + i, cy + j, 1)
    return a


def clouds(kind, hy):
    a = Art(300, hy + 10)
    rnd = random.Random(4)
    for cx, k, w, h in ((40, .55, 70, .30), (150, .78, 100, .34), (245, .5, 60, .22), (290, .9, 80, .26), (95, .95, 70, .2)):
        cumulus(a, cx, int(hy * k), w, max(9, hy * h), rnd, wrap=300)
    return a


def land(hy, cx, cy, rx, ry, dais=(), tower_at=(150, 0), seed=1, hills=1.0):
    a = Art(W, H)
    rnd = random.Random(seed)
    ridge(a, hy - 8, 40 * hills, .035, 11, 'far', 2.3, hy + 4, 7)
    ridge(a, hy - 2, 24 * hills, .05, 23, 'haze', 2.4, hy + 6)
    for x in range(-4, W + 6, 5):
        leaf_blob(a, x, int(hy - 6 - noise(x * .07, 2, 3) * 8), 5, 'haze', 1.8 + rnd.random(), x)
    tower(a, tower_at[0], hy + tower_at[1], tower_at[2] if len(tower_at) > 2 else 1)
    for x, w, h in ((tower_at[0] - 22, 15, 8), (tower_at[0] - 40, 12, 7), (tower_at[0] + 21, 14, 8)):
        house(a, x, hy + 2, w, h, 'roof' if x % 2 else 'plum')
    ground(a, hy)
    path(a, tower_at[0] - 8, hy + 1, cx, int(cy - ry + 6), 4, 17)
    for x in range(-2, W + 8, 7):
        if abs(x - tower_at[0] + 9) > 12:
            canopy(a, x, hy + 1 - int(noise(x * .1, 5, 5) * 7), 8, 7, 'pine', 2.2, rnd, 1.6, 3)
    if ry:
        disc(a, cx, cy, rx, ry, 6, ((0, 1), (.33, 9), (.635, 16), (.82, 22)))
    for x, y, w, h in dais:
        disc(a, x, y, w, h, 4, ((0, 1), (.62, 10)), False, x)
    free = lambda x, y: (not ry or math.hypot((x - cx) / (rx + 6), (y - cy - 3) / (ry + 9)) > 1) and all(math.hypot((x - q[0]) / (q[2] + 5), (y - q[1] - 2) / (q[3] + 7)) > 1 for q in dais) and y > hy + 8 and a.p[min(H - 1, y)][min(W - 1, x)][0] == 'grass'
    tufts(a, hy, 330, rnd, free)
    return a, rnd
