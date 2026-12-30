import math
import random
import struct
import zlib

RAMPS = {
    'stone': '#2a2440 #463d5c #69607a #8d8594 #b2aba9 #d6cfbd #f3ecd2',
    'pave': '#33304c #4f4c64 #736f7c #96918f #b6ae9d #d3c8a8 #ece0b8',
    'grass': '#1c3642 #26504a #38704a #568e4a #7fac50 #aec65e #dbdd84',
    'leaf': '#152438 #1c3a46 #28564c #3f764c #64964c #98b856 #d0d478',
    'pine': '#14203a #1b3348 #254c52 #34685a #4e8660 #7ca66a #b0c47c',
    'wood': '#2a1a30 #4a2c38 #70453c #986646 #c08c56 #e2ba76 #f8e4aa',
    'dirt': '#3a2a3c #5c4444 #82644e #a6865c #c6a872 #e0c890 #f2e4b4',
    'brass': '#38202e #683832 #9c6238 #cc9446 #eec464 #fce69c #fffbe2',
    'cream': '#4a3858 #7c6680 #b09ca6 #d8cabe #f2e6d0 #fcf6e4 #ffffff',
    'sheet': '#4c3e66 #8074a0 #b4aac8 #dcd4dc #f4ecdf #fdf8ea #ffffff',
    'coral': '#3a1630 #6a2440 #a03c4a #cc5e52 #e88a66 #f8b68a #fee0ba',
    'hot': '#3c0c28 #761a34 #b42c3a #dc4c3c #f07c4c #fcb070 #fee0a8',
    'steel': '#1e264a #3a4a72 #62789c #92a8be #c0d2d8 #e6f2ec #ffffff',
    'teal': '#142c44 #1e4a5c #2c7070 #46968230 #74bc94 #acdcac #e0f4cc'.replace('#46968230', '#469682'),
    'plum': '#241838 #3c2856 #5c4078 #805c98 #a884b8 #ccb0d0 #ecdce4',
    'blue': '#1a1e46 #2a3a6c #3e5e94 #5a88b4 #88b4cc #bcdadc #e8f4e8',
    'far': '#4a5c86 #5e769a #7892ac #94acba #b4c6c6 #d6decf #f6f2de',
    'haze': '#3c5470 #4a6a7c #5e8286 #7a9a8e #9ab49a #bccaa8 #dcdeba',
    'cloud': '#7c9cbc #9cb6c8 #bccdd2 #d8dfd8 #eeebdc #fbf5e4 #ffffff',
    'roof': '#34203e #5c3048 #8c4a4c #b86c54 #d89866 #eec48a #fbe6b8',
    'gold': '#4a2434 #84482e #bc7a34 #e4ac48 #f8d46c #fff0a8 #fffce4',
    'yolk': '#6a3030 #a85a30 #dc8c38 #f4b448 #fcd468 #feeca0 #fffce0',
    'ink': '#1c1430 #2a1e42 #3a2c54 #4e3e68 #665680 #847498 #a698b4',
    'mouth': '#30102c #54183a #803048 #a84c54 #d07870 #eca894 #fcd8c0',
}


def rgb(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


RAMPS = {k: [rgb(c) for c in v.split()] for k, v in RAMPS.items()}
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
bayer = lambda x, y: (BAYER[y % 4][x % 4] + .5) / 16 - .5


def hash2(x, y, s=0):
    n = (int(x) * 374761393 + int(y) * 668265263 + s * 974711) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535


def noise(x, y, s=0):
    a, b = math.floor(x), math.floor(y)
    u, v = x - a, y - b
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    top = hash2(a, b, s) * (1 - u) + hash2(a + 1, b, s) * u
    low = hash2(a, b + 1, s) * (1 - u) + hash2(a + 1, b + 1, s) * u
    return top * (1 - v) + low * v


clamp = lambda v, a=0, b=1: max(a, min(b, v))


class Art:
    def __init__(s, w, h):
        s.w, s.h = w, h
        s.p = [[None] * w for _ in range(h)]

    def put(s, x, y, ramp, tone):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h:
            s.p[y][x] = (ramp, tone)

    def add(s, x, y, d, low=0):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h and s.p[y][x]:
            r, t = s.p[y][x]
            s.p[y][x] = (r, max(low, t + d))

    def clear(s, x, y):
        if 0 <= x < s.w and 0 <= y < s.h:
            s.p[y][x] = None

    def rect(s, x, y, w, h, ramp, tone):
        for j in range(int(h)):
            for i in range(int(w)):
                s.put(x + i, y + j, ramp, tone)

    def text(s, x, y, rows, ramp, tone):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != '.':
                    s.put(x + i, y + j, ramp, tone)

    def pixels(s, grade=None, glows=()):
        out = []
        for y, row in enumerate(s.p):
            line = []
            for x, q in enumerate(row):
                if q is None:
                    line.append((0, 0, 0, 0))
                    continue
                ramp, tone = q
                c = RAMPS[ramp][int(clamp(math.floor(tone + .5), 0, 6))]
                if grade:
                    c = grade(c, ramp)
                for gx, gy, gr, ga in glows:
                    d = math.hypot(x - gx, (y - gy) * 1.15) / gr
                    if d < 1:
                        k = math.floor((1 - d) * 5 + bayer(x, y) * .9 + .5) / 5 * ga
                        if k > 0:
                            c = tuple(int(clamp(v + (g * (.25 + v / 160)) * k, 0, 255)) for v, g in zip(c, (120, 78, 20)))
                line.append(tuple(c) + (255,))
            out.append(line)
        return out


def encode_png(rows):
    h, w = len(rows), len(rows[0])
    colours = {}
    for r in rows:
        for c in r:
            colours.setdefault(c, len(colours))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    head = b'\x89PNG\r\n\x1a\n'
    if len(colours) <= 256:
        ks = list(colours)
        body = b''.join(b'\0' + bytes(colours[c] for c in r) for r in rows)
        data = chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 3, 0, 0, 0)) + chunk(b'PLTE', b''.join(bytes(c[:3]) for c in ks)) + chunk(b'tRNS', bytes(c[3] for c in ks))
    else:
        body = b''.join(b'\0' + bytes(v for c in r for v in c) for r in rows)
        data = chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
    return head + data + chunk(b'IDAT', zlib.compress(body, 9)) + chunk(b'IEND', b'')


def Box(x0, y0, x1, y1, r=0):
    def f(x, y):
        qx = abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r
        qy = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r
        return math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r
    return f, (min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))


def Cap(x0, y0, x1, y1, r0, r1=None):
    r1 = r0 if r1 is None else r1
    dx, dy = x1 - x0, y1 - y0
    n = dx * dx + dy * dy

    def f(x, y):
        t = clamp(((x - x0) * dx + (y - y0) * dy) / n) if n else 0
        return math.hypot(x - x0 - t * dx, y - y0 - t * dy) - (r0 + (r1 - r0) * t)
    m = max(r0, r1)
    return f, (min(x0, x1) - m, min(y0, y1) - m, max(x0, x1) + m, max(y0, y1) + m)


def Ell(cx, cy, rx, ry):
    def f(x, y):
        k = math.hypot((x - cx) / rx, (y - cy) / ry)
        return (k - 1) * min(rx, ry)
    return f, (cx - rx, cy - ry, cx + rx, cy + ry)


def Poly(ps):
    def f(x, y):
        best, inside, j = 1e9, False, len(ps) - 1
        for i in range(len(ps)):
            (ax, ay), (bx, by) = ps[i], ps[j]
            ex, ey, wx, wy = bx - ax, by - ay, x - ax, y - ay
            t = clamp((wx * ex + wy * ey) / ((ex * ex + ey * ey) or 1))
            best = min(best, math.hypot(wx - ex * t, wy - ey * t))
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
                inside = not inside
            j = i
        return -best if inside else best
    xs, ys = [p[0] for p in ps], [p[1] for p in ps]
    return f, (min(xs), min(ys), max(xs), max(ys))


def Sub(a, b):
    return (lambda x, y: max(a[0](x, y), -b[0](x, y))), a[1]


LX, LY, LZ = -.46, -.66, .6


class Brush:
    def __init__(s, art, ox=0, oy=0, sc=1, rot=0, flip=False):
        s.a, s.ox, s.oy, s.sc, s.c, s.s, s.fl = art, ox, oy, sc, math.cos(rot), math.sin(rot), -1 if flip else 1

    def inv(s, x, y):
        x, y = (x - s.ox) / s.sc, (y - s.oy) / s.sc
        return (x * s.c + y * s.s) * s.fl, -x * s.s + y * s.c

    def fwd(s, x, y):
        x *= s.fl
        return s.ox + (x * s.c - y * s.s) * s.sc, s.oy + (x * s.s + y * s.c) * s.sc

    def field(s, shapes):
        pts = [s.fwd(x, y) for _, b in shapes for x in (b[0], b[2]) for y in (b[1], b[3])]
        x0, x1 = int(min(p[0] for p in pts)) - 3, int(max(p[0] for p in pts)) + 4
        y0, y1 = int(min(p[1] for p in pts)) - 3, int(max(p[1] for p in pts)) + 4
        g = {}
        for y in range(max(-2, y0), min(s.a.h + 2, y1)):
            for x in range(max(-2, x0), min(s.a.w + 2, x1)):
                u, v = s.inv(x + .5, y + .5)
                g[x, y] = min(f(u, v) for f, _ in shapes) * s.sc
        return g

    def part(s, shapes, ramp, bevel=5, base=1.4, gain=4.4, line=True, shadow=True, tex=None, out=None):
        g = s.field(shapes)
        ins = {k for k, d in g.items() if d <= 0}
        if shadow:
            for x, y in ins:
                for dx, dy, k in ((1, 1, -1.1), (1, 2, -1.1), (0, 2, -.6)):
                    q = (x + dx, y + dy)
                    if q not in ins and 0 <= q[0] < s.a.w and 0 <= q[1] < s.a.h and s.a.p[q[1]][q[0]] and s.a.p[q[1]][q[0]][1] > 1.5:
                        r, t = s.a.p[q[1]][q[0]]
                        s.a.p[q[1]][q[0]] = (r, max(1, t + k))
        if line:
            for (x, y), d in g.items():
                if 0 < d <= 1.05:
                    lit = (x + 1, y + 1) in ins and (x - 1, y - 1) not in ins and (x, y - 1) not in ins and (x - 1, y) not in ins
                    s.a.put(x, y, out or ramp, .9 if lit else 0)
        for x, y in ins:
            d = -g[x, y]
            gx = g.get((x + 1, y), 0) - g.get((x - 1, y), 0)
            gy = g.get((x, y + 1), 0) - g.get((x, y - 1), 0)
            n = math.hypot(gx, gy) or 1
            k = clamp(1 - d / bevel)
            nx, ny = gx / n * k, gy / n * k
            nz = math.sqrt(max(0, 1 - nx * nx - ny * ny))
            t = base + gain * max(0, nx * LX + ny * LY + nz * LZ)
            if tex:
                t += tex(*s.inv(x + .5, y + .5))
            s.a.put(x, y, ramp, clamp(t, 1, 6))

    def flat(s, shapes, ramp, tone):
        for (x, y), d in s.field(shapes).items():
            if d <= 0:
                s.a.put(x, y, ramp, tone)

    def stroke(s, ps, r=.6, ramp='ink', tone=0):
        s.flat([Cap(*a, *b, r) for a, b in zip(ps, ps[1:])], ramp, tone)
