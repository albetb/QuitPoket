"""The logos of the expansions' names (logos/<set>-<language>.svg on two lines for the pack, -line.svg on one): outlines, no font in the app.

  python tools/logos.py          needs fontTools; the font (free, OFL) is taken from Google Fonts the first time, into the temporary folder

Set 1, "Ombre di Cenere": Trade Winds in the colours of its packs, from white through mint and green to light blue, its edges cut like a gem's: each
piece of an edge is lit or in shade by where it faces. A thin dark outline keeps it off the green of the pack.
"""
import math, os, re, sys, tempfile, urllib.request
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
def outline(c, eps=.12):
    """A contour as a closed line of few points."""
    p = points(c); h = len(p) // 2
    return thin(p[:h + 1], eps)[:-1] + thin(p[h:] + p[:1], eps)[:-1]
def trace(p):
    """A line as path data, each point written from the one before: shorter."""
    x, y = round(p[0][0], 1), round(p[0][1], 1); out = f'M{n1(x)} {n1(y)}l'; steps = []
    for u, v in p[1:]:
        dx, dy = round(u - x, 1), round(v - y, 1); x += dx; y += dy; steps.append(f'{n1(dx)} {n1(dy)}')
    return out + ' '.join(steps).replace(' -', '-')

COLOURS = ((0, '#ffffff'), (.3, '#d4ffdf'), (.58, '#6ff0ae'), (.82, '#25d3b8'), (1, '#14a9c8'))  # of a line of letters, from the top down
EDGES = ('#0c7f9c', '#1aa6b6', None, None, '#ecfff4', '#ffffff')                                      # from the edges in shade to the lit ones
DARK = '#04303f'

def edges(shapes):
    """The sides of the letters, one path for each of EDGES: the light comes from above, a little from the left."""
    area = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))
    way = 1 if area(max(shapes, key=lambda p: abs(area(p)))) > 0 else -1  # which way round the outer contours go
    out = [''] * len(EDGES)
    for p in shapes:
        run, last = [], None
        for a, b in zip(p, p[1:] + p[:1]):
            lit = way * ((a[1] - b[1]) * .45 + (b[0] - a[0]) * .9) / (math.dist(a, b) or 1) / math.hypot(.45, .9)
            i = min(len(EDGES) - 1, int((lit + 1) / 2 * len(EDGES)))
            if i != last:
                if run: out[last] += trace(run)
                run, last = [a], i
            run.append(b)
        out[last] += trace(run)
    return out

def gem(lines, *, row, line, deep, rim):
    """The drawing of one or two lines of letters, each with the whole run of the colours. row: on one line; line: width of the dark outline; deep: how
    far down it goes, as a thickness; rim: width of the cut edges."""
    cs = sum(lines, []); _, y0, _, y1 = box(cs); m = line / 2 + 1; n = range(len(lines))
    # every logo on a sheet of the same size, so that the page keeps its place before it has come: the letters in the middle on two lines, on the left on one
    top = -(ROW - y1 - deep - m) if row else (y1 + deep + y0 - H) / 2; left = -m if row else (W - SHEET) / 2; high = ROW if row else H
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{n1(left)} {n1(top)} {SHEET} {high}" width="{SHEET}" height="{high}"><defs>'
    for i, l in enumerate(lines):
        ys = sorted(p[1] for c in l for p in points(c)); a, b = ys[int(len(ys) * .03)], ys[int(len(ys) * .97)]  # the letters' bodies, not their tails
        svg += (f'<path id="l{i}" d="{''.join(trace(outline(c)) + 'z' for c in l)}"/><linearGradient id="g{i}" gradientUnits="userSpaceOnUse" x1="0" y1="{n1(a)}" x2="0" y2="{n1(b)}">'
            + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in COLOURS) + '</linearGradient>')
    both = ''.join(f'<use href="#l{i}"/>' for i in n); steps = max(1, round(deep / 1.5))
    svg += f'<g id="l">{both}</g><clipPath id="c">{both}</clipPath></defs><g fill="{DARK}" stroke="{DARK}" stroke-width="{n1(line)}" stroke-linejoin="round">'
    svg += ''.join(f'<use href="#l" y="{n1(deep * i / steps)}"/>' for i in range(steps, -1, -1)) + '</g>' + ''.join(f'<use href="#l{i}" fill="url(#g{i})"/>' for i in n)
    svg += f'<g clip-path="url(#c)" fill="none" stroke-width="{n1(rim * 2)}" stroke-linejoin="round" stroke-linecap="round">'
    return svg + ''.join(f'<path d="{d}" stroke="{c}"/>' for c, d in zip(EDGES, edges([outline(c) for c in cs])) if c and d) + '</g></svg>\n'

def stack(font, one, two, track=3, bow=.17, gap=7, tall=1.12):
    """Two lines as wide as each other, taller toward the sides, straight where they meet; the shorter one no more than a third larger."""
    a, b = write(font, one, track), write(font, two, track)
    ha, hb = (W / (box(l)[2] - box(l)[0]) * 100 for l in (a, b))
    wa, wb = (W * min(1, 1.34 * o / h) for h, o in ((ha, hb), (hb, ha)))
    out, y = [], 0
    for cs, w, up in ((a, wa, True), (b, wb, False)):
        cs = fit(cs, w, tall); h = box(cs)[3]; dx = (W - w) / 2
        grow = lambda x: 1 + bow * (2 * x / W - 1) ** 2
        out.append(move(cs, (lambda x, v: (x + dx, h - (h - v) * grow(x + dx))) if up else (lambda x, v, y=y: (x + dx, y + v * grow(x + dx)))))
        y += h + gap
    return out

big = lambda w, k=1.15: [(w[0], k), (w[1:], 1)]
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    wind = load('Trade Winds')
    for lang, one, small, two in (('it', 'OMBRE', 'DI', 'CENERE'), ('en', 'ASHEN', '', 'SHADOWS'), ('es', 'SOMBRAS', 'DE', 'CENIZA')):
        pair = stack(wind, big(one) + ([(' ', .3), (small, .5)] if small else []), big(two))
        row = fit(write(wind, big(one, 1.12) + [(' ', .55)] + ([(small, .62), (' ', .55)] if small else [(' ', .45)]) + big(two, 1.12), 4), W)
        for name, art in ((f'1-{lang}', gem(pair, row=False, line=7.5, deep=4, rim=2.2)), (f'1-{lang}-line', gem([row], row=True, line=4.1, deep=2.2, rim=1.2))):
            with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf8', newline='\n') as f: f.write(art)
            print(name, len(art))
