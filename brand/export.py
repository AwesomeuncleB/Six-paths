"""Exports the approved logo (option B, one folded line). Run: python brand/export.py   (add --pages to skip the icons)
Writes the master files to brand/logo, and the web files to source/public and source/components/site/logo-paths.ts."""
import json, os, subprocess, sys, tempfile
from PIL import Image
from build import HERE, GOLD, INK, CREAM, WHITE, MARKS, WORD, WORD_W, GAP, CAP_H, svg, n, mark, horizontal, stacked

PUB = os.path.join(HERE, '..', 'source', 'public')
OUT = os.path.join(HERE, 'logo')
CHROME = os.environ.get('CHROME', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
os.makedirs(OUT, exist_ok=True)
D, W = MARKS['b'][1]
def put(path, s):
    with open(path, 'w', encoding='utf-8', newline='\n') as f: f.write(s)

COLOURS = {'gold': GOLD, 'dark': INK, 'black': '#000000', 'white': WHITE}
for kind, fn in (('horizontal', horizontal), ('stacked', stacked), ('mark', mark)):
    for name, c in COLOURS.items():
        put(os.path.join(OUT, f'six-paths-{kind}-{name}.svg'), fn('b', c))

def tile(share, radius, size=512):
    """The gold mark on a dark tile. share = mark height as a part of the tile."""
    k = size * share / 24
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}"><rect width="{size}" height="{size}" rx="{n(size * radius)}" fill="{INK}"/>'
            f'<path transform="translate({n((size - W * k) / 2)} {n((size - 24 * k) / 2)}) scale({n(k)})" fill="{GOLD}" d="{D}"/></svg>')

def chrome(html, w, h, out, pdf=False):
    with tempfile.TemporaryDirectory() as t:
        src = os.path.join(HERE, '_tmp.html'); put(src, html)
        args = [CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--default-background-color=00000000', f'--user-data-dir={t}\\p']
        args += ['--no-pdf-header-footer', f'--print-to-pdf={out}'] if pdf else [f'--window-size={w},{h}', f'--screenshot={out}']
        try: subprocess.run(args + ['file:///' + src.replace('\\', '/')], check=True, capture_output=True)
        finally: os.remove(src)
def raster(s, size):
    """Draws at 4x, then reduces, for clean edges."""
    big = os.path.join(HERE, '_big.png'); b = max(size * 4, 512)
    chrome(f'<!doctype html><style>*{{margin:0}}svg{{display:block;width:{b}px;height:{b}px}}</style>{s}', b, b, big)
    im = Image.open(big).convert('RGBA').crop((0, 0, b, b)).resize((size, size), Image.LANCZOS); im.load(); os.remove(big); return im

fav = tile(.74, .16)
put(os.path.join(PUB, 'favicon.svg'), fav)
if '--pages' not in sys.argv:
    icons = [raster(fav, z) for z in (16, 32, 48)]
    icons[2].save(os.path.join(PUB, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=icons[:2])
    for z, im in zip((16, 32, 48), icons): im.save(os.path.join(PUB, f'favicon-{z}.png'), optimize=True)
    square = tile(.56, 0)                      # Apple rounds the corners itself.
    raster(square, 180).convert('RGB').save(os.path.join(PUB, 'apple-touch-icon.png'), optimize=True)
    app = tile(.6, .18)
    for z in (192, 512): raster(app, z).save(os.path.join(PUB, f'icon-{z}.png'), optimize=True)
    raster(tile(.46, 0), 512).convert('RGB').save(os.path.join(PUB, 'icon-maskable-512.png'), optimize=True)   # Inside the 80% safe circle.
put(os.path.join(PUB, 'site.webmanifest'), json.dumps({
    'name': 'Six Paths', 'short_name': 'Six Paths', 'start_url': '/', 'display': 'browser', 'lang': 'en-NG',
    'background_color': CREAM, 'theme_color': INK,
    'icons': [{'src': f'/icon-{z}.png', 'sizes': f'{z}x{z}', 'type': 'image/png', 'purpose': 'any'} for z in (192, 512)]
           + [{'src': '/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, indent=2) + '\n')

FACE = ''.join(f"@font-face{{font-family:Inter;font-weight:{w};src:url(../source/public/fonts/Inter_{f}.ttf)}}" for w, f in ((400, '400Regular'), (600, '600SemiBold')))
at = lambda s, h: s.replace('<svg ', f'<svg height="{h}" ', 1)
og = os.path.join(HERE, '_og.png')
chrome(f'''<!doctype html><meta charset="utf-8"><style>{FACE}*{{margin:0;box-sizing:border-box}}body{{width:1200px;height:630px;background:{INK};color:#fff;padding:0 96px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;font:400 40px/1.35 Inter}}svg{{display:block}}p{{margin-top:56px;max-width:900px}}</style>{at(horizontal('b', GOLD), 132)}<p>Real estate, development, management and consultation in Nigeria.</p>''', 1200, 630, og)
Image.open(og).convert('RGB').crop((0, 0, 1200, 630)).save(os.path.join(PUB, 'og.png'), optimize=True); os.remove(og)

put(os.path.join(HERE, '..', 'source', 'components', 'site', 'logo-paths.ts'), f'''// Made by brand/export.py. Do not edit by hand.
export const markPath = '{D}';
export const markWidth = {n(W)};
export const wordPath = '{WORD}';
export const wordX = {n(W + GAP)};
export const lockupWidth = {n(W + GAP + WORD_W + .3)};
''')

# ---- One-page guide ----
H = lambda c: horizontal('b', c)
L = W + GAP + WORD_W
clear = (f'<svg viewBox="-18 -18 {n(L + 36)} 60" height="150"><rect x="-16" y="-16" width="{n(L + 32)}" height="56" fill="{CREAM}" stroke="#a38b59" stroke-width=".4" stroke-dasharray="1.5 1.5"/>'
         f'<rect x="0" y="0" width="{n(L)}" height="24" fill="none" stroke="#a38b59" stroke-width=".4" stroke-dasharray="1.5 1.5"/><g fill="{INK}"><path d="{D}"/><path transform="translate({n(W + GAP)} {12 + CAP_H / 2})" d="{WORD}"/></g>'
         + ''.join(f'<path d="M{x} {y}h16v16h-16z" fill="#d4a63e" opacity=".35"/><text x="{n(float(x) + 8)}" y="{y + 10}" font-size="6" text-anchor="middle" fill="{INK}" font-family="Inter" font-weight="600">S</text>' for x, y in (('-16', -16), (n(L), 24), ('-16', 24), (n(L), -16))) + '</svg>')
box = lambda bg, inner, cap: f'<figure><div class="b" style="background:{bg}">{inner}</div><figcaption>{cap}</figcaption></figure>'
bad = lambda inner, cap, bg=WHITE: f'<figure><div class="b bad" style="background:{bg}">{inner}</div><figcaption>{cap}</figcaption></figure>'
grad = H('url(#g)').replace('>', '><defs><linearGradient id="g"><stop stop-color="#f1cd6d"/><stop offset="1" stop-color="#8a641d"/></linearGradient></defs>', 1)
guide = f'''<!doctype html><html lang="en-NG"><meta charset="utf-8"><title>Six Paths logo guide</title><style>{FACE}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0}}body{{width:794px;padding:40px 44px;background:#fff;color:#1a1712;font:400 13px/1.45 Inter;-webkit-print-color-adjust:exact}}svg{{display:block;flex:none;max-width:100%}}
h1{{font-size:28px;font-weight:600;line-height:1.25}}h2{{font-size:17px;font-weight:600;margin:20px 0 8px}}.r{{display:grid;gap:12px}}.b{{height:74px;display:flex;align-items:center;justify-content:center;gap:14px;border:1px solid #e9e2d2;border-radius:8px;overflow:hidden}}
figcaption{{margin-top:4px;color:#6f675a;font-size:12px}}.top{{display:flex;justify-content:space-between;align-items:center}}.two{{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:center}}li{{margin:4px 0}}ul{{padding-left:18px}}.bad{{border-color:#b3261e}}</style>
<div class="top"><h1>Six Paths logo guide</h1>{at(H(INK), 30)}</div>
<h2>Versions</h2><div class="r" style="grid-template-columns:1.4fr 1fr .8fr">{box(INK, at(H(GOLD), 34), 'Horizontal. Use this one first.')}{box(INK, at(stacked('b', GOLD), 56), 'Stacked. For square spaces.')}{box(INK, at(mark('b', GOLD), 40), 'Mark. For icons and stamps.')}</div>
<h2>Clear space</h2><div class="two">{clear}<ul><li>Keep a space around the logo. It equals the height of the letter S.</li><li>Put no text, line or photo edge in this space.</li><li>The capitals are two thirds of the mark height.</li><li>The gap after the mark equals five twelfths of its height.</li><li>The letters are centred on the height of the mark.</li></ul></div>
<h2>Minimum sizes</h2><div class="two"><div class="b" style="gap:48px">{at(H(INK), 24)}{at(mark('b', INK), 16)}</div><ul><li>Horizontal logo: 24 px high on screen.</li><li>Mark: 16 px high on screen.</li><li>Below 24 px, use the mark only.</li></ul></div>
<h2>Colours</h2><div class="r" style="grid-template-columns:repeat(5,1fr)">{box(INK, at(H(GOLD), 20), f'Gold {GOLD} on dark {INK}')}{box(CREAM, at(H(INK), 20), f'Dark on cream {CREAM}')}{box(WHITE, at(H(INK), 20), 'Dark on white')}{box(WHITE, at(H('#000'), 20), 'One-colour black')}{box('#000', at(H(WHITE), 20), 'One-colour white')}</div>
<h2>Do not</h2><div class="r" style="grid-template-columns:repeat(5,1fr)">{bad(at(H(GOLD), 20), 'Put gold on a light area. It is too faint.')}{bad(at(grad, 20), 'Add a gradient, glow or shadow.', INK)}{bad(f'<div style="transform:scaleX(1.35) scaleY(.8)">{at(H(INK), 18)}</div>', 'Stretch or squash it.')}{bad(f'<div style="transform:rotate(-14deg)">{at(H(INK), 20)}</div>', 'Turn it.')}{bad(at(H(WHITE), 20), 'Put it directly on a photo. Use a dark panel.', 'url(../source/public/photos/two-storey-house-palm-trees.webp) center/cover')}</div>
<h2>Name</h2><p>The logo says &ldquo;Six Paths&rdquo;. Use &ldquo;Six Paths Assets Ltd&rdquo; only in the footer and in legal text.</p></html>'''
chrome(guide, 794, 1123, os.path.join(HERE, 'logo-guide.png'))
chrome(guide, 0, 0, os.path.join(HERE, 'logo-guide.pdf'), pdf=True)
print('done')
