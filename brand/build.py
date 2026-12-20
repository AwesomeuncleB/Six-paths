"""Draws the Six Paths logo options and their test sheet. Run: python brand/build.py"""
import math, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, '..', 'source', 'public', 'fonts', 'Inter_600SemiBold.ttf')
GOLD, INK, CREAM, WHITE = '#d4a63e', '#0c0b09', '#f8f5ee', '#ffffff'
n = lambda v: f'{v:.3f}'.rstrip('0').rstrip('.')
poly = lambda pts: 'M' + 'L'.join(f'{n(x)} {n(y)}' for x, y in pts) + 'Z'

# ---- Marks. All are 24 units high. Each returns (path, width). ----
def mark_a():
    """Six uprights, one for each path. Their tops draw one roof."""
    w, g, slope, W = 3, 2, .7, 28
    top = lambda x: abs(x - W / 2) * slope
    return ''.join(poly([(x, top(x)), (x + w, top(x + w)), (x + w, 24), (x, 24)]) for x in [i * (w + g) for i in range(6)]), W

def mark_b():
    """One line with six equal sides: a roof, two walls, and a path that folds in to the centre."""
    s = 3.9
    R = (24 - s / 2 / math.sin(math.pi / 3) - s * math.sin(math.pi / 3)) / 1.5
    h = R * math.sqrt(3) / 2
    cx, cy = h + s / 2, R + s / 2 / math.sin(math.pi / 3)
    V = [(0, -R), (h, -R / 2), (h, R / 2), (0, 0), (-h, R / 2), (-h, -R / 2)]
    def offset(d):
        out = []
        for i, p in enumerate(V):
            a, b = V[i - 1], V[(i + 1) % 6]
            def line(p, q):
                dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy)
                return (p[0] + dy / L * d, p[1] - dx / L * d), (dx, dy)
            (p1, d1), (p2, d2) = line(a, p), line(p, b)
            t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0])
            out.append((p1[0] + d1[0] * t + cx, p1[1] + d1[1] * t + cy))
        return out
    return poly(offset(s / 2)) + poly(offset(-s / 2)[::-1]), 2 * h + s

def mark_c():
    """Three roofs made of six equal segments. A straight path runs up the middle."""
    W, gap, t, g = 28, 1.6, 4.2, 2.4
    half = (W - gap) / 2
    r = 24 - 3 * t - 2 * g
    d = ''
    for i in range(3):
        y = i * (t + g)
        left = [(0, y + r), (half, y), (half, y + t), (0, y + r + t)]
        d += poly(left) + poly([(W - x, yy) for x, yy in left][::-1])
    return d, W

MARKS = {'a': ('Six uprights', mark_a()), 'b': ('One folded line', mark_b()), 'c': ('Three roofs', mark_c())}

# ---- Wordmark: Inter 600, drawn as outlines, normal letter spacing, with the font's own kerning. ----
font = TTFont(FONT); glyphs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font['hmtx']
CAP, UPM = font['OS/2'].sCapHeight, font['head'].unitsPerEm
def kern(l, r):
    gpos = font['GPOS'].table
    idx = sorted({i for f in gpos.FeatureList.FeatureRecord if f.FeatureTag == 'kern' for i in f.Feature.LookupListIndex})
    for i in idx:
        for st in gpos.LookupList.Lookup[i].SubTable:
            st = getattr(st, 'ExtSubTable', st)
            if st.LookupType != 2 or l not in st.Coverage.glyphs: continue
            if st.Format == 1:
                for p in st.PairSet[st.Coverage.glyphs.index(l)].PairValueRecord:
                    if p.SecondGlyph == r: return (p.Value1 and getattr(p.Value1, 'XAdvance', 0)) or 0
            else:
                v = st.Class1Record[st.ClassDef1.classDefs.get(l, 0)].Class2Record[st.ClassDef2.classDefs.get(r, 0)].Value1
                return (v and getattr(v, 'XAdvance', 0)) or 0
    return 0
def text(s, cap):
    k, x, pen, prev = cap / CAP, 0, SVGPathPen(glyphs, ntos=n), None
    names = [cmap[ord(c)] for c in s]
    b = BoundsPen(glyphs); glyphs[names[0]].draw(b); x = -b.bounds[0]
    for g in names:
        if prev: x += kern(prev, g)
        glyphs[g].draw(TransformPen(pen, (k, 0, 0, -k, x * k, 0))); last = x; x += hmtx[g][0]; prev = g
    b = BoundsPen(glyphs); glyphs[names[-1]].draw(b)
    return pen.getCommands(), (last + b.bounds[2]) * k

# Sizing rule: capitals are 2/3 of the mark height. The mark and the letters stand on one baseline. The gap is half the mark.
CAP_H, GAP = 16, 10
WORD, WORD_W = text('Six Paths', CAP_H)
def svg(w, h, body, color, y0=0):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {n(y0)} {n(w)} {n(h)}" fill="{color}" role="img" aria-label="Six Paths">{body}</svg>'
def mark(o, c='currentColor'):
    d, w = MARKS[o][1]; return svg(w, 24, f'<path d="{d}"/>', c)
def horizontal(o, c='currentColor'):
    d, w = MARKS[o][1]; return svg(w + GAP + WORD_W + .3, 24, f'<path d="{d}"/><path transform="translate({n(w + GAP)} {12 + CAP_H / 2})" d="{WORD}"/>', c)
def stacked(o, c='currentColor'):
    d, w = MARKS[o][1]; k = 1.7; W = WORD_W
    return svg(W, 24 * k + 12 + CAP_H + .3, f'<path transform="translate({n((W - w * k) / 2)} 0) scale({k})" d="{d}"/><path transform="translate(0 {n(24 * k + 12 + CAP_H)})" d="{WORD}"/>', c)

def build_sheet():
    at = lambda s, h: s.replace('<svg ', f'<svg height="{h}" ', 1)
    cell = lambda cls, inner, cap: f'<figure><div class="box {cls}">{inner}</div><figcaption>{cap}</figcaption></figure>'
    cols = ''
    notes = {'a': 'Six uprights stand for the six paths. Their tops draw one roof.', 'b': 'One line with six equal sides. Roof, walls, and a path that leads in.', 'c': 'Six equal segments make three roofs. Closest to the current logo.'}
    for o, (name, _) in MARKS.items():
        m, h, s = mark(o), horizontal(o), stacked(o)
        cols += f'''<section><h2>Option {o.upper()}: {name}</h2><p>{notes[o]}</p>
        {cell('ink gold tall', at(s, 190), 'Gold on dark, stacked')}
        {cell('ink gold bar', at(h, 28) + '<span class="nav">Rent&emsp;Buy&emsp;Shortlets</span>', 'Dark header, 28 px')}
        {cell('cream', at(h, 48), 'Dark on cream, 48 px')}
        {cell('white sizes', ''.join(f'<span>{at(m, z)}<small>{z}</small></span>' for z in (16, 24, 48, 200)), 'Mark at 16, 24, 48 and 200 px')}
        <div class="two">{cell('white', at(h, 34), 'One-colour black').replace('<svg', '<svg style="color:#000"')}{cell('black', at(h, 34), 'One-colour white')}</div>
        <div class="two">{cell('ink gold gray', at(h, 34), 'Grayscale, on dark')}{cell('photo', at(h, 26) + f'<div class="panel">{at(h, 26)}</div>', 'On a photo: plain, then on a dark panel')}</div>
        <div class="two">{cell('cream', f'<div class="app">{at(m, 62)}</div><div class="fav">{at(m, 20)}</div>', 'App icon and favicon')}{cell('cream', f'<div class="stamp">{at(m, 46)}<b>Six Paths</b></div>', 'Stamp')}</div>
        {cell('street', f'<div class="sign">{at(h, 44)}</div>', 'Signboard')}
        </section>'''
    css = '''@font-face{font-family:Inter;src:url(../source/public/fonts/Inter_400Regular.ttf)}@font-face{font-family:Inter;font-weight:600;src:url(../source/public/fonts/Inter_600SemiBold.ttf)}
    *{box-sizing:border-box}body{margin:0;padding:32px;width:1680px;font:16px/1.5 Inter;color:#1a1712;background:#fff}h1{font-size:32px;line-height:1.25;margin:0 0 24px}h2{font-size:24px;line-height:1.25;margin:0}p{margin:8px 0 16px}
    main{display:grid;grid-template-columns:repeat(3,1fr);gap:32px}figure{margin:0 0 16px}figcaption,small{font-size:14px;color:#6f675a}figcaption{margin-top:4px}
    .box{height:112px;display:flex;align-items:center;justify-content:center;gap:24px;border:1px solid #e9e2d2;border-radius:8px;overflow:hidden;color:#0c0b09}svg{display:block;flex:none}
    .tall{height:290px}.ink{background:#0c0b09}.gold{color:#d4a63e}.cream{background:#f8f5ee}.black{background:#000;color:#fff}.bar{height:64px;justify-content:space-between;padding:0 24px}.nav{color:#fff;font-size:16px}
    .sizes{height:250px;align-items:flex-end;padding-bottom:16px}.sizes span{display:grid;justify-items:center;gap:4px}.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}.gray{filter:grayscale(1)}
    .photo{background:url(../source/public/photos/two-storey-house-palm-trees.webp) center/cover;color:#fff}.photo{flex-direction:column;gap:10px}.panel{background:#0c0b09;color:#d4a63e;padding:12px 16px;border-radius:8px}.app{width:88px;height:88px;border-radius:20px;background:#0c0b09;color:#d4a63e;display:grid;place-items:center}.fav{width:32px;height:32px;border-radius:6px;background:#0c0b09;color:#d4a63e;display:grid;place-items:center}
    .stamp{width:100px;height:100px;border:3px solid;border-radius:50%;display:grid;place-content:center;justify-items:center;font-size:12px;line-height:1.3;gap:2px;transform:rotate(-8deg)}.stamp svg{height:44px}
    .street{height:170px;background:#f1ece0;align-items:flex-start}.sign{margin-top:24px;background:#0c0b09;color:#d4a63e;padding:26px 34px;position:relative;border-radius:4px}.sign:before,.sign:after{content:"";position:absolute;top:100%;width:8px;height:90px;background:#6f675a}.sign:before{left:40px}.sign:after{right:40px}'''
    open(os.path.join(HERE, 'options.html'), 'w', encoding='utf-8').write(f'<!doctype html><meta charset="utf-8"><title>Six Paths logo options</title><style>{css}</style><h1>Six Paths logo options</h1><main>{cols}</main>')

if __name__ == '__main__':
    for o in MARKS:
        for kind, fn in (('mark', mark), ('horizontal', horizontal), ('stacked', stacked)):
            open(os.path.join(HERE, 'options', f'option-{o}-{kind}.svg'), 'w', encoding='utf-8').write(fn(o, INK))
        print(o, MARKS[o][1][1])
