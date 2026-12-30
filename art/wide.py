import grade
import scene
import worlds
from worlds import *

WW, WH, CX, HY, CY, SEAT = 880, 600, 440, 290, 375, 165


def widen():
    for module in (scene, grade, worlds):
        module.W, module.H = WW, WH


def forest(a, rnd, ramp='leaf'):
    for side in (-1, 1):
        for d, y, rx, ry in ((452, 300, 40, 52), (400, 290, 38, 50), (345, 296, 34, 44), (292, 288, 32, 42), (425, 372, 36, 40), (246, 292, 22, 30), (372, 384, 26, 30), (300, 372, 20, 22), (262, 452, 18, 18), (420, 470, 40, 34), (340, 492, 24, 22)):
            x = CX + side * (d + rnd.randrange(-7, 8))
            if ry > 25:
                trunk(a, x, y, y + ry + 16, 6)
            canopy(a, x, y, rx, ry, ramp, 2.5, rnd, .9, 5)


def clearing():
    a, rnd = land(HY, CX, CY, 115, 50, ((CX - SEAT, CY + 15, 36, 12), (CX + SEAT, CY + 15, 36, 12)), (CX + 128, 4, .85), 1, 1.1)
    dress(a, rnd)
    dapple(a, HY + 10, WH, lambda x, y: .1 + abs(x - CX) * .0016)
    shafts(a, HY, WH, ((CX - 150, 24, .9), (CX + 40, 22, 1), (CX + 250, 28, .9)))
    return a


def dress(a, rnd):
    flowers(a, [(CX + s * d, y, r) for s in (-1, 1) for d, y, r in ((222, 400, 'cream'), (150, 440, 'coral'), (250, 520, 'plum'), (330, 430, 'cream'))], rnd)
    for x in (CX - 128, CX + 128):
        post(a, x, HY + 44, 48)
    bunting(a, CX - 128, HY - 3, CX + 128, HY - 3, 14, 19)
    forest(a, rnd)


def realm(name):
    a, rnd = terrain(name, HY, CX, CY, 115, 50, ((CX - SEAT, CY + 15, 36, 12), (CX + SEAT, CY + 15, 36, 12)), 1, CX + 122)
    if name == 'medieval':
        tufts(a, HY, 1400, rnd, lambda x, y: y > HY + 8 and a.p[min(WH - 1, y)][min(WW - 1, x)][0] == 'grass')
        dress(a, rnd)
    if name == 'dragon':
        recolour(a, HY, 'grass', lambda x, y, t: ('ember', t))
        for s in (-1, 1):
            for d, y, h, ramp in ((236, 350, 62, 'plum'), (252, 360, 36, 'storm'), (290, 344, 78, 'plum'), (316, 356, 40, 'acid'), (356, 350, 88, 'plum'), (410, 362, 70, 'storm'), (330, 440, 52, 'storm'), (400, 480, 64, 'plum'), (268, 470, 34, 'acid')):
                crystal(a, CX + s * d, y, h, ramp, -s * 6)
            brazier(a, CX + s * 128, HY + 48)
        nest(a, CX - 225, 440, 'coral')
        nest(a, CX + 225, 440, 'acid')
        nest(a, CX + 300, 520, 'storm')
    if name == 'robot':
        recolour(a, HY, 'grass', lambda x, y, t: ('teal', t + 1))
        for s in (-1, 1):
            for d, top, foot, r in ((228, 236, 340, 5), (246, 206, 352, 8), (290, 226, 346, 6), (330, 190, 362, 10), (384, 214, 356, 7), (424, 180, 372, 11)):
                pipe(a, CX + s * d, top, foot, r)
            lamp(a, CX + s * 128, HY + 48)
            lamp(a, CX + s * 250, 440)
    return a


NIGHT = ((CX - 119, HY + 7, 70, 1.6), (CX + 137, HY + 7, 70, 1.6), (CX, CY, 150, .8))


def wide_job(job):
    kind, name = job
    if kind == 'land':
        a = clearing() if name == 'classic' else realm(name)
        return name, {'wide-land-' + k: a.pixels(GRADE[k], NIGHT if k == 'night' else ()) for k in GRADE}
    spot = {'day': (CX - 150, 60, 6), 'dusk': (CX - 110, HY - 38, 16), 'night': (CX - 140, HY - 58, 10)}[name]
    a, rnd = Art(WW, HY + 10), random.Random(6)
    for i in range(9):
        cumulus(a, int((i + rnd.random() * .7) * WW / 9), HY - 8 - rnd.randrange(150) * (i % 2), 70 + rnd.randrange(60), 24 + rnd.randrange(26), rnd, wrap=WW)
    return 'classic', {'wide-sky-' + name: sky(name, HY, 60, spot, 420).pixels(), 'wide-cloud-' + name: a.pixels(GRADE[name])}


WIDE_JOBS = [('land', n) for n in ('classic', 'medieval', 'dragon', 'robot')] + [('sky', k) for k in GRADE]
