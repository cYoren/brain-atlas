"""Make every Brain Atlas icon from the cortex mesh and two hand-set pixel drawings.

One brain, seen from its left side, light from the upper left, three inks. Dots only work when they are big enough
to see, so the drawing changes with size:
  16 px        TAB, every cell placed by hand            -> favicon-16.png
  28 and 32 px MARK, every cell placed by hand           -> mark.svg (in the header), icon.svg, favicon-32.png
  180 px up    MARK's folds on a 36-cell grid, lit by the mesh and dithered with the app's 8 by 8 threshold grid
                                                         -> apple-touch-icon.png, icon-*.png
Run from the repository root: python3 scripts/make-icon.py [output folder]. Needs Pillow and numpy.
"""
import base64, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
GROUND, VIOLET, LILAC = "#111015", "#6a35f0", "#d9c8ff"

# v violet, l lilac, . a fold or the ground. The front of the brain is on the left.
TAB = """
.....lll.lv...
...lllv.llvv..
..ll..v.lvv.v.
.ll.ll.lvv.lvv
ll.llv.lvv.lvv
lvvlvv.lvvvv.v
vvvvvvvvvv..lv
.vvvvvv...lllv
..vvv...lll.v.
.....llll..lv.
.....lvvvvvv..
"""
MARK = """
...........llll.llv.........
........lllllvv.llvvv.......
......lllllvvv.llvvvv.v.....
....llllvvv.vv.lvvvv.lvv....
...lllvvv...vv.lvvvv.lvvv...
..lllvv..lll.lv.lvv.llv.vv..
.lllvv.lllvv.lvv.v.llvv.lvv.
.llvv.lllvvv.lvv.v.lvvvv.lv.
llvv.lllvvv.v.lv.lvvvvvv.lvv
llvv.llvv..lv.lv.lvv.lvvvvvv
lvvvvvvv.lllv.lv.lvv.lv.vvvv
vvvvvvv.lllvv.vvvvv.llvv.lvv
vvvvvv.llvvvvvvvv..llvvv.lvv
.vvvvvvvvvvvvvv..lllvvv.lvvv
.vvvvvvvvvvv...lllvvv..llvv.
..vvvvvvvv...lllvvv..lllvvv.
....vvvv..llllvv...lllvvvv..
.........lllvv...lllvvvvv...
.........llvv.lllllvvvv.....
.........lvvvvvvvvvvvv......
..........vvvvvvvvv.........
"""
# The same folds as lines, in MARK's columns and rows, for the larger grid
FOLDS = {
    "central": [(14, 0), (14, 2), (14, 3), (15, 4), (15, 5), (16, 6), (16, 10)],
    "superior frontal": [(11, 3), (11, 4), (8, 4.6), (6.5, 6), (5, 7.5), (4.6, 9)],
    "precentral": [(12, 4), (12, 7), (13, 8), (13, 11)],
    "inferior frontal": [(11, 8), (9.5, 9), (8, 10), (7, 11.3), (6, 12)],
    "intraparietal": [(21, 1), (20, 4), (18.4, 6), (18, 7.5)],
    "occipital": [(23, 5), (24, 6), (24, 7), (25, 8)],
    "lateral": [(8.5, 16), (11, 15.6), (13, 14.4), (15.5, 13.2), (18, 12), (19.7, 10.7), (20, 9)],
    "superior temporal": [(13, 18), (14.5, 17), (17, 16.3), (19.6, 14.8), (22, 13.4), (23.4, 12), (23, 10)],
}
CELLS = 36  # the large drawing is this many cells wide
# strays the threshold grid leaves on it, set by hand: (column, row): ink
RETOUCH = {(12, 20): ".", (12, 23): "l", (35, 10): "v", (34, 12): "v"}


# ---------- small sizes: the drawings as they are
def cells(text):
    return np.array([list(r) for r in text.split()])


def inks(g):
    """Lilac sits on violet, so no seam can open between them at an odd zoom."""
    return {VIOLET: g != ".", LILAC: g == "l"}


def place(a, w, h):
    """Centre a drawing on a w by h grid; the spare row goes below."""
    y, x = (h - a.shape[0]) // 2, (w - a.shape[1]) // 2
    out = np.zeros((h, w), bool)
    out[y : y + a.shape[0], x : x + a.shape[1]] = a
    return out


def grown(a):
    """The drawing plus one cell all round: the dark edge that holds the shape on a light tab bar."""
    p = np.pad(a, 1)
    return (p | np.roll(p, 1, 0) | np.roll(p, -1, 0) | np.roll(p, 1, 1) | np.roll(p, -1, 1))[1:-1, 1:-1]


def outline(a):
    """Cells as one path that walks their edges, filled inside, holes the other way round."""
    p = np.pad(a, 1)
    nxt = {}
    for y, x in zip(*np.nonzero(p)):
        for near, s, e in (((y - 1, x), (x, y), (x + 1, y)), ((y, x + 1), (x + 1, y), (x + 1, y + 1)),
                           ((y + 1, x), (x + 1, y + 1), (x, y + 1)), ((y, x - 1), (x, y + 1), (x, y))):
            if not p[near]:
                nxt.setdefault(s, []).append(e)
    d, at = "", (0, 0)
    while nxt:
        start = min(nxt, key=lambda q: (abs(q[0] - 1 - at[0]) + abs(q[1] - 1 - at[1]), q))
        loop, cur, way = [start], start, None
        while True:
            opts = nxt[cur]
            turn = lambda e: (way is not None) and way[0] * (e[1] - cur[1]) - way[1] * (e[0] - cur[0])
            e = max(opts, key=turn) if way else opts[0]  # at a corner touch, keep to the same cell
            opts.remove(e)
            if not opts:
                del nxt[cur]
            way, cur = (e[0] - cur[0], e[1] - cur[1]), e
            loop.append(cur)
            if cur == start:
                break
        pts = [q for i, q in enumerate(loop[:-1])
               if (loop[i - 1 if i else -2][0] != loop[i + 1][0]) and (loop[i - 1 if i else -2][1] != loop[i + 1][1])]
        sep = lambda v: ("" if v < 0 or not d else " ") + str(v)
        x, y = pts[0][0] - 1, pts[0][1] - 1
        d += f"m{x - at[0]}{'' if y < at[1] else ' '}{y - at[1]}" if d else f"M{x} {y}"
        for a0, b0 in zip(pts, pts[1:]):
            d += f"h{b0[0] - a0[0]}" if a0[1] == b0[1] else f"v{b0[1] - a0[1]}"
        d += "z"
        at = (x, y)
    return d


def svg(w, h, layers):
    body = "".join(f'<path fill="{c}" d="{outline(a)}"/>' for c, a in layers.items())
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">{body}</svg>\n'


# ---------- large sizes: the same brain, dithered
def mesh_light(size, az=170, el=12):
    """How much the app's key light falls on each point of the mesh, seen as the drawing sees it, and where it is."""
    d = json.load(open("data/brain-lite.json"))
    n = d["n"]
    v = np.frombuffer(base64.b64decode(d["verts"]), np.int8).reshape(7, n).T.astype(float)
    f = np.cumsum(np.frombuffer(base64.b64decode(d["faces"]), "<i2").reshape(3, -1), axis=1).T.astype(int)
    f = np.r_[f, f + n // 2]
    a, e = np.radians(az), np.radians(el)
    z = np.array([np.cos(e) * np.cos(a), np.cos(e) * np.sin(a), np.sin(e)])
    x = np.array([-np.sin(a), np.cos(a), 0])
    B = np.array([x, np.cross(z, x), z])
    P, N, far = v[:, :3] * d["scale"] @ B.T, v[:, 3:6] / 127 @ B.T, 1.48 * d["R"]
    xy = P[:, :2] * (far / (far - P[:, 2]))[:, None] * [1, -1]
    lo, hi = xy.min(0), xy.max(0)
    xy = (xy - (lo + hi) / 2) * size / (hi - lo).max() + size / 2
    key = np.array([-0.45, 0.62, 0.64])
    key /= np.linalg.norm(key)
    depth, light = np.full((size, size), -1e9), np.zeros((size, size))
    for t in f:
        (x0, y0), (x1, y1), (x2, y2) = xy[t]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if area >= 0:  # faces away
            continue
        x_, y_ = np.array([x0, x1, x2]), np.array([y0, y1, y2])
        l, r = max(0, int(x_.min())), min(size, int(x_.max()) + 1)
        u, b = max(0, int(y_.min())), min(size, int(y_.max()) + 1)
        gx, gy = np.meshgrid(np.arange(l, r) + 0.5, np.arange(u, b) + 0.5)
        w1 = ((gx - x0) * (y2 - y0) - (x2 - x0) * (gy - y0)) / area
        w2 = ((x1 - x0) * (gy - y0) - (gx - x0) * (y1 - y0)) / area
        w0 = 1 - w1 - w2
        zz = w0 * P[t[0], 2] + w1 * P[t[1], 2] + w2 * P[t[2], 2]
        m = (w0 >= 0) & (w1 >= 0) & (w2 >= 0) & (zz > depth[u:b, l:r])
        depth[u:b, l:r][m] = zz[m]
        nn = w0[..., None] * N[t[0]] + w1[..., None] * N[t[1]] + w2[..., None] * N[t[2]]
        light[u:b, l:r][m] = np.clip(nn @ key / np.linalg.norm(nn, axis=-1), 0, 1)[m]
    return light, (depth > -1e9).astype(float)


def bayer(h, w):
    """The threshold grid of dither.js."""
    y, x = np.mgrid[:h, :w]
    b = lambda p, q: (2 * p + 3 * q) % 4
    return (16 * b(x % 2, y % 2) + 4 * b(x // 2 % 2, y // 2 % 2) + b(x // 4 % 2, y // 4 % 2) + 0.5) / 64


def fold(points, n, m):
    """One fold as a line of single cells, corners taken off."""
    p = np.array(points, float)
    for _ in range(4):
        p = np.r_[p[:1], np.stack([p[:-1] * 0.75 + p[1:] * 0.25, p[:-1] * 0.25 + p[1:] * 0.75], 1).reshape(-1, 2), p[-1:]]
    path = []
    for x, y in (p + 0.5) * n / 28:
        if not path or path[-1] != (int(x), int(y)):
            path.append((int(x), int(y)))
    i = 1
    while i < len(path) - 1:
        a, b = path[i - 1], path[i + 1]
        if abs(a[0] - b[0]) == 1 and abs(a[1] - b[1]) == 1:
            path.pop(i)
        else:
            i += 1
    im = Image.new("1", (n, m))
    ImageDraw.Draw(im).line(path, fill=1)
    return np.array(im)


def large(n=CELLS):
    g = cells(MARK)
    solid = g != "."
    for row in solid:  # close the folds, keep the notch in front of the temporal lobe
        at = np.nonzero(row)[0]
        row[at[0] : at[-1] + 1] = True
    solid[16, 8:10] = False
    m = round(n * g.shape[0] / g.shape[1])
    shape = np.array(Image.fromarray(solid.astype("float32")).resize((n, m), Image.BICUBIC)) > 0.5
    cut = np.zeros((m, n), bool)
    for name, pts in FOLDS.items():
        line = fold(pts, n, m)
        cut |= line
        y, x = np.nonzero(line)  # the two landmarks are two cells wide where they open
        if name == "lateral":
            q = x < n * 0.6
            cut[np.minimum(y[q] + 1, m - 1), x[q]] = True
        if name == "central":
            q = y < m * 0.36
            cut[y[q], x[q] - 1] = True
    body = shape & ~cut

    # how far each cell lies from the edge that faces the light
    step, dist = 0.25, np.full((m, n), 14.0)
    y, x = np.mgrid[:m, :n] + 0.5
    for q in np.arange(step, 14, step):
        X, Y = np.floor(x - 0.55 * q).astype(int), np.floor(y - 0.84 * q).astype(int)
        inside = (X >= 0) & (Y >= 0)
        inside[inside] = body[Y[inside], X[inside]]
        dist = np.where(~inside & (dist == 14), q, dist)

    # the mesh says how strongly each part of the head is lit, so how far that light reaches
    soft = lambda a: np.array(Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(3))) / 255
    light, seen = (a.reshape(n, 8, n, 8).mean((1, 3)) for a in mesh_light(n * 8))
    key = (soft(light) / np.maximum(soft(seen), 0.05))[(n - m) // 2 :][:m]
    reach = (0.45 + 0.75 * np.clip((key - 0.25) / 0.45, 0, 1)) * n / 28 * 0.75
    tone = 1 - (dist - 0.8 * reach) / (5 * reach)
    lit = body & (tone > bayer(m, n) * 0.92 + 0.04)
    out = np.where(lit, "l", np.where(body, "v", "."))
    for (cx, cy), ink in RETOUCH.items():
        out[cy, cx] = ink
    return out


# ---------- files
def png(name, size, cell, g, clear=False, edge=False):
    """An indexed PNG, whole pixels per cell, centred."""
    pal = [GROUND, VIOLET, LILAC]
    im = np.full((size, size), 3 if clear else 0, np.uint8)
    h, w = g.shape[0] * cell, g.shape[1] * cell
    big = lambda a: place(np.kron(a, np.ones((cell, cell), bool)), size, size)
    if edge:
        im[grown(big(g != "."))] = 0
    for i, a in enumerate(inks(g).values(), 1):
        im[big(a)] = i
    p = Image.fromarray(im, "P")
    p.putpalette([int(c[i : i + 2], 16) for c in pal + ([GROUND] if clear else []) for i in (1, 3, 5)])
    p.save(OUT / name, optimize=True, bits=2, **({"transparency": 3} if clear else {}))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tab, mark, big = cells(TAB), cells(MARK), large()
    layers = {c: place(a, 32, 32) for c, a in inks(mark).items()}
    (OUT / "icon.svg").write_text(svg(32, 32, {GROUND: grown(layers[VIOLET]), **layers}))
    (OUT / "mark.svg").write_text(svg(28, 28, {c: place(a, 28, 28) for c, a in inks(mark).items()}))
    png("favicon-16.png", 16, 1, tab, clear=True, edge=True)
    png("favicon-32.png", 32, 1, mark, clear=True, edge=True)
    png("apple-touch-icon.png", 180, 4, big)
    png("icon-192.png", 192, 4, big)
    png("icon-512.png", 512, 11, big)
    png("icon-maskable-512.png", 512, 10, big)
    icon = lambda size, name, use: {"src": name, "sizes": f"{size}x{size}", "type": "image/png", "purpose": use}
    manifest = {
        "name": "Brain Atlas", "short_name": "Brain Atlas", "start_url": ".", "scope": ".",
        "display": "browser",  # there is no offline copy, and people need the address bar to share a map or open a paper
        "background_color": GROUND, "theme_color": GROUND,
        "icons": [icon(192, "icon-192.png", "any"), icon(512, "icon-512.png", "any"), icon(512, "icon-maskable-512.png", "maskable")],
    }
    (OUT / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2) + "\n")
    # Android may cut to the central 80% circle: nothing drawn may reach outside it
    y, x = np.nonzero(np.array(Image.open(OUT / "icon-maskable-512.png")))
    r = np.hypot(np.abs(x - 255.5) + 0.5, np.abs(y - 255.5) + 0.5).max()
    assert r <= 0.4 * 512, r
    for f in ["icon.svg", "mark.svg", "favicon-16.png", "favicon-32.png", "apple-touch-icon.png", *(i["src"] for i in manifest["icons"]), "manifest.webmanifest"]:
        print(f"{(OUT / f).stat().st_size:6d}  {f}")
    print(f"maskable art reaches {r / 256:.0%} of the half-width (limit 80%)")


if __name__ == "__main__":
    main()
