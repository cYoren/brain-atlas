"""Make data/brain-lite.json, the small brain that turns while Brain Atlas loads.

fsaverage5 is an icosphere, so its first 2,562 vertices per hemisphere are fsaverage4. This keeps those
vertices, takes their normals from the full surface so the folds still read, and rebuilds the coarser faces.
Run from the repository root: python3 scripts/make-dither-brain.py
"""
import base64, json
import numpy as np

KEEP = 2562
v = json.load(open("data/viewer.json"))
raw, layout, nleft = base64.b64decode(v["surf"]), v["surface"]["layout"], v["surface"]["nleft"]


def part(name):
    p = layout[name]
    return np.frombuffer(raw, p["dtype"], int(np.prod(p["shape"])), p["offset"]).reshape(p["shape"])


pial = part("pial") / 100.0  # stored in hundredths of a millimetre
infl, faces, sulc = part("infl") / 100.0, part("faces").astype(int), part("sulc") / 127.0

normal = np.zeros_like(pial)
a, b, c = (pial[faces[:, i]] for i in range(3))
for i in range(3):
    np.add.at(normal, faces[:, i], np.cross(b - a, c - a))
normal /= np.linalg.norm(normal, axis=1, keepdims=True) + 1e-9


def coarse(f):
    """fsaverage4 faces from one hemisphere of fsaverage5: every all-midpoint face sits inside one of them."""
    ends = {}
    for tri in f:
        old = [i for i in tri if i < KEEP]
        for m in tri:
            if m >= KEEP:
                ends.setdefault(m, set()).update(old)
    out = []
    for tri in f:
        if min(tri) >= KEEP:
            # corner between two neighbouring midpoints is the end they share; keeps the winding
            m0, m1, m2 = tri
            out.append([(ends[m2] & ends[m0]).pop(), (ends[m0] & ends[m1]).pop(), (ends[m1] & ends[m2]).pop()])
    return np.array(out)


split = v["surface"]["nfaces_left"]
left, right = coarse(faces[:split]), coarse(faces[split:] - nleft)
idx = np.r_[np.arange(KEEP), nleft + np.arange(KEEP)]
assert len(left) == 5120 and all(len(set(t)) == 3 for t in left.tolist())
assert np.array_equal(left, right)  # both hemispheres share one mesh, so it is stored once
# each face from its lowest corner and in order, so the differences between them stay small
left = np.array([np.roll(t, -np.argmin(t)) for t in left])
left = left[np.lexsort((left[:, 2], left[:, 1], left[:, 0]))]

# the same centre and camera distance as the atlas's own 3D view
lo, hi = pial.min(0), pial.max(0)
ihalf = (infl.max(0) - infl.min(0)) / 2
centre = (lo + hi) / 2
R = 0.8 * max(np.maximum((hi - lo) / 2, ihalf)) / np.tan(np.radians(13))
scale = np.abs(pial - centre).max() / 127
verts = np.c_[np.round((pial[idx] - centre) / scale), np.round(normal[idx] * 127), np.round(sulc[idx] * 127)].astype(np.int8)

# column by column, faces as differences: both pack much smaller
delta = np.diff(left, axis=0, prepend=0)
b64 = lambda x: base64.b64encode(x.tobytes()).decode()
json.dump(
    {"n": len(idx), "f": len(left), "scale": round(float(scale), 5), "R": round(float(R), 3),
     "verts": b64(verts.T.copy()), "faces": b64(delta.T.astype("<i2").copy())},
    open("data/brain-lite.json", "w"), separators=(",", ":"))
