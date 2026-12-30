import json
import multiprocessing
import pathlib

from chrome import *
from grade import *
from sprites import *
from cast import *
from worlds import *
from wide import *

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMAGES = ROOT / 'public' / 'art'
FRAMES = ROOT / 'src' / 'constants' / 'sprites.json'
SHEET_WIDTH = 512
TICK_POSES = {'calm': 1, 'hips': 2, 'wrist': 1, 'cross': 2, 'angry': 2, 'jump': 1, 'stomp': 1, 'happy': 1, 'wave': 2}
CLEAR = (0, 0, 0, 0)


def classic_sprites():
    out = {}
    make = lambda key, w, h, fn: out.__setitem__(key, sprite(fn, w, h).pixels())
    for kind, fn in (('rock', rock), ('paper', paper), ('scissors', scissors)):
        for mood in MOODS:
            make(pose_key(kind, mood), FW, FH, lambda a: fn(a, mood))
        make(f'card-{kind}', CW, CH, lambda a: face(a, kind, True))
        make(f'card-{kind}-empty', CW, CH, lambda a: face(a, kind, False))
    make('paper-bandaged', FW, FH, lambda a: paper(a, 'lose', bandage=True))
    make('rock-wrapped', FW, FH, wrap)
    for pose, steps in TICK_POSES.items():
        for step in range(steps):
            make(f'tick-{pose}-{step}', 60, 64, lambda a: tick(a, pose, step))
    for n, name in enumerate(('coin', 'egg', 'moon', 'ghost')):
        make(f'back-{name}', CW, CH, lambda a: back(a, n, 0))
        make(f'back-{name}-alt', CW, CH, lambda a: back(a, n, 1))
    make('card-secret', CW, CH, secret)
    make('pointer-down', 16, 16, lambda a: pointer(a, True))
    make('puff', 32, 30, puff)
    make('star', 15, 15, star)
    make('burst-small', 52, 52, lambda a: burst(a, 0))
    make('burst-large', 64, 64, lambda a: burst(a, 1))
    make('slash', 64, 56, slash)
    make('shadow', 40, 13, shadow)
    for digit in '0159':
        out[f'digit-{digit}'] = lettering([digit], 1, 1.7, 0, 'cream', 4).pixels()
    return out


def word_sprites(style):
    return {'word-' + word.lower().replace(' ', '-'): lettering([word], 1.25, 1.75, 4.2, ramp).pixels() for word, ramp in WORDS[style].items()}


def classic_scenes():
    play = play_land()
    out = {'land-home': home_land().pixels(GRADE['dusk']), 'sky-home': sky('dusk', HOME_HY).pixels(), 'cloud-home': clouds('dusk', HOME_HY).pixels(GRADE['dusk'])}
    for time, grade in GRADE.items():
        out['land-' + time] = play.pixels(grade, GLOW[time])
        out['sky-' + time] = sky(time, PLAY_HY).pixels()
        out['cloud-' + time] = clouds(time, PLAY_HY).pixels(grade)
    return out


def interface_images():
    return {
        'frame': sprite(frame, 24, 24).pixels(),
        'weave': sprite(weave, W, 128).pixels(),
        'pointer-right': sprite(lambda a: pointer(a, False), 16, 16).pixels(),
        'logo': lettering([('ROCK PAPER', 1.28), ('SCISSORS', 1.86)], weight=1.62, gap=4.4, w=192, step=30, arc=5).pixels(),
    }


def pack_sheet(sprites):
    frames, x, y, shelf = {}, 0, 0, 0
    for key, rows in sorted(sprites.items(), key=lambda item: (-len(item[1]), item[0])):
        w, h = len(rows[0]), len(rows)
        if x + w > SHEET_WIDTH:
            x, y, shelf = 0, y + shelf + 1, 0
        frames[key] = [x, y, w, h]
        x, shelf = x + w + 1, max(shelf, h)
    sheet = [[CLEAR] * SHEET_WIDTH for _ in range(y + shelf)]
    for key, (left, top, w, _) in frames.items():
        for row, pixels in enumerate(sprites[key]):
            sheet[top + row][left:left + w] = pixels
    return sheet, frames


def save_images(style, images):
    folder = IMAGES / style
    folder.mkdir(parents=True, exist_ok=True)
    for name, rows in images.items():
        (folder / f'{name}.png').write_bytes(encode_png(rows))


def export_style(style):
    classic = style == 'classic'
    sprites = classic_sprites() if classic else cast_sprites(style)
    sheet, frames = pack_sheet({**sprites, **word_sprites(style)})
    save_images(style, {'sprites': sheet, **({**classic_scenes(), **interface_images()} if classic else world_images(style))})
    return style, dict(sorted(frames.items()))


def export_wide(job):
    save_images(*wide_job(job))


if __name__ == '__main__':
    fork = multiprocessing.get_context('fork')
    with fork.Pool(4) as pool, fork.Pool(4, widen) as wide_pool:
        wide = wide_pool.map_async(export_wide, WIDE_JOBS, chunksize=1)
        frames = dict(pool.map(export_style, ['classic', *CAST], chunksize=1))
        wide.get()
    FRAMES.write_text(json.dumps(frames))
