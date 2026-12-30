from px import *

FW, FH, CX, FOOT = 72, 72, 36, 68


MOODS = ('', 'act', 'win', 'lose')


def pose_key(kind, mood):
    return f'{kind}-{mood}' if mood else kind


def sprite(draw, w=FW, h=FH):
    a = Art(w, h)
    draw(a)
    return a


def eye(b, x, y, rx, ry, mood='', look=(0, 0), lid=0, skin='stone', pupil=(1.1, 1.5), line='ink'):
    if mood == 'win':
        b.stroke([(x - rx * .9, y + 1.4), (x, y - ry * .55), (x + rx * .9, y + 1.4)], .85)
        return
    b.part([Ell(x, y, rx, ry)], 'cream', 2.2, 2.6, 3.4, out=line, shadow=False)
    if mood == 'lose':
        k = min(rx, ry) * .52
        b.stroke([(x - k, y - k), (x + k, y + k)], .7)
        b.stroke([(x + k, y - k), (x - k, y + k)], .7)
        return
    px, py = x + look[0], y + look[1]
    if pupil:
        b.flat([Ell(px, py, *pupil)], 'ink', 0)
        b.a.put(*b.fwd(px - pupil[0] * .6, py - pupil[1] * .7), 'cream', 6)
    if lid:
        b.flat([(lambda u, v: max(Ell(x, y, rx, ry)[0](u, v), v - (y - ry + lid)), Ell(x, y, rx, ry)[1])], skin, 3.4)
        b.stroke([(x - rx * .9, y - ry + lid), (x + rx * .9, y - ry + lid)], .5)


def grin(b, x, y, w, h, teeth=True):
    b.flat([Box(x - w - 1, y - 1, x + w + 1, y + h + 1, h * .7)], 'ink', 0)
    b.flat([Box(x - w, y, x + w, y + h, h * .6)], 'mouth', 1)
    b.flat([Ell(x + w * .15, y + h - .6, w * .55, h * .34)], 'coral', 4)
    if teeth:
        b.flat([Box(x - w + 1, y, x + w - 1, y + max(1.4, h * .3), .4)], 'cream', 6)


def boulder(b, outline, seed, ramp='stone', bright=0):
    g = b.field([Poly(outline)])
    rnd = random.Random(seed)
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]
    mx, my, hw, hh = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2
    pts = []
    for i in range(21):
        t, q = i * 2.4 + rnd.random() * .9, math.sqrt((i + .4) / 21) * 1.05 + rnd.random() * .08
        pts.append((math.cos(t) * q, math.sin(t) * q))
    ins = {k for k, d in g.items() if d <= 0}
    cell = {}
    for x, y in ins:
        u, v = b.inv(x + .5, y + .5)
        u, v = (u - mx) / hw, (v - my) / hh
        cell[x, y] = min(range(len(pts)), key=lambda i: (pts[i][0] - u) ** 2 + (pts[i][1] - v) ** 2)
    for (x, y), d in g.items():
        if 0 < d <= 1.05:
            b.a.put(x, y, ramp, .9 if (x + 1, y + 1) in ins and (x, y - 1) not in ins and (x - 1, y) not in ins else 0)
    for x, y in ins:
        px, py = pts[cell[x, y]]
        u, v = b.inv(x + .5, y + .5)
        px, py = px * .55 + (u - mx) / hw * .45, py * .55 + (v - my) / hh * .45
        nz = math.sqrt(max(.05, 1 - min(.95, px * px + py * py)))
        t = 1.75 + bright + 3.7 * max(0, px * LX * 1.15 + py * LY * 1.15 + nz * LZ) + (hash2(x, y, seed) - .5) * .22
        up, left = cell.get((x, y - 1)), cell.get((x - 1, y))
        if up is not None and up != cell[x, y] or left is not None and left != cell[x, y]:
            t += .55
        if (x, y + 1) not in ins or (x + 1, y) not in ins:
            t -= .9
        b.a.put(x, y, ramp, clamp(t, 1, 6))


def rock(a, mood='', ox=CX, oy=FOOT, sc=1.0, wrapped=False):
    b = Brush(a, ox, oy, sc)
    lean = {'act': 3, 'lose': -1}.get(mood, 0)
    for s in (-1, 1):
        k = 4 if mood == 'act' and s < 0 else 0
        b.part([Cap(s * 8 - k, -8, s * 9 - k, -3, 3.4), Cap(s * 9 - k, -2.4, s * 12 - k, -2.4, 2.8)], 'stone', 3, .9, 3.6)
    if not wrapped and mood in ('act', 'win'):
        for s in (-1, 1):
            far = (22, -34) if mood == 'win' else (20 if s > 0 else 25, -27 if s > 0 else -13)
            b.part([Cap(s * 18, -20, s * far[0], far[1], 3)], 'stone', 3, .8, 3.4)
            b.part([Ell(s * far[0] * 1.06, far[1] - 2, 5, 4.8)], 'stone', 4, 1.6, 4)
    body = [(-19 + lean * .3, -7), (-22, -17), (-19 + lean, -30), (-10 + lean, -39), (2 + lean, -42), (13 + lean, -38), (20 + lean, -28), (22, -16), (18, -6), (7, -3), (-9, -3)]
    boulder(b, body, 5, bright=.1)
    if not wrapped and mood not in ('act', 'win'):
        for s in (-1, 1):
            y = -9 if mood == 'lose' else -13
            b.part([Ell(s * 21.5, y, 4.6, 5)], 'stone', 4, 1.5, 4)
    if wrapped:
        return b
    x = lean
    b.part([Ell(x - 9, -37.4, 6, 3), Ell(x, -40.6, 9, 3.6), Ell(x + 9, -38, 7, 3), Ell(x - 13, -33.5, 2.6, 3.4), Ell(x - 4, -36.8, 2.6, 2.8), Ell(x + 5, -36.4, 2, 3), Ell(x + 15, -34, 2.4, 3.6)], 'leaf', 3, 1.8, 3.8, tex=lambda u, v: (hash2(u * 1.2, v * 1.2, 4) - .5) * 2)
    b.stroke([(x + 3, -43), (x + 4, -48)], .7, 'leaf', 3)
    droop = 3 if mood == 'lose' else 0
    b.part([Ell(x + .4, -49.6 + droop, 3.4, 1.8)], 'leaf', 2, 2.8, 3)
    b.part([Ell(x + 8, -51 + droop * 1.4, 3.8, 2)], 'leaf', 2, 2.8, 3)
    if mood == 'act':
        eye(b, x - 6, -23, 5.6, 6, '', (1.6, 1), 0)
        eye(b, x + 7, -24, 4.6, 4.8, '', (.6, .8), 0)
        b.stroke([(x - 13, -32), (x - 2, -27)], 1.3, 'stone', 0)
        b.stroke([(x + 13, -32), (x + 4, -27.5)], 1.3, 'stone', 0)
        grin(b, x + 1, -15, 7, 5)
    else:
        eye(b, x - 7, -23, 6, 6.2, mood, (1.6, 1), 3.4)
        eye(b, x + 7, -24, 4.4, 4.6, mood, (-1, -.4), 1.6)
        if mood == 'win':
            grin(b, x + 0, -17, 8, 7)
        elif mood == 'lose':
            b.stroke([(-7, -10), (-3, -13), (1, -10), (5, -13), (8, -11)], .8)
        else:
            b.stroke([(-7, -13.4), (-2, -11.4), (5, -12), (9, -15)], .75)
            b.part([Box(-2.6, -12, 1.4, -7.6, .6)], 'cream', 2, 2.6, 3, out='stone', shadow=False)
    return b


def paper(a, mood='', ox=CX, oy=FOOT, sc=1.0, bandage=False):
    b = Brush(a, ox, oy, sc, .07 if mood == 'act' else 0)
    for s in (-1, 1):
        k = (s * 3 if mood == 'act' else 0)
        b.part([Cap(s * 6 + k, -9, s * 7 + k * 1.6, -3, 1.7)], 'sheet', 2, 1.2, 3)
        b.part([Cap(s * 7 + k * 1.6, -2, s * 10 + k * 1.6, -2, 1.9)], 'blue', 2, 1.4, 3.4)
    arms = {'': [((13, -19), (20, -13), (14, -8))] * 2, 'win': [((13, -24), (19, -31), (22, -41))] * 2,
            'lose': [((13, -22), (18, -16), (19, -9))] * 2, 'act': [((13, -26), (21, -30), (26, -38)), ((13, -22), (21, -20), (27, -25))]}[mood]
    for s, arm in zip((-1, 1), arms):
        b.part([Cap(s * p[0], p[1], s * q[0], q[1], 1.7) for p, q in zip(arm, arm[1:])], 'sheet', 2, 1.4, 3)
        b.part([Ell(s * arm[-1][0], arm[-1][1], 3, 3)], 'sheet', 2.6, 2, 3.6)
    w = 1.2 if mood == 'lose' else .5
    left = [(-14 + w * math.sin(y * .35), y) for y in range(-6, -47, -4)]
    right = [(14 + w * math.sin(y * .35 + .5), y) for y in range(-39, -4, 4)]
    curl = lambda u, v: -max(0, u - 6) * .16 - max(0, v + 14) * .05 - max(0, -u - 11) * .3
    b.part([Poly(left + [(-12, -47), (6, -47)] + right + [(14, -6)])], 'sheet', 2, 2.9, 3, tex=curl)
    for y in (-37, -32, -27, -22, -17, -12):
        b.stroke([(-11, y), (11.4, y)], .5, 'blue', 5)
    b.stroke([(-9.4, -44), (-9.4, -8)], .5, 'coral', 5)
    b.part([Poly([(5.6, -47), (14, -38.6), (6.6, -38.4)])], 'sheet', 3, .6, 3)
    lx = 2 if mood == 'act' else 0
    if mood in ('', 'act'):
        for s in (-1, 1):
            eye(b, s * 5.4 + lx, -26, 4.4, 5.4, '', (s * -.2, -1.2 if not mood else .4), 0, 'sheet', (1, 1.3))
        if mood == 'act':
            b.stroke([(-9 + lx, -34.5), (-2.6 + lx, -31.6)], .8)
            b.stroke([(9 + lx, -34.5), (2.6 + lx, -31.6)], .8)
            b.stroke([(-4 + lx, -14), (0 + lx, -16), (5 + lx, -14)], .8)
        else:
            b.stroke([(-10, -32.6), (-4, -35.4)], .8)
            b.stroke([(10, -32.6), (4, -35.4)], .8)
            b.stroke([(-6, -14), (-3, -16.6), (0, -14), (3, -16.6), (6, -14)], .7)
            b.part([Ell(-19, -41, 2, 2.4), Poly([(-20.8, -41.6), (-19, -47), (-17.2, -41.6)])], 'blue', 2, 3, 3.4)
    else:
        for s in (-1, 1):
            eye(b, s * 5.6, -26, 4.4, 4.8, mood)
        if mood == 'win':
            grin(b, 0, -20, 5, 6.4)
        else:
            b.stroke([(-6, -14), (-3, -17), (0, -14), (3, -17), (6, -14)], .8)
    for s in (-1, 1):
        b.flat([Ell(s * 9.6 + lx, -19.5, 2, 1.3)], 'coral', 5)
    if bandage:
        for x0, y0, x1, y1 in ((-10, -40, -2, -37), (5, -9, 11, -12), (-12, -11, -6, -8)):
            b.part([Cap(x0, y0, x1, y1, 2)], 'roof', 2, 3, 3)
            b.flat([Ell((x0 + x1) / 2, (y0 + y1) / 2, 1.4, 1.2)], 'coral', 5)
    return b


def scissors(a, mood='', ox=CX, oy=FOOT, sc=1.1):
    b = Brush(a, ox, oy, sc)
    spread = {'': 11, 'act': 17, 'win': 9, 'lose': 14}[mood]
    tail = {'': (19, -20), 'act': (-25, -28), 'win': (22, -31), 'lose': (14, -10)}[mood]
    s0 = -1 if mood == 'act' else 1
    b.part([Cap(2 * s0, -26, tail[0] * .6, tail[1] - 2, 2.6, 3.4), Cap(tail[0] * .6, tail[1] - 2, tail[0], tail[1] + 3, 3.4, 1.4)], 'teal', 3, 1.4, 3.8)
    for s in (1, -1):
        ax, ay, tx, ty = -s * 4, -30, s * spread, 0
        n = math.hypot(tx - ax, ty - ay)
        nx, ny = -(ty - ay) / n, (tx - ax) / n
        at = lambda k, w: (ax + (tx - ax) * k + nx * w, ay + (ty - ay) * k + ny * w)
        blade = [at(0, 3), at(.72, 3.7), at(1, .8 * s), at(.72, -3.7), at(0, -3)]
        edge = lambda u, v, s=s, nx=nx, ny=ny, ax=ax, ay=ay: (1.3 if ((u - ax) * nx + (v - ay) * ny) * s < 0 else -1.2)
        b.part([Poly(blade)], 'steel', 2, 2.2, 2.6, tex=edge)
    for s in (-1, 1):
        b.part([Cap(s * 5, -33, s * 1.2, -26, 2.7)], 'coral', 3, 1.2, 4)
    if mood == 'act':
        cy, dy = -42, (2, -1)
    elif mood == 'lose':
        cy, dy = -39, (0, 2)
    else:
        cy, dy = -42, (0, 0)
    for s, d in zip((-1, 1), dy):
        b.part([Ell(s * 9.2, cy + d, 9.2, 9.6)], 'coral', 3.4, 1.4, 4.4)
        look = (1.7, .4) if mood == 'act' else (-s * 1.2, 1.4)
        if mood == 'win':
            b.part([Ell(s * 9.2, cy + d, 6, 6.4)], 'cream', 2.4, 2.4, 3.4, shadow=False, out='coral')
        eye(b, s * 9.2, cy + d, 6 if mood != 'win' else 4.2, 6.4 if mood != 'win' else 4.6, mood, look, 0 if mood else 4.2, 'coral', (1.6, 2), 'coral')
    if mood in ('', 'act'):
        t = 1 if mood else 0
        b.stroke([(-17, cy - 10 - t), (-4, cy - 6 + t)], 1.5, 'coral', 0)
        b.stroke([(17, cy - 12 + t), (4, cy - 7 + t)], 1.5, 'coral', 0)
    b.part([Cap(-5.4, -26, 5.4, -26, 3)], 'teal', 3, 1.8, 3.8)
    b.part([Ell(0, -26, 2.8, 2.8)], 'gold', 2.4, 2.4, 3.8)
    if mood == 'win':
        b.part([Poly([(-1, -25), (4, -20), (0, -18)])], 'teal', 2)
    if mood == 'lose':
        b.part([Cap(12, -49, 18, -45, 2)], 'roof', 2, 3, 3)
    return b


def wrap(a):
    b = rock(a, 'lose', wrapped=True)
    fold = lambda u, v: -1.5 if abs((u * .5 + v) % 9) < .9 else (.5 if abs((u * .5 + v) % 9) < 2 else 0)
    b.part([Poly([(-22, -34), (-12, -42), (3, -44), (15, -40), (23, -29), (24, -13), (18, -6), (0, -4), (-19, -6), (-24, -18)])], 'sheet', 9, 1.8, 3.8, tex=fold)
    b.part([Poly([(12, -40), (23, -45), (21, -33)])], 'sheet', 3, 1.6, 3.6)
    b.part([Poly([(-13, -40), (-25, -44), (-21, -32)])], 'sheet', 3, 2, 3.6)
    for s in (-1, 1):
        eye(b, s * 6, -24, 4, 4, 'win')
        b.flat([Ell(s * 11.5, -18.5, 2.2, 1.4)], 'coral', 5)
    grin(b, 0, -19, 4.6, 5)
    return b


def tick(a, pose='calm', foot=0, ox=30, oy=60):
    b = Brush(a, ox, oy)
    hot = pose in ('angry', 'stomp')
    body = 'hot' if hot else 'coral'
    limb = 'plum'
    cy = -23
    for s in (-1, 1):
        if pose == 'jump':
            b.part([Cap(s * 6, -10, s * 9, -7, 1.7)], limb, 2, 1.4, 3.4)
            b.part([Ell(s * 11, -7, 3.6, 2.6)], 'brass', 2.4, 1.6, 4)
        elif pose == 'stomp':
            b.part([Cap(s * 6, -10, s * 12, -4, 1.7)], limb, 2, 1.4, 3.4)
            b.part([Ell(s * 14.5, -2.6, 4.2, 2.8)], 'brass', 2.4, 1.6, 4)
        else:
            up = foot * 2.6 if s > 0 else 0
            b.part([Cap(s * 5.6, -10, s * 6.6, -4, 1.7)], limb, 2, 1.4, 3.4)
            b.part([Cap(s * 6.4, -2.4, s * 11, -2.4 - up, 2.6, 2.4)], 'brass', 2.4, 1.6, 4)
    arms = {'calm': (((13, -20), (18, -14)),) * 2, 'hips': (((13, -21), (20, -18), (14, -13)),) * 2, 'cross': (((13, -21), (20, -18), (14, -13)),) * 2,
            'angry': (((12, -26), (19, -37)),) * 2, 'jump': (((12, -26), (18, -37)),) * 2, 'stomp': (((13, -22), (21, -27)),) * 2,
            'happy': (((13, -23), (20, -31)),) * 2, 'wrist': (((13, -22), (18, -28), (12, -30)), ((13, -21), (20, -18), (14, -13))), 'wave': (((13, -20), (18, -14)), ((13, -24), (20, -32 - foot * 3)))}[pose]
    for s, arm in zip((-1, 1), arms):
        b.part([Cap(s * p[0], p[1], s * q[0], q[1], 1.6) for p, q in zip(arm, arm[1:])], limb, 2, 1.4, 3.4)
    b.part([Cap(0, cy - 13, 0, cy - 19, 1.3)], 'brass', 2, 1.2, 4)
    tilt = foot * 1.2 if hot else 0
    for s in (-1, 1):
        k = 2 if hot else 0
        cap = Ell(s * 9, cy - 15 - k + s * tilt, 6.2, 5.2)
        b.part([cap], 'gold', 4.4, 1.6, 4.4)
    b.part([Cap(-2 + tilt, cy - 20, 2 + tilt, cy - 20, 1.8)], 'brass', 2, 1.8, 4)
    b.part([Ell(0, cy, 15.4, 15)], body, 4.6, 1.5, 4.4)
    b.part([Ell(0, cy, 11.8, 11.5)], 'cream', 3, 3.6, 2, shadow=False, out=body)
    for s, arm in zip((-1, 1), arms):
        p = arm[-1]
        b.part([Ell(s * p[0], p[1], 2.8, 2.8)], 'cream', 2.4, 2.2, 3.6)
    if pose == 'wrist':
        b.part([Box(-15.4, -31.4, -13, -27, .5)], 'gold', 1.5, 2.6, 3)
    ey = cy - 2
    if pose == 'jump':
        for s in (-1, 1):
            b.stroke([(s * 6.6, ey - 1.6), (s * 3, ey), (s * 6.6, ey + 1.6)], .6)
        grin(b, 0, cy + 3, 3.4, 3.6, False)
        return b
    for s in (-1, 1):
        b.flat([Ell(s * 4.2, ey, 3.7, 4.5)], 'plum', 1)
        b.flat([Ell(s * 4.2, ey, 2.8, 3.6)], 'cream', 6)
    b.a.rect(ox - 1, oy + ey - 5, 2, 10, 'cream', 5)
    if pose in ('hips', 'wrist'):
        for s in (-1, 1):
            b.flat([Box(s * 4.2 - 3.6, ey - 5, s * 4.2 + 3.6, ey - 1.2)], 'cream', 4)
            b.stroke([(s * 4.2 - 3, ey - .8), (s * 4.2 + 3, ey - .8)], .55)
        b.stroke([(-2.6, cy + 6.4), (3, cy + 5.4)], .6)
    elif pose in ('calm', 'wave'):
        b.stroke([(-3.4, cy + 4.6), (-1.4, cy + 6.4), (1.4, cy + 6.4), (3.4, cy + 4.6)], .6)
        for s in (-1, 1):
            b.flat([Ell(s * 7.6, cy + 3.6, 1.5, 1)], 'coral', 5)
    elif pose == 'happy':
        grin(b, 0, cy + 3.6, 3.4, 4, False)
        for s in (-1, 1):
            b.flat([Ell(s * 7.6, cy + 3.6, 1.5, 1)], 'coral', 5)
    elif pose == 'cross':
        for s in (-1, 1):
            b.stroke([(s * 1.4, ey - 2.4), (s * 8, ey - 5.2)], .95, 'plum', 0)
        b.stroke([(-3, cy + 6.6), (-1, cy + 5.2), (1, cy + 5.2), (3, cy + 6.6)], .6)
    else:
        for s in (-1, 1):
            b.stroke([(s * 1, ey - 1.6), (s * 8.4, ey - 5.8)], 1.2, 'plum', 0)
        grin(b, 0, cy + 3.4, 5, 4.4)
    if pose == 'angry':
        for s in (-1, 1):
            o = 2 * foot
            b.stroke([(s * (17 + o), cy - 19), (s * (21 + o), cy - 23)], .7, 'gold', 5)
            b.stroke([(s * (18 + o), cy - 14), (s * (23 + o), cy - 15)], .7, 'gold', 5)
    return b


CW, CH = 56, 80
BACKS = [('Lucky the coin', 'teal', 'plum'), ('Sunny the egg', 'coral', 'blue'), ('Dozy the moon', 'blue', 'teal'), ('Boo the ghost', 'plum', 'roof')]


def card_frame(a, x=0, y=0, metal='brass'):
    b = Brush(a, x, y)
    b.part([Box(1, 1, CW - 1, CH - 1, 4)], metal, 2.6, 1.6, 4)
    b.stroke([(6, 3), (CW - 6, 3)], .5, metal, 5)
    return b


def studs(b, rows=(4.5, CH - 4.5), metal='gold'):
    for x in (4.5, CW - 4.5):
        for y in rows:
            b.part([Ell(x, y, 2.6, 2.6)], metal, 2, 2, 4, out='brass')


def back(a, n, alt):
    name, *ramps = BACKS[n]
    ramp = ramps[alt]
    b = card_frame(a)
    mx, my = CW / 2, CH / 2
    for y in range(4, CH - 4):
        for x in range(4, CW - 4):
            u, v = x + .5 - mx, y + .5 - my
            d = math.hypot(u / 23, v / 36)
            t = 3.1 - d * 1.5 - (u + v) * .012
            if n == 0:
                t += .8 if (abs(u) + abs(v)) % 10 < 1.4 else -.5 if (abs(u) + abs(v)) % 10 < 2.6 else 0
            elif n == 1:
                t += .75 if int(math.atan2(v, u) / math.tau * 16 + 32.01) % 2 else 0
            elif n == 2:
                t += 3 if hash2(x, y, 5) > .985 else 0
                t += .6 if abs(math.sin(u * .22) * 5 + v) % 12 < 1.3 else 0
            else:
                t += .7 if (math.hypot(u, v) + math.atan2(v, u) * 1.6) % 9 < 1.8 else 0
            if min(x - 4, y - 4, CW - 5 - x, CH - 5 - y) == 0:
                t = 1
            elif min(x - 4, y - 4, CW - 5 - x, CH - 5 - y) == 1:
                t += .9
            a.put(x, y, ramp, clamp(t, 0, 6))
    e = Brush(a, mx, my)
    for j in range(-22, 23):
        for i in range(-20, 21):
            if math.hypot(i, j) < 17:
                a.add(mx + i, my + j, .7)
    if n == 0:
        e.part([Ell(0, 0, 15, 15)], 'gold', 3, 1.8, 3.8)
        e.part([Ell(0, 0, 11.6, 11.6)], 'gold', 4, 1.9, 3.2, shadow=False)
        for s, r in ((-1, 3.7), (1, 3.7)):
            eye(e, s * 4.4, -2, r, 4.2, '', (-s * 1.1, .6), 0, 'gold', (1.2, 1.5), 'gold')
        e.stroke([(-4.6, 4.4), (-2, 6.6), (2, 6.6), (4.6, 4.4)], .7)
    if n == 1:
        e.part([Ell(-3, 1, 16, 15), Ell(5, -6, 13, 13), Ell(8, 8, 10, 9)], 'cream', 5, 2.6, 3.2)
        e.part([Ell(0, 0, 10, 9.6)], 'yolk', 7, 1.7, 4.2)
        for s in (-1, 1):
            e.flat([Ell(s * 3.6, -1.6, 1, 1.7)], 'ink', 0)
            e.flat([Ell(s * 6.4, 2, 1.6, 1)], 'coral', 4)
        e.stroke([(-3, 2.6), (-1, 4.2), (1, 4.2), (3, 2.6)], .6)
    if n == 2:
        e.part([Sub(Ell(-2, 0, 16, 16), Ell(6, -3, 12.6, 12.6))], 'yolk', 5, 2.2, 3.8)
        e.stroke([(-12, -1), (-10, .4), (-7.6, -.4)], .6)
        e.stroke([(-8, 7), (-5.6, 8)], .6)
        e.flat([Ell(-11, 4.4, 1.6, 1)], 'coral', 4)
        for x, y, z in ((6, -4, 3), (12, -12, 2)):
            for r, t in (('ink', 0), ('cream', 6)):
                o = 1 if r == 'ink' else 0
                e.stroke([(x - z + o, y - z + o), (x + z + o, y - z + o), (x - z + o, y + z + o), (x + z + o, y + z + o)], .6, r, t)
    if n == 3:
        e.part([Cap(0, -5, 0, 8, 12), Cap(-9, 13, -9, 15, 3), Cap(0, 14, 0, 16, 3.2), Cap(9, 13, 9, 15, 3)], 'sheet', 7, 2.2, 3.6)
        for s in (-1, 1):
            e.flat([Ell(s * 4.4, -4, 1.8, 2.8)], 'ink', 0)
            a.put(mx + s * 4.4 - 1, my - 6, 'cream', 6)
            e.flat([Ell(s * 8, 1.6, 1.8, 1.1)], 'coral', 5)
        e.flat([Ell(0, 4, 2.4, 3)], 'mouth', 1)
        e.part([Cap(.6, 6, .6, 9, 1.7)], 'coral', 2, 2.6, 3, shadow=False)
    studs(b)


def vista(a, kind):
    ramp = {'rock': 'blue', 'paper': 'plum', 'scissors': 'plum'}[kind]
    for y in range(4, 62):
        for x in range(4, CW - 4):
            t = {'rock': 2.4 + y * .045, 'paper': 1.7 + y * .055, 'scissors': 1.3 + (2.1 if abs(x - 28) < 5 + y * .27 else 0) + y * .01}[kind]
            a.put(x, y, ramp, clamp(t + bayer(x, y) * .7, 0, 6))
    for y in range(4, 62):
        for x in range(4, CW - 4):
            if kind == 'rock':
                for peaks, ramp2, base in ((((12, 20), (40, 14)), 'far', 2.6), (((-2, 30), (26, 34), (54, 26)), 'haze', 1.8)):
                    px, py = min(peaks, key=lambda p: p[1] + abs(x - p[0]) * .95)
                    dep = y - py - abs(x - px) * .95
                    if dep > 0:
                        side = x - px + math.sin(y * .5) * 1.6
                        a.put(x, y, ramp2, base + (1.4 if side < 0 else -.7) + (1.6 if dep < 0 or y - py < 7 + math.sin(x * 1.3) * 2 else 0) + bayer(x, y) * .5)
                if y > 45 + 4 * noise(x * .2, 1, 8):
                    a.put(x, y, 'dirt', 3.3 + (hash2(x // 2, y, 1) - .5) * 1.4 - (y - 45) * .06)
            elif kind == 'paper':
                shelf = (y - 6) % 16
                if y < 50:
                    book = hash2((x + (y - 6) // 16 * 5) // 4, (y - 6) // 16, 4)
                    if shelf > 13:
                        a.put(x, y, 'wood', 2.6 - (shelf - 14))
                    elif shelf > 2 + book * 5:
                        a.put(x, y, ('coral', 'teal', 'roof', 'blue', 'plum')[int(book * 5)], 2.6 - (((x + (y - 6) // 16 * 5) % 4) == 3) * 1.3 - (shelf > 11) * .4)
                    else:
                        a.put(x, y, 'plum', .8)
                else:
                    a.put(x, y, 'wood', 3 - ((x + y) % 11 == 0) * 1.3 - (y - 50) * .05 + (hash2(x, y, 3) - .5) * .5)
            else:
                k = (x - 28) + (y - 30) * .2
                if y < 50 and (abs(x - 28) > 13 + 8 * abs(math.sin((y - 4) * .06))):
                    a.put(x, y, 'coral', 1.9 + math.sin(x * 1.1 + math.sin(y * .1)) * 1.3)
                if y > 48:
                    a.put(x, y, 'wood', 3.2 - ((x * 2 + y) % 13 == 0) * 1.2 - (y - 48) * .06)
    for y in range(4, 62):
        a.add(4, y, -1.4); a.add(CW - 5, y, -.6)
    for x in range(4, CW - 4):
        a.add(x, 4, -1.4); a.add(x, 5, -.7)


def face(a, kind, full):
    b = card_frame(a)
    vista(a, kind)
    b.part([Box(3, 63, CW - 3, CH - 4, 2)], 'cream', 2, 3, 2.4, out='brass')
    if full:
        for i in range(-20, 21):
            for j in range(-3, 4):
                if (i / 20) ** 2 + (j / 3.4) ** 2 < 1:
                    a.add(CW / 2 + i, 58 + j, -1.3)
        {'rock': rock, 'paper': paper, 'scissors': scissors}[kind](a, '', CW / 2, 61, 1 if kind == 'scissors' else .92)
    studs(b, (4.5,))
