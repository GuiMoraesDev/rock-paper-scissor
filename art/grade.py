from scene import *

RAMPS['sky_day'] = [rgb(c) for c in '#4a86b8 #5f9cc4 #7ab2cc #9ac6d0 #bcd8d2 #dbe6d2 #f2eed4'.split()]
RAMPS['sky_dusk'] = [rgb(c) for c in '#3c3a72 #5c4a84 #865e8e #b4748c #dc9284 #f4b884 #fcdc9c'.split()]
RAMPS['sky_night'] = [rgb(c) for c in '#12163a #18204a #20305e #2c4472 #3c5c84 #547894 #7496a4'.split()]


def tint(mul, shade, light):
    def f(c, ramp):
        l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255
        return tuple(int(clamp(v * m + s * (1 - l) + h * l, 0, 255)) for v, m, s, h in zip(c, mul, shade, light))
    return f


def dusk(c, ramp):
    if ramp == 'cloud':
        l = RAMPS['cloud'].index(c)
        return [rgb(v) for v in '#7c5a8c #a06c92 #c88494 #e8a094 #f8c09c #fedcb0 #fff2d0'.split()][l]
    return tint((1.0, .80, .72), (22, 4, 34), (10, -4, -18))(c, ramp)


def night(c, ramp):
    if ramp in ('gold', 'lava', 'core'):
        return c
    if ramp == 'cloud':
        l = RAMPS['cloud'].index(c)
        return [rgb(v) for v in '#1c2850 #24345e #2e446c #3c567c #50708e #6c8ca2 #8ca8b4'.split()][l]
    return tint((.42, .52, .72), (6, 8, 26), (0, 4, 22))(c, ramp)


GRADE = {'day': None, 'dusk': dusk, 'night': night}
PLAY_HY, HOME_HY = 92, 186


def frame_trees(a, rnd, y0, y1, side):
    for x, y, rx, ry, t in side:
        canopy(a, x, y, rx, ry, 'leaf', t, rnd, 1.15, 5)


def play_land():
    a, rnd = land(PLAY_HY, 97, 206, 90, 66, ((97, 119, 33, 11), (45, 290, 33, 10)), (152, 4, .8), 1)
    trunk(a, 6, 60, 150, 6); trunk(a, 190, 70, 146, 6)
    flowers(a, ((18, 158, 'cream'), (180, 160, 'coral'), (176, 288, 'cream'), (8, 270, 'plum')), rnd)
    post(a, 30, 140, 46); post(a, 164, 140, 46)
    bunting(a, 30, 95, 164, 95, 12, 11)
    frame_trees(a, rnd, 0, 0, ((4, 48, 27, 30, 2.6), (193, 50, 24, 30, 2.4), (0, 142, 13, 14, 2.4), (194, 142, 13, 14, 2.4), (196, 262, 12, 16, 2.6), (-2, 236, 9, 18, 2.6)))
    dapple(a, 100, H, lambda x, y: .62 - min(x, W - x) * .012 - (y - 100) * .0012)
    shafts(a, 90, H, ((96, 20, 1.0), (150, 12, .8), (222, 24, 1.0)))
    return a


GLOW = {'day': (), 'dusk': (), 'night': ((39, 103, 62, 1.5), (173, 103, 62, 1.5), (97, 206, 110, .8))}


def home_land():
    a, rnd = land(HOME_HY, 97, 275, 92, 34, (), (150, 4, 1.25), 5, 1.5)
    trunk(a, 4, 150, 262, 9)
    flowers(a, ((20, 230, 'cream'), (180, 232, 'coral'), (150, 322, 'cream')), rnd)
    frame_trees(a, rnd, 0, 0, ((0, 128, 34, 40, 2.6), (198, 226, 16, 22, 2.4), (0, 240, 16, 14, 2.2)))
    dapple(a, 190, H, lambda x, y: .6 - x * .009)
    shafts(a, HOME_HY, H, ((120, 22, .9), (190, 20, .9)))
    return a
