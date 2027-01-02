"""The logos of the expansions' names (logos/<set>-<language>.svg on two lines for the pack, -line.svg on one): outlines, no font in the app.

  python tools/logos.py          needs fontTools; the font (free, OFL) is taken from Google Fonts the first time, into the temporary folder

Set 1, "Ombre di Cenere": Trade Winds, white as ash, and the wind takes it away from the right. Every flake in the air comes from a bite in the
edge of a letter: the same piece, smaller the farther it has gone. The bites are only on the edges, so the letters stay readable.
"""
import math, os, random, re, sys, tempfile, urllib.request
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'logos')
W = 300                       # width of the letters in the drawing
SHEET, H, ROW = 352, 224, 50  # width of the sheets, height on two lines and on one (js/ui/card.js, css/card.css .lg)

def load(family):
    path = os.path.join(tempfile.gettempdir(), family.replace(' ', '') + '.ttf')
    if not os.path.exists(path):
        css = urllib.request.urlopen('https://fonts.googleapis.com/css2?family=' + family.replace(' ', '+')).read().decode()
        urllib.request.urlretrieve(re.search(r'https://[^)]+', css)[0], path)
    f = TTFont(path)
    return f, f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm

def segments(rec):
    """Contours as quadratic pieces (from, control, to); long straight ones cut, so that they bend with the line."""
    out, cur, at = [], [], None
    def straight(b):
        nonlocal at
        n = max(1, int(math.dist(at, b) / 150)); a = at
        for i in range(n):
            p, q = ([a[k] + (b[k] - a[k]) * j / n for k in (0, 1)] for j in (i, i + 1))
            cur.append((p, [(p[k] + q[k]) / 2 for k in (0, 1)], q))
        at = b
    for op, a in rec:
        if op == 'moveTo': cur, at, first = [], a[0], a[0]
        elif op == 'lineTo': straight(a[0])
        elif op == 'qCurveTo':
            for i, c in enumerate(a[:-1]):
                e = a[-1] if i == len(a) - 2 else tuple((c[k] + a[i + 1][k]) / 2 for k in (0, 1))
                cur.append((at, c, e)); at = e
        elif op == 'closePath':
            if math.dist(at, first) > 1: straight(first)
            out.append(cur)
    return out

def write(font, parts, track):
    """[(text, size)] in a row, baseline at 0: contours."""
    _, glyphs, cmap, em = font
    x, out = 0, []
    for text, size in parts:
        k = 100 / em * size
        for ch in text:
            if ch == ' ': x += 30 * size; continue
            pen = DecomposingRecordingPen(glyphs); glyphs[cmap[ord(ch)]].draw(pen)
            out += [[tuple((x + p[0] * k, -p[1] * k) for p in s) for s in c] for c in segments(pen.value)]
            x += glyphs[cmap[ord(ch)]].width * k + track * size
    return out

move = lambda cs, f: [[tuple(f(*p) for p in s) for s in c] for c in cs]
def box(cs):
    X, Y = zip(*(p for c in cs for s in c for p in (s[0], s[2])))
    return min(X), min(Y), max(X), max(Y)
def fit(cs, w, tall=1):
    a, b, c, _ = box(cs); k = w / (c - a)
    return move(cs, lambda x, y: ((x - a) * k, (y - b) * k * tall))
n1 = lambda v: (f'{v:.1f}'.rstrip('0').rstrip('.').replace('0.', '.', 1) if abs(v) < 1 else f'{v:.1f}'.rstrip('0').rstrip('.')) if abs(v) >= .05 else '0'
def thin(p, eps):
    """A line of points without those that change it by less than eps."""
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; l = math.hypot(bx - ax, by - ay) or 1e-9
    far, i = max((abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l if l > 1e-6 else math.hypot(x - ax, y - ay), k) for k, (x, y) in enumerate(p[1:-1], 1))
    return thin(p[:i + 1], eps)[:-1] + thin(p[i:], eps) if far > eps else [p[0], p[-1]]
def points(c):
    return [tuple((1 - t) ** 2 * p[k] + 2 * t * (1 - t) * q[k] + t * t * r[k] for k in (0, 1)) for p, q, r in c for t in (0, .25, .5, .75)]
def d_of(polys, eps=0):
    """Closed shapes as one path, each point written from the one before: shorter."""
    out = ''
    for p in polys:
        if eps: h = len(p) // 2; p = thin(p[:h + 1], eps)[:-1] + thin(p[h:] + p[:1], eps)[:-1]
        x, y = round(p[0][0], 1), round(p[0][1], 1); out += f'M{n1(x)} {n1(y)}l'; steps = []
        for u, v in p[1:]:
            dx, dy = round(u - x, 1), round(v - y, 1); x += dx; y += dy; steps.append(f'{n1(dx)} {n1(dy)}')
        out += ' '.join(steps).replace(' -', '-') + 'z'
    return out

def torn(cs, rnd, count, start, size, far, up, right, line):
    """Bites on the edges of the letters, denser toward the right and where the wind (up and to the right) leaves them, and the flakes they
    became, where they are in the open air. start: the share of the width where it begins; size: of a bite; far: how far the last ones go; up, right: no
    farther than; line: width of the letters' outline."""
    x0, y0, x1, y1 = box(cs); shapes = [points(c) for c in cs]; edge = []
    for sh in shapes:
        for p, q in zip(sh, sh[1:] + sh[:1]):
            l = math.dist(p, q)
            if l < .05: continue
            nx, ny = (p[1] - q[1]) / l, (q[0] - p[0]) / l  # away from the letter (y goes down)
            s = ((p[0] - x0) / (x1 - x0) - start) / (1 - start)
            if s > 0: edge.append((l * s ** 1.6 * max(.06, .15 + nx * .8 - ny * .6), p, s))
    def splinter(r):
        """A sharp piece, longer than wide."""
        n = rnd.choice((3, 4, 4, 5)); a = sorted(rnd.uniform(0, 6.28) if n > 4 else k * 6.283 / n + rnd.uniform(-.55, .55) for k in range(n))
        return [(r * rnd.uniform(.75, 1.15) * 1.45 * math.cos(t), r * rnd.uniform(.6, 1) * .85 * math.sin(t)) for t in a]
    turned = lambda sh, x, y, k, a: [(x + k * (u * math.cos(a) - v * math.sin(a)), y + k * (u * math.sin(a) + v * math.cos(a))) for u, v in sh]
    def inside(x, y):
        odd = False
        for sh in shapes:
            for (ax, ay), (bx, by) in zip(sh, sh[1:] + sh[:1]):
                if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: odd = not odd
        return odd
    near = [p for sh in shapes for p in sh]
    bites, air, spots = [], [], []
    for _ in range(count * 6):
        if len(spots) >= count: break
        _, (x, y), s = rnd.choices(edge, [e[0] for e in edge])[0]
        r = size * (.45 + .75 * rnd.random() ** 1.5) * (.55 + .6 * s)
        if any(math.dist((x, y), (u, v)) < (r + w) * 1.05 for u, v, w in spots): continue
        spots.append((x, y, r)); sh = splinter(r); bites.append(turned(sh, x, y, 1.15, rnd.uniform(-.9, .1)))
        for _ in range(3):
            go = far * (.1 + .9 * rnd.random() ** 1.3) * (.4 + .6 * s); k = 1.1 - .65 * go / far
            fx, fy = x + go * .82, y - go * (.3 + .4 * go / far) + rnd.uniform(-4, 4)
            if fy < up or fx > right or any(math.dist((fx, fy), a[:2]) < (r * k + a[2]) * 1.6 for a in air): continue
            if min(math.dist((fx, fy), p) for p in near) < line / 2 + r * k * 1.1 or inside(fx, fy): continue
            air.append((fx, fy, r * k, turned(sh, fx, fy, k, rnd.uniform(-1, .3)))); break
    # the outline too gives way, at the far right only; then the finer ash, thinner the farther it is
    holes, out = [], [(p, s, w) for w, p, s in edge if s > .72]
    for _ in range(count * 8):
        if len(holes) >= count // 3: break
        (x, y), s, w = rnd.choices(out, [o[2] for o in out])[0]; a = rnd.uniform(-1.25, .45)
        x, y, r = x + (line / 2 + .6) * math.cos(a), y + (line / 2 + .6) * math.sin(a), line * rnd.uniform(.22, .5)
        if inside(x, y) or min(math.dist((x, y), p) for p in near) < line / 2 - .8 or any(math.dist((x, y), h[:2]) < (r + h[2]) * 1.15 for h in holes): continue
        holes.append((x, y, r, turned(splinter(r), x, y, 1, a + 1.57)))
    for _ in range(count * 40):
        if len(air) >= count * 1.5: break
        _, (x, y), s = rnd.choices(edge, [e[0] for e in edge])[0]; go = far * rnd.random() ** .8 * (.5 + .6 * s)
        r = size * rnd.uniform(.16, .5) * (1.15 - .5 * go / far); fx, fy = x + go * .85, y - go * (.25 + .5 * go / far) + rnd.uniform(-5, 5)
        if fy < up or fx > right or any(math.dist((fx, fy), a[:2]) < (r + a[2]) * 1.5 + .8 for a in air): continue
        if min(math.dist((fx, fy), p) for p in near) < line / 2 + r or inside(fx, fy): continue
        air.append((fx, fy, r, turned(splinter(r), fx, fy, 1, rnd.uniform(-1, .2))))
    return d_of(bites), d_of([h[3] for h in holes]), d_of([a[3] for a in air])

def ash(cs, *, seed, row, line, deep, light, **wind):
    """The drawing. row: on one line; line: width of the dark outline; deep: how far down it goes, as a thickness; light: of the lit upper edge."""
    x0, y0, x1, y1 = box(cs); m = line / 2 + 1
    # every logo on a sheet of the same size, so that the page keeps its place before it has come: the letters in the middle on two lines, on the left on one
    top = -(ROW - y1 - deep - m) if row else (y1 + deep - H) / 2 - 8; left = -m if row else -18; wide, high = SHEET, ROW if row else H
    bites, holes, air = torn(cs, random.Random(seed), line=line, up=top + 3, right=left + wide - 4, **wind)
    full = f'M{n1(left)} {n1(top)}h{wide}v{high}h-{wide}z'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{n1(left)} {n1(top)} {wide} {high}" width="{wide}" height="{high}"><defs><path id="l" d="{d_of([points(c) for c in cs], .12)}"/><path id="a" d="{air}"/>'
        f'<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="{n1(y0)}" x2="0" y2="{n1(y1)}"><stop stop-color="#fff"/><stop offset=".55" stop-color="#eef5f6"/><stop offset="1" stop-color="#b9d0d6"/></linearGradient>'
        f'<clipPath id="c"><use href="#l"/></clipPath>'
        + ''.join(f'<mask id="{i}" maskUnits="userSpaceOnUse" x="{n1(left)}" y="{n1(top)}" width="{wide}" height="{high}"><path d="{full}" fill="#fff"/><path d="{d}"/></mask>' for i, d in (('m', bites), ('o', holes))) + f'</defs>'
        f'<g mask="url(#o)" fill="#06303d" stroke="#06303d" stroke-width="{line}" stroke-linejoin="round"><use href="#l" y="{deep}"/><use href="#l" y="{n1(deep / 2)}"/><use href="#l"/></g>'
        f'<g mask="url(#m)"><use href="#l" fill="url(#g)"/><g clip-path="url(#c)"><use href="#l" fill="none" stroke="#7fa3ad" stroke-width="{light}" y="{n1(-light * .55)}"/><use href="#l" fill="none" stroke="#fff" stroke-width="{light}" y="{n1(light * .55)}"/></g></g>'
        f'<use href="#a" y="{n1(deep * .4)}" fill="#06303d" stroke="#06303d" stroke-width="{n1(line * .13)}" stroke-linejoin="round"/><use href="#a" fill="#f6fbfb"/></svg>\n')

def stack(font, one, two, track=3, bow=.17, gap=7, tall=1.12):
    """Two lines as wide as each other, taller toward the sides, straight where they meet; the shorter one no more than a third larger."""
    a, b = write(font, one, track), write(font, two, track)
    ha, hb = (W / (box(l)[2] - box(l)[0]) * 100 for l in (a, b))
    wa, wb = (W * min(1, 1.34 * o / h) for h, o in ((ha, hb), (hb, ha)))
    out, y = [], 0
    for cs, w, up in ((a, wa, True), (b, wb, False)):
        cs = fit(cs, w, tall); h = box(cs)[3]; dx = (W - w) / 2
        grow = lambda x: 1 + bow * (2 * x / W - 1) ** 2
        out += move(cs, (lambda x, v: (x + dx, h - (h - v) * grow(x + dx))) if up else (lambda x, v, y=y: (x + dx, y + v * grow(x + dx))))
        y += h + gap
    return out

big = lambda w, k=1.15: [(w[0], k), (w[1:], 1)]
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    wind = load('Trade Winds')
    for lang, one, small, two in (('it', 'OMBRE', 'DI', 'CENERE'), ('en', 'ASHEN', '', 'SHADOWS'), ('es', 'SOMBRAS', 'DE', 'CENIZA')):
        pair = stack(wind, big(one) + ([(' ', .3), (small, .5)] if small else []), big(two))
        row = fit(write(wind, big(one, 1.12) + [(' ', .55)] + ([(small, .62), (' ', .55)] if small else [(' ', .45)]) + big(two, 1.12), 4), W)
        for name, art in ((f'1-{lang}', ash(pair, row=False, seed=5, line=10, deep=4, light=2.4, count=54, start=.34, size=5.6, far=78)),
                          (f'1-{lang}-line', ash(row, row=True, seed=9, line=7.5, deep=2, light=1.3, count=22, start=.5, size=3, far=32))):
            with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf8', newline='\n') as f: f.write(art)
            print(name, len(art))
