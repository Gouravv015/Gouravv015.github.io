"""Shrink a heavy AI-generated head .glb into a web-friendly low-poly one for the preloader.

  python tools/optimize_glb.py <input.glb> assets/head.glb [grid] [texture px]

- Mesh: vertex clustering on a 3D grid (`grid` cells across the model's height, default 150).
  Vertices in the same cell share one position (no cracks); texture seams are kept apart so the
  colour doesn't smear. Gives the hard, faceted low-poly look; normals come from flat shading.
- Texture: base colour only, resized (default 2048px) JPEG. Normal/roughness maps are dropped.
The ASCII hero only needs ~100x90 samples, so it uses grid 60 / 512px (well under 1 MB).
Needs only numpy + Pillow.
"""
import io
import json
import struct
import sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
GRID = int(sys.argv[3]) if len(sys.argv) > 3 else 150
TEX = int(sys.argv[4]) if len(sys.argv) > 4 else 2048

with open(src, "rb") as f:
    data = f.read()
magic, _, _ = struct.unpack_from("<4sII", data, 0)
assert magic == b"glTF", "not a binary glTF"
jlen, _ = struct.unpack_from("<II", data, 12)
gl = json.loads(data[20:20 + jlen])
blen, _ = struct.unpack_from("<II", data, 20 + jlen)
bin_ = data[28 + jlen:28 + jlen + blen]

DT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def accessor(i):
    a = gl["accessors"][i]
    bv = gl["bufferViews"][a["bufferView"]]
    dt, n = np.dtype(DT[a["componentType"]]), NC[a["type"]]
    start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride", dt.itemsize * n)
    raw = np.frombuffer(bin_, np.uint8, count=stride * (a["count"] - 1) + dt.itemsize * n, offset=start)
    rows = np.lib.stride_tricks.as_strided(raw, (a["count"], dt.itemsize * n), (stride, 1))
    return rows.copy().view(dt).reshape(a["count"], n)


prim = gl["meshes"][0]["primitives"][0]
P = accessor(prim["attributes"]["POSITION"]).astype(np.float64)
UV = accessor(prim["attributes"]["TEXCOORD_0"]).astype(np.float64)
I = accessor(prim["indices"]).reshape(-1, 3).astype(np.int64)

# 1) cluster positions on a grid
lo, hi = P.min(0), P.max(0)
cell = (hi[1] - lo[1]) / GRID
c = np.floor((P - lo) / cell).astype(np.int64)
_, pid = np.unique(c, axis=0, return_inverse=True)
pid = pid.ravel()
npos = pid.max() + 1
pos = np.zeros((npos, 3))
np.add.at(pos, pid, P)
pos /= np.bincount(pid, minlength=npos)[:, None]

# 2) split clusters across texture seams: same position, separate UV per seam side
uvbin = np.floor(UV * 48).astype(np.int64)
_, vid = np.unique(np.c_[pid, uvbin], axis=0, return_inverse=True)
vid = vid.ravel()
nv = vid.max() + 1
vpos = np.zeros((nv, 3))
vpos[vid] = pos[pid]
vuv = np.zeros((nv, 2))
np.add.at(vuv, vid, UV)
vuv /= np.bincount(vid, minlength=nv)[:, None]

# 3) remap triangles, drop collapsed ones (two corners in the same position cell) and duplicates
T = vid[I]
TP = pid[I]
keep = (TP[:, 0] != TP[:, 1]) & (TP[:, 1] != TP[:, 2]) & (TP[:, 0] != TP[:, 2])
T = T[keep]
T = T[np.unique(np.sort(TP[keep], 1), axis=0, return_index=True)[1]]
used, T = np.unique(T, return_inverse=True)
T = T.reshape(-1, 3).astype(np.uint32)
vpos, vuv = vpos[used].astype(np.float32), vuv[used].astype(np.float32)

# 4) base colour texture -> 2048px JPEG
mat = gl["materials"][prim.get("material", 0)]
img_i = gl["textures"][mat["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]
im = gl["images"][img_i]
bv = gl["bufferViews"][im["bufferView"]]
img = Image.open(io.BytesIO(bin_[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv["byteLength"]])).convert("RGB")
if max(img.size) > TEX:
    img.thumbnail((TEX, TEX), Image.LANCZOS)
jb = io.BytesIO()
img.save(jb, "JPEG", quality=86, optimize=True)
jpg = jb.getvalue()

# 5) write a minimal GLB
chunks, views = [], []
def add(b, target=None):
    off = sum(len(x) for x in chunks)
    chunks.append(b + b"\0" * (-len(b) % 4))
    v = {"buffer": 0, "byteOffset": off, "byteLength": len(b)}
    if target:
        v["target"] = target
    views.append(v)
    return len(views) - 1

vp, vu, vi, vimg = add(vpos.tobytes(), 34962), add(vuv.tobytes(), 34962), add(T.tobytes(), 34963), add(jpg)
out = {
    "asset": {"version": "2.0", "generator": "tools/optimize_glb.py"},
    "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
    "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "TEXCOORD_0": 1}, "indices": 2, "material": 0}]}],
    "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0.0, "roughnessFactor": 0.85}}],
    "textures": [{"source": 0, "sampler": 0}],
    "samplers": [{"magFilter": 9729, "minFilter": 9987}],
    "images": [{"bufferView": vimg, "mimeType": "image/jpeg"}],
    "accessors": [
        {"bufferView": vp, "componentType": 5126, "count": len(vpos), "type": "VEC3",
         "min": vpos.min(0).tolist(), "max": vpos.max(0).tolist()},
        {"bufferView": vu, "componentType": 5126, "count": len(vuv), "type": "VEC2"},
        {"bufferView": vi, "componentType": 5125, "count": T.size, "type": "SCALAR"},
    ],
    "bufferViews": views,
}
body = b"".join(chunks)
out["buffers"] = [{"byteLength": len(body)}]
js = json.dumps(out, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
glb = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(body))
glb += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(body), 0x004E4942) + body
open(dst, "wb").write(glb)
print(f"{len(P):,} -> {len(vpos):,} vertices, {len(I):,} -> {len(T):,} triangles, "
      f"texture {img.size[0]}px, file {len(data) / 1e6:.1f} MB -> {len(glb) / 1e6:.2f} MB")
