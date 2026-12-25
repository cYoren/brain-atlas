#!/usr/bin/env python3
"""
Brain Atlas NeuroVault importer.

Copyright Brain Atlas contributors.
Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).

Downloads published brain maps from the public NeuroVault API, resamples each
NIfTI-1 volume onto the atlas MNI152 2 mm grid and fsaverage5 pial surface,
extracts peaks with Harvard-Oxford region labels, and updates every static
data file deterministically without duplicating existing maps.

Usage:
    # Verify round-trip accuracy against an existing shipped map:
    python3 scripts/import_neurovault.py --verify 787859

    # Import a curated JSON batch:
    python3 scripts/import_neurovault.py --spec scripts/curated_neurovault_batch.json

    # Import a single NeuroVault image id with overrides:
    python3 scripts/import_neurovault.py --id 45463 --behavior Fear --category Meta-analyses
"""

from __future__ import annotations

import argparse
import base64
import datetime as dt
import gzip
import json
import math
import os
import re
import struct
import sys
from pathlib import Path
from typing import Any

import numpy as np
import requests

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "data"
NV_API = "https://neurovault.org/api"
HEADERS = {"User-Agent": "BrainAtlas/1.0 (https://github.com/cYoren/brain-atlas)"}

# Standard FSL Harvard-Oxford cortical (1..48) and subcortical (1..21) atlas labels
HO_CORTICAL_LABELS = {
    1: "Frontal Pole",
    2: "Insular Cortex",
    3: "Superior Frontal Gyrus",
    4: "Middle Frontal Gyrus",
    5: "Inferior Frontal Gyrus, pars triangularis",
    6: "Inferior Frontal Gyrus, pars opercularis",
    7: "Precentral Gyrus",
    8: "Temporal Pole",
    9: "Superior Temporal Gyrus, anterior division",
    10: "Superior Temporal Gyrus, posterior division",
    11: "Middle Temporal Gyrus, anterior division",
    12: "Middle Temporal Gyrus, posterior division",
    13: "Middle Temporal Gyrus, temporooccipital part",
    14: "Inferior Temporal Gyrus, anterior division",
    15: "Inferior Temporal Gyrus, posterior division",
    16: "Inferior Temporal Gyrus, temporooccipital part",
    17: "Postcentral Gyrus",
    18: "Superior Parietal Lobule",
    19: "Supramarginal Gyrus, anterior division",
    20: "Supramarginal Gyrus, posterior division",
    21: "Angular Gyrus",
    22: "Lateral Occipital Cortex, superior division",
    23: "Lateral Occipital Cortex, inferior division",
    24: "Intracalcarine Cortex",
    25: "Frontal Medial Cortex",
    26: "Juxtapositional Lobule Cortex",
    27: "Subcallosal Cortex",
    28: "Paracingulate Gyrus",
    29: "Cingulate Gyrus, anterior division",
    30: "Cingulate Gyrus, posterior division",
    31: "Precuneous Cortex",
    32: "Cuneal Cortex",
    33: "Frontal Orbital Cortex",
    34: "Parahippocampal Gyrus, anterior division",
    35: "Parahippocampal Gyrus, posterior division",
    36: "Lingual Gyrus",
    37: "Temporal Fusiform Cortex, anterior division",
    38: "Temporal Fusiform Cortex, posterior division",
    39: "Temporal Occipital Fusiform Cortex",
    40: "Occipital Fusiform Gyrus",
    41: "Frontal Operculum Cortex",
    42: "Central Opercular Cortex",
    43: "Parietal Operculum Cortex",
    44: "Planum Polare",
    45: "Heschl's Gyrus",
    46: "Planum Temporale",
    47: "Supracalcarine Cortex",
    48: "Occipital Pole",
}

HO_SUBCORTICAL_LABELS = {
    4: "L Thalamus",
    5: "L Caudate",
    6: "L Putamen",
    7: "L Pallidum",
    8: "Brain-Stem",
    9: "L Hippocampus",
    10: "L Amygdala",
    11: "L Accumbens",
    15: "R Thalamus",
    16: "R Caudate",
    17: "R Putamen",
    18: "R Pallidum",
    19: "R Hippocampus",
    20: "R Amygdala",
    21: "R Accumbens",
}

# NeuroVault image IDs for FSL Harvard-Oxford maxprob thr25 2 mm atlases (collection 262)
HO_CORT_NV_ID = 1699
HO_SUB_NV_ID = 1707


def to_https(url: str) -> str:
    if not url:
        return ""
    return re.sub(r"^http://", "https://", url, flags=re.IGNORECASE)


def fetch_json(url: str, cache_path: Path | None = None, timeout: int = 30) -> Any:
    if cache_path and cache_path.exists():
        return json.loads(cache_path.read_text(encoding="utf-8"))
    resp = requests.get(url, headers=HEADERS, timeout=timeout)
    resp.raise_for_status()
    data = resp.json()
    if cache_path:
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        cache_path.write_text(json.dumps(data), encoding="utf-8")
    return data


def fetch_bytes(url: str, cache_path: Path, timeout: int = 90) -> bytes:
    if cache_path.exists():
        return cache_path.read_bytes()
    resp = requests.get(to_https(url), headers=HEADERS, timeout=timeout)
    resp.raise_for_status()
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_bytes(resp.content)
    return resp.content


def qform_to_affine(raw: bytes, endian: str, pixdim: tuple[float, ...]) -> np.ndarray:
    qb, qc, qd, qx, qy, qz = struct.unpack(endian + "6f", raw[256:280])
    qa = math.sqrt(max(0.0, 1.0 - (qb * qb + qc * qc + qd * qd)))
    qfac = -1.0 if pixdim[0] < 0 else 1.0
    dx = pixdim[1] or 1.0
    dy = pixdim[2] or 1.0
    dz = (pixdim[3] or 1.0) * qfac
    r00 = qa * qa + qb * qb - qc * qc - qd * qd
    r01 = 2.0 * (qb * qc - qa * qd)
    r02 = 2.0 * (qb * qd + qa * qc)
    r10 = 2.0 * (qb * qc + qa * qd)
    r11 = qa * qa + qc * qc - qb * qb - qd * qd
    r12 = 2.0 * (qc * qd - qa * qb)
    r20 = 2.0 * (qb * qd - qa * qc)
    r21 = 2.0 * (qc * qd + qa * qb)
    r22 = qa * qa + qd * qd - qb * qb - qc * qc
    return np.array(
        [
            [r00 * dx, r01 * dy, r02 * dz, qx],
            [r10 * dx, r11 * dy, r12 * dz, qy],
            [r20 * dx, r21 * dy, r22 * dz, qz],
            [0.0, 0.0, 0.0, 1.0],
        ],
        dtype=np.float64,
    )


def parse_nifti(raw_bytes: bytes) -> tuple[np.ndarray, np.ndarray]:
    """Parse a NIfTI-1 (.nii or .nii.gz) buffer into (float32 3D array, 4x4 affine)."""
    raw = gzip.decompress(raw_bytes) if raw_bytes[:2] == b"\x1f\x8b" else raw_bytes
    if len(raw) < 348:
        raise ValueError("File is too small to be a NIfTI-1 volume")
    hdr_le = struct.unpack("<i", raw[:4])[0]
    hdr_be = struct.unpack(">i", raw[:4])[0]
    if hdr_le == 348:
        endian = "<"
    elif hdr_be == 348:
        endian = ">"
    else:
        raise ValueError("Not a valid NIfTI-1 header")

    dims = struct.unpack(endian + "8h", raw[40:56])
    ndim, nx, ny, nz = dims[0], dims[1], dims[2], dims[3]
    if ndim < 3 or nx <= 0 or ny <= 0 or nz <= 0:
        raise ValueError(f"Unsupported NIfTI dimensions: {dims}")

    datatype = struct.unpack(endian + "h", raw[70:72])[0]
    pixdim = struct.unpack(endian + "8f", raw[76:108])
    vox_offset_f = struct.unpack(endian + "f", raw[108:112])[0]
    vox_offset = int(vox_offset_f) if math.isfinite(vox_offset_f) and vox_offset_f >= 348 else 352
    slope, inter = struct.unpack(endian + "2f", raw[112:120])
    if not math.isfinite(slope) or slope == 0.0:
        slope, inter = 1.0, 0.0
    if not math.isfinite(inter):
        inter = 0.0

    qform_code, sform_code = struct.unpack(endian + "2h", raw[252:256])
    if sform_code > 0:
        srow = struct.unpack(endian + "12f", raw[280:328])
        affine = np.array([srow[0:4], srow[4:8], srow[8:12], [0.0, 0.0, 0.0, 1.0]], dtype=np.float64)
    elif qform_code > 0:
        affine = qform_to_affine(raw, endian, pixdim)
    else:
        dx, dy, dz = pixdim[1] or 1.0, pixdim[2] or 1.0, pixdim[3] or 1.0
        affine = np.array(
            [
                [dx, 0.0, 0.0, -0.5 * nx * dx],
                [0.0, dy, 0.0, -0.5 * ny * dy],
                [0.0, 0.0, dz, -0.5 * nz * dz],
                [0.0, 0.0, 0.0, 1.0],
            ],
            dtype=np.float64,
        )

    dt_map = {2: "u1", 4: "i2", 8: "i4", 16: "f4", 64: "f8", 256: "i1", 512: "u2", 768: "u4"}
    if datatype not in dt_map:
        raise ValueError(f"Unsupported NIfTI datatype code: {datatype}")
    dt_np = np.dtype(endian + dt_map[datatype])
    nvox = nx * ny * nz
    arr = np.frombuffer(raw, dtype=dt_np, count=nvox, offset=vox_offset).astype(np.float32)
    if slope != 1.0 or inter != 0.0:
        arr = arr * float(slope) + float(inter)
    arr = np.where(np.isfinite(arr), arr, 0.0)
    return arr.reshape((nx, ny, nz), order="F"), affine


def trilinear_sample(vol: np.ndarray, affine: np.ndarray, xyz: np.ndarray) -> np.ndarray:
    """Vectorized trilinear sampling of a 3D volume at N x 3 MNI coordinates."""
    inv_a = np.linalg.inv(affine)
    ijk = xyz @ inv_a[:3, :3].T + inv_a[:3, 3]
    i0 = np.floor(ijk[:, 0]).astype(np.int32)
    j0 = np.floor(ijk[:, 1]).astype(np.int32)
    k0 = np.floor(ijk[:, 2]).astype(np.int32)
    tx = (ijk[:, 0] - i0).astype(np.float32)
    ty = (ijk[:, 1] - j0).astype(np.float32)
    tz = (ijk[:, 2] - k0).astype(np.float32)
    nx, ny, nz = vol.shape

    def g(i: np.ndarray, j: np.ndarray, k: np.ndarray) -> np.ndarray:
        m = (i >= 0) & (i < nx) & (j >= 0) & (j < ny) & (k >= 0) & (k < nz)
        out = np.zeros(len(i), dtype=np.float32)
        out[m] = vol[i[m], j[m], k[m]]
        return out

    c00 = g(i0, j0, k0) * (1.0 - tx) + g(i0 + 1, j0, k0) * tx
    c10 = g(i0, j0 + 1, k0) * (1.0 - tx) + g(i0 + 1, j0 + 1, k0) * tx
    c01 = g(i0, j0, k0 + 1) * (1.0 - tx) + g(i0 + 1, j0, k0 + 1) * tx
    c11 = g(i0, j0 + 1, k0 + 1) * (1.0 - tx) + g(i0 + 1, j0 + 1, k0 + 1) * tx
    return (c00 * (1.0 - ty) + c10 * ty) * (1.0 - tz) + (c01 * (1.0 - ty) + c11 * ty) * tz


def nearest_sample(vol: np.ndarray, affine: np.ndarray, xyz: np.ndarray) -> np.ndarray:
    """Nearest-neighbor lookup for integer atlas volumes."""
    inv_a = np.linalg.inv(affine)
    ijk = np.rint(xyz @ inv_a[:3, :3].T + inv_a[:3, 3]).astype(np.int32)
    nx, ny, nz = vol.shape
    m = (
        (ijk[:, 0] >= 0) & (ijk[:, 0] < nx)
        & (ijk[:, 1] >= 0) & (ijk[:, 1] < ny)
        & (ijk[:, 2] >= 0) & (ijk[:, 2] < nz)
    )
    out = np.zeros(len(ijk), dtype=np.int32)
    out[m] = np.rint(vol[ijk[m, 0], ijk[m, 1], ijk[m, 2]]).astype(np.int32)
    return out


class HarvardOxfordLabeler:
    """Loads FSL Harvard-Oxford cortical + subcortical 2 mm atlases from NeuroVault."""

    def __init__(self, cache_dir: Path):
        self.cort: tuple[np.ndarray, np.ndarray] | None = None
        self.sub: tuple[np.ndarray, np.ndarray] | None = None
        try:
            for attr, nv_id in [("cort", HO_CORT_NV_ID), ("sub", HO_SUB_NV_ID)]:
                meta = fetch_json(f"{NV_API}/images/{nv_id}/", cache_dir / f"nv_img_{nv_id}.json")
                raw = fetch_bytes(meta["file"], cache_dir / f"nv_img_{nv_id}.nii.gz")
                setattr(self, attr, parse_nifti(raw))
        except Exception as exc:
            print(f"[warn] Could not load Harvard-Oxford atlases ({exc}); peak labels will be null.", file=sys.stderr)

    def label(self, xyz: list[float]) -> str | None:
        pt = np.array([xyz], dtype=np.float64)
        if self.cort is not None:
            idx = int(nearest_sample(self.cort[0], self.cort[1], pt)[0])
            if idx in HO_CORTICAL_LABELS:
                hemi = "L" if xyz[0] < 0 else "R"
                return f"{hemi} {HO_CORTICAL_LABELS[idx]}"
        if self.sub is not None:
            idx = int(nearest_sample(self.sub[0], self.sub[1], pt)[0])
            if idx in HO_SUBCORTICAL_LABELS:
                return HO_SUBCORTICAL_LABELS[idx]
        return None


def load_viewer_geometry() -> tuple[np.ndarray, list[int], np.ndarray, np.ndarray]:
    """Return (pial_xyz [20484,3], grid_shape [3], grid_affine [4,4], grid_xyz [N,3])."""
    viewer = json.loads((DATA_DIR / "viewer.json").read_text(encoding="utf-8"))
    surf_raw = base64.b64decode(viewer["surf"])
    lo = viewer["surface"]["layout"]["pial"]
    pial = (
        np.frombuffer(surf_raw, dtype=np.int16, count=lo["bytes"] // 2, offset=lo["offset"])
        .reshape((viewer["surface"]["nverts"], 3))
        .astype(np.float64)
        / 100.0
    )
    gshape = viewer["grid"]["shape"]
    gaff = np.array(viewer["grid"]["affine"], dtype=np.float64)
    gi, gj, gk = np.meshgrid(np.arange(gshape[0]), np.arange(gshape[1]), np.arange(gshape[2]), indexing="ij")
    gxyz = np.stack(
        [
            gi * gaff[0, 0] + gaff[0, 3],
            gj * gaff[1, 1] + gaff[1, 3],
            gk * gaff[2, 2] + gaff[2, 3],
        ],
        axis=-1,
    ).reshape(-1, 3)
    return pial, gshape, gaff, gxyz


def load_voxels_store() -> tuple[dict[str, Any], np.ndarray, np.ndarray]:
    """Load data/voxels.json + data/voxels.bin -> (meta, mask_u8, M_int8 [n_maps, n_cols])."""
    vj = json.loads((DATA_DIR / "voxels.json").read_text(encoding="utf-8"))
    vb = gzip.decompress((DATA_DIR / "voxels.bin").read_bytes())
    shape = vj["shape"]
    nv = shape[0] * shape[1] * shape[2]
    mask = np.frombuffer(vb, dtype=np.uint8, count=nv).copy()
    M = np.frombuffer(vb, dtype=np.int8, offset=nv).reshape((len(vj["ids"]), vj["n_cols"])).copy()
    return vj, mask, M


def extract_peaks(
    g_vals: np.ndarray,
    gaff: np.ndarray,
    labeler: HarvardOxfordLabeler | None,
    n_peaks: int = 3,
    min_dist_mm: float = 16.0,
) -> dict[str, list[dict[str, Any]]]:
    """Extract top positive and negative peaks separated by at least min_dist_mm."""
    peaks: dict[str, list[dict[str, Any]]] = {"pos": [], "neg": []}
    for sign, key in [(1, "pos"), (-1, "neg")]:
        arr = g_vals if sign > 0 else -g_vals
        if float(arr.max()) <= 0.0:
            continue
        # Pre-filter to top 5000 candidate voxels for speed
        flat = arr.ravel(order="C")
        k = min(5000, int(np.count_nonzero(flat > 0)))
        if k == 0:
            continue
        top_idx = np.argpartition(flat, -k)[-k:]
        top_idx = top_idx[np.argsort(flat[top_idx])[::-1]]
        chosen_xyz: list[np.ndarray] = []
        for idx in top_idx:
            val = float(flat[idx])
            if val <= 0.0:
                break
            i, j, kk = np.unravel_index(int(idx), g_vals.shape, order="C")
            xyz = np.array(
                [
                    int(round(i * gaff[0, 0] + gaff[0, 3])),
                    int(round(j * gaff[1, 1] + gaff[1, 3])),
                    int(round(kk * gaff[2, 2] + gaff[2, 3])),
                ],
                dtype=np.float64,
            )
            if any(float(np.linalg.norm(xyz - prev)) < min_dist_mm for prev in chosen_xyz):
                continue
            chosen_xyz.append(xyz)
            xyz_list = [int(xyz[0]), int(xyz[1]), int(xyz[2])]
            peaks[key].append(
                {
                    "ijk": [int(i), int(j), int(kk)],
                    "xyz": xyz_list,
                    "v": float(g_vals[i, j, kk]),
                    "label": labeler.label(xyz_list) if labeler else None,
                }
            )
            if len(peaks[key]) >= n_peaks:
                break
    return peaks


def fetch_crossref_paper(doi: str, cache_dir: Path) -> dict[str, Any]:
    """Best-effort CrossRef lookup for paper title, year, journal, authors, abstract."""
    if not doi:
        return {}
    safe = re.sub(r"[^A-Za-z0-9._-]+", "_", doi)
    cpath = cache_dir / f"crossref_{safe}.json"
    try:
        data = fetch_json(f"https://api.crossref.org/works/{doi}", cpath, timeout=20)
        msg = data.get("message", {})
        title_list = msg.get("title") or []
        title = title_list[0].strip() if title_list else ""
        if title and not title.endswith("."):
            title += "."
        journal_list = msg.get("container-title") or []
        journal = journal_list[0].strip() if journal_list else ""
        year = None
        for key in ("published-print", "published-online", "issued", "created"):
            parts = (msg.get(key) or {}).get("date-parts")
            if parts and parts[0] and parts[0][0]:
                year = int(parts[0][0])
                break
        authors = []
        for a in msg.get("author") or []:
            fam = (a.get("family") or "").strip()
            giv = (a.get("given") or "").strip()
            initials = "".join(p[0] for p in re.split(r"[\s-]+", giv) if p)
            if fam:
                authors.append(f"{fam} {initials}".strip())
        abstract = (msg.get("abstract") or "").strip()
        if abstract:
            abstract = re.sub(r"</?jats:[^>]+>", "", abstract).strip()
        return {
            "title": title,
            "journal": journal,
            "year": year,
            "authors": ", ".join(authors) + ("." if authors else ""),
            "abstract": abstract,
        }
    except Exception:
        return {}


def verify_roundtrip(nv_id: int, cache_dir: Path) -> None:
    """Recompute an existing map from NeuroVault and report agreement against shipped files."""
    pial, gshape, gaff, gxyz = load_viewer_geometry()
    vj, mask, M = load_voxels_store()

    nv_img = fetch_json(f"{NV_API}/images/{nv_id}/", cache_dir / f"nv_img_{nv_id}.json")
    raw_bytes = fetch_bytes(nv_img["file"], cache_dir / f"nv_img_{nv_id}.nii.gz")
    vol, aff = parse_nifti(raw_bytes)

    s_vals = trilinear_sample(vol, aff, pial)
    g_vals = trilinear_sample(vol, aff, gxyz).reshape(gshape)
    g_masked = g_vals.ravel(order="C")[mask != 0]

    card = json.loads((DATA_DIR / "card" / f"{nv_id}.json").read_text(encoding="utf-8"))
    ship_surf = np.frombuffer(base64.b64decode(card["surf"]), dtype=np.int8).astype(np.float64) / 127.0 * card["qscale"]
    ship_vol = (
        np.frombuffer(gzip.decompress((DATA_DIR / "card" / f"{nv_id}.vol.bin").read_bytes()), dtype=np.int8)
        .reshape(gshape, order="F")
        .astype(np.float64)
        / 127.0
        * card["qscale"]
    )
    row_idx = vj["ids"].index(nv_id)
    ship_vox = M[row_idx].astype(np.float64) / 127.0 * vj["clip"] * card["map"]["scale"]

    r_surf = float(np.corrcoef(s_vals, ship_surf)[0, 1])
    r_vol = float(np.corrcoef(g_vals.ravel(), ship_vol.ravel())[0, 1])
    r_vox = float(np.corrcoef(g_masked, ship_vox)[0, 1])
    rec_card_scale = float(np.percentile(np.abs(g_vals[g_vals != 0]), 99.5))
    rec_map_scale = float(np.percentile(np.abs(g_masked[g_masked != 0]), 99.5))
    rec_qscale = float(np.max(np.abs(g_vals)))

    print(f"Round-trip verification for NeuroVault image {nv_id}:")
    print(f"  Surface Pearson r : {r_surf:.6f} (MAE {np.mean(np.abs(s_vals - ship_surf)):.5f})")
    print(f"  Volume  Pearson r : {r_vol:.6f} (MAE {np.mean(np.abs(g_vals - ship_vol)):.5f})")
    print(f"  Voxels  Pearson r : {r_vox:.6f} (MAE {np.mean(np.abs(g_masked - ship_vox)):.5f})")
    print(f"  card.scale        : recomputed={rec_card_scale:.6f} vs shipped={card['scale']:.6f}")
    print(f"  map.scale         : recomputed={rec_map_scale:.6f} vs shipped={card['map']['scale']:.6f}")
    print(f"  card.qscale       : recomputed={rec_qscale:.6f} vs shipped={card['qscale']:.6f}")
    print(f"  range             : recomputed=[{g_vals.min():.6f}, {g_vals.max():.6f}] vs shipped={card['range']}")


def build_order_vector(
    spec: dict[str, Any],
    order_data: dict[str, Any],
    existing_vecs: np.ndarray,
    wvecs: np.ndarray,
    maps_by_id: dict[int, dict[str, Any]],
) -> np.ndarray:
    """Construct a principled unit-normalized 384-d semantic vector from order.json's own space."""
    dim = int(order_data["dim"])
    words = order_data["words"]
    word_to_idx = {w.lower(): i for i, w in enumerate(words)}

    parts: list[np.ndarray] = []

    # 1. Include existing map vectors sharing the same disorder or behavior label
    target_dis = spec.get("disorder")
    target_beh = spec.get("behavior")
    for idx, mid in enumerate(order_data["ids"]):
        if mid == spec["id"]:
            continue
        m = maps_by_id.get(mid)
        if not m:
            continue
        if target_dis and target_dis in (m.get("disorders") or {}):
            parts.append(existing_vecs[idx])
        elif target_beh and target_beh in (m.get("behaviors") or {}):
            parts.append(existing_vecs[idx])

    # 2. Include matched axis word vectors from spec['axis_words']
    for w in spec.get("axis_words") or []:
        wi = word_to_idx.get(w.strip().lower())
        if wi is not None:
            parts.append(wvecs[wi])

    if not parts:
        # Fallback: cortex + cognition
        for w in ("cortex", "cognition"):
            wi = word_to_idx.get(w)
            if wi is not None:
                parts.append(wvecs[wi])

    vec = np.mean(np.stack(parts, axis=0), axis=0).astype(np.float32)
    norm = float(np.linalg.norm(vec))
    if norm > 0:
        vec /= norm
    return vec


def safe_pearson(a: np.ndarray, b: np.ndarray) -> float | None:
    sa = float(np.std(a))
    sb = float(np.std(b))
    if sa < 1e-12 or sb < 1e-12:
        return None
    r = float(np.corrcoef(a, b)[0, 1])
    if not math.isfinite(r):
        return None
    return round(r, 3)


def recompute_counts(maps_list: list[dict[str, Any]], field: str) -> list[dict[str, Any]]:
    counts: dict[str, dict[str, Any]] = {}
    for m in maps_list:
        study_key = str(m.get("doi") or m.get("collection_id")).lower()
        for label in (m.get(field) or {}).keys():
            entry = counts.setdefault(label, {"label": label, "maps": 0, "studies_set": set()})
            entry["maps"] += 1
            entry["studies_set"].add(study_key)
    out = [
        {"label": e["label"], "maps": e["maps"], "studies": len(e["studies_set"])}
        for e in counts.values()
    ]
    out.sort(key=lambda x: (-x["studies"], -x["maps"], x["label"]))
    return out


def import_batch(specs: list[dict[str, Any]], cache_dir: Path) -> None:
    pial, gshape, gaff, gxyz = load_viewer_geometry()
    labeler = HarvardOxfordLabeler(cache_dir)

    # Load all shared atlas JSON/binary files
    maps_doc = json.loads((DATA_DIR / "maps.json").read_text(encoding="utf-8"))
    plain_doc = json.loads((DATA_DIR / "plain.json").read_text(encoding="utf-8"))
    stats_doc = json.loads((DATA_DIR / "stats.json").read_text(encoding="utf-8"))
    order_doc = json.loads((DATA_DIR / "order.json").read_text(encoding="utf-8"))
    corr_doc = json.loads((DATA_DIR / "correlation.json").read_text(encoding="utf-8"))
    vj, mask, M = load_voxels_store()

    maps_by_id: dict[int, dict[str, Any]] = {m["id"]: m for m in maps_doc["maps"]}
    order_vecs = np.frombuffer(base64.b64decode(order_doc["vectors"]), dtype=np.float32).reshape(
        (len(order_doc["ids"]), order_doc["dim"])
    ).copy()
    wvecs = np.frombuffer(base64.b64decode(order_doc["word_vectors"]), dtype=np.float32).reshape(
        (len(order_doc["words"]), order_doc["dim"])
    )

    # Keep float32 masked vectors for newly imported maps so new-new correlations are exact
    new_masked_f32: dict[int, np.ndarray] = {}

    for spec in specs:
        nv_id = int(spec["id"])
        print(f"Importing NeuroVault image {nv_id} ({spec.get('title', '')})...")
        nv_img = fetch_json(f"{NV_API}/images/{nv_id}/", cache_dir / f"nv_img_{nv_id}.json")
        cid = int(nv_img["collection_id"])
        nv_col = fetch_json(f"{NV_API}/collections/{cid}/", cache_dir / f"nv_col_{cid}.json")
        raw_bytes = fetch_bytes(nv_img["file"], cache_dir / f"nv_img_{nv_id}.nii.gz")
        vol, aff = parse_nifti(raw_bytes)

        s_vals = trilinear_sample(vol, aff, pial)
        g_vals = trilinear_sample(vol, aff, gxyz).reshape(gshape)
        g_masked = g_vals.ravel(order="C")[mask != 0]

        nz_vol = g_vals[g_vals != 0]
        nz_masked = g_masked[g_masked != 0]
        if len(nz_vol) == 0 or len(nz_masked) == 0:
            raise ValueError(f"NeuroVault image {nv_id} has no nonzero voxels inside the atlas grid")

        card_scale = float(np.percentile(np.abs(nz_vol), 99.5))
        map_scale = float(np.percentile(np.abs(nz_masked), 99.5))
        qscale = float(np.max(np.abs(g_vals)))
        vmin = float(g_vals.min())
        vmax = float(g_vals.max())
        nvox = int(np.count_nonzero(g_vals))
        n_voxels = int(np.count_nonzero(g_masked))
        uniq_nz = np.unique(np.round(nz_vol, 4))
        is_binary = 1 if len(uniq_nz) <= 2 else 0

        # Quantize surface and volume
        surf_i8 = np.clip(np.rint(s_vals / qscale * 127.0), -127, 127).astype(np.int8)
        vol_i8 = np.clip(np.rint(g_vals / qscale * 127.0), -127, 127).astype(np.int8)

        # Build points cloud (top up to 14000 voxels by |vol_i8|)
        abs_vol = np.abs(vol_i8)
        nz_coords = np.argwhere(abs_vol > 0)
        nz_abs = abs_vol[nz_coords[:, 0], nz_coords[:, 1], nz_coords[:, 2]]
        npts = min(14000, len(nz_coords))
        if len(nz_coords) > npts:
            sel = np.argpartition(nz_abs, -npts)[-npts:]
            sel = sel[np.argsort(nz_abs[sel])[::-1]]
            pts_coords = nz_coords[sel]
        else:
            pts_coords = nz_coords
        pts_vals = vol_i8[pts_coords[:, 0], pts_coords[:, 1], pts_coords[:, 2]].view(np.uint8)
        pts_arr = np.empty((len(pts_coords), 4), dtype=np.uint8)
        pts_arr[:, :3] = pts_coords.astype(np.uint8)
        pts_arr[:, 3] = pts_vals

        peaks = extract_peaks(g_vals, gaff, labeler)

        # Paper metadata: prefer CrossRef + explicit spec + NeuroVault collection
        doi = (spec.get("doi") or nv_col.get("DOI") or "").strip()
        xref = fetch_crossref_paper(doi, cache_dir)
        paper_title = spec.get("paper_title") or xref.get("title") or nv_col.get("name") or ""
        journal = spec.get("journal") or xref.get("journal") or nv_col.get("journal_name") or ""
        year = spec.get("year") or xref.get("year")
        if year is None and nv_col.get("add_date"):
            year = int(str(nv_col["add_date"])[:4])
        authors = spec.get("authors") or xref.get("authors") or nv_col.get("authors") or ""
        abstract = spec.get("abstract") or xref.get("abstract") or nv_col.get("description") or ""
        licence = spec.get("licence") or "CC0 1.0 (NeuroVault)"

        leader = spec["leader"]
        approach = spec["approach"]
        category = spec["category"]
        disorder = spec.get("disorder")
        behavior = spec.get("behavior")
        short = spec.get("short") or disorder or behavior or spec["title"]
        title = spec["title"]
        sign_note = spec["sign"]
        map_type = spec.get("map_type") or nv_img.get("map_type") or "Z map"

        manifest: dict[str, Any] = {
            "leader": leader,
            "category": category,
            "short": short,
            "title": title,
            "doi": doi,
            "sources": [f"neurovault:{nv_id}"],
            "sign": sign_note,
        }
        if disorder:
            manifest["disorder"] = disorder
        if behavior:
            manifest["dimension"] = behavior

        disorders_obj = {disorder: "manifest"} if disorder else {}
        behaviors_obj = {behavior: "manifest"} if behavior else {}

        # Row index in maps.json / voxels.bin
        if nv_id in vj["ids"]:
            row_idx = vj["ids"].index(nv_id)
        else:
            row_idx = len(vj["ids"])

        map_summary: dict[str, Any] = {
            "id": nv_id,
            "row": row_idx,
            "name": title,
            "map_type": map_type,
            "method": approach,
            "modality": spec.get("modality") or nv_img.get("modality") or "fMRI-BOLD",
            "analysis_level": nv_img.get("analysis_level") or "group",
            "is_binary": is_binary,
            "scale": map_scale,
            "vmin": vmin,
            "vmax": vmax,
            "n_voxels": n_voxels,
            "url": f"https://neurovault.org/images/{nv_id}/",
            "collection_id": cid,
            "collection": nv_col.get("name") or paper_title,
            "doi": doi,
            "year": year,
            "journal": journal,
            "authors": authors,
            "paper_title": paper_title,
            "disorders": disorders_obj,
            "behaviors": behaviors_obj,
            "metadata": {"manifest": manifest},
        }

        map_detail: dict[str, Any] = {
            **map_summary,
            "metadata": {
                "image": {
                    "manifest": manifest,
                    "leader": leader,
                    "approach": approach,
                    "provenance": [{"source": f"neurovault:{nv_id}", "url": f"https://neurovault.org/images/{nv_id}/"}],
                    "data_sources": [
                        {
                            "label": f"NeuroVault image {nv_id}",
                            "url": f"https://neurovault.org/images/{nv_id}/",
                            "detail": f"collection {cid}",
                            "licence": licence,
                            "collection_url": f"https://neurovault.org/collections/{cid}/",
                            "role": "map",
                        }
                    ],
                    "description": nv_img.get("description") or spec.get("description") or title,
                    "name": title,
                },
                "collection": {
                    "leader": leader,
                    "approach": approach,
                    "neurovault": nv_col,
                },
                "paper": {
                    "title": paper_title,
                    "abstract": abstract,
                    "year": str(year) if year else "",
                    "authors": authors,
                    "mesh": [],
                    "journal": journal,
                },
            },
        }

        # Write data/maps/<id>.json
        (DATA_DIR / "maps" / f"{nv_id}.json").write_text(
            json.dumps(map_detail, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

        # Write data/card/<id>.vol.bin and data/card/<id>.json
        vol_bin_rel = f"card/{nv_id}.vol.bin"
        (DATA_DIR / vol_bin_rel).write_bytes(gzip.compress(vol_i8.tobytes(order="F"), compresslevel=6))

        card_obj = {
            "scale": card_scale,
            "qscale": qscale,
            "range": [vmin, vmax],
            "nvox": nvox,
            "peaks": peaks,
            "npts": len(pts_coords),
            "surf": base64.b64encode(surf_i8.tobytes()).decode("ascii"),
            "points": base64.b64encode(pts_arr.tobytes()).decode("ascii"),
            "binary": bool(is_binary),
            "map": map_detail,
            "vol_file": vol_bin_rel,
        }
        (DATA_DIR / "card" / f"{nv_id}.json").write_text(
            json.dumps(card_obj, ensure_ascii=False),
            encoding="utf-8",
        )

        # Update maps.json in place or append
        if nv_id in maps_by_id:
            for i, m in enumerate(maps_doc["maps"]):
                if m["id"] == nv_id:
                    maps_doc["maps"][i] = map_summary
                    break
        else:
            maps_doc["maps"].append(map_summary)
        maps_by_id[nv_id] = map_summary

        # Update plain.json
        plain_entry: dict[str, Any] = {
            "says": spec["plain_says"],
            "warm": spec["plain_warm"],
            "terms": spec.get("plain_terms") or ["meta", "z"],
        }
        if spec.get("plain_cool"):
            plain_entry["cool"] = spec["plain_cool"]
        plain_doc["maps"][str(nv_id)] = plain_entry

        # Update voxels.bin / voxels.json
        vox_row = np.clip(np.rint(g_masked / map_scale / vj["clip"] * 127.0), -127, 127).astype(np.int8)
        new_masked_f32[nv_id] = g_masked.astype(np.float32)
        if nv_id in vj["ids"]:
            idx = vj["ids"].index(nv_id)
            M[idx] = vox_row
        else:
            vj["ids"].append(nv_id)
            M = np.vstack([M, vox_row[None, :]])

        # Update stats.json: map_order and leaders
        if nv_id not in stats_doc["map_order"]:
            stats_doc["map_order"].append(nv_id)
        leader_entry = next((l for l in stats_doc["leaders"] if l["name"] == leader), None)
        if leader_entry is None:
            leader_entry = {"name": leader, "approach": approach, "maps": [nv_id]}
            stats_doc["leaders"].append(leader_entry)
        elif nv_id not in leader_entry["maps"]:
            leader_entry["maps"].append(nv_id)

        # Update order.json vector
        vec = build_order_vector(spec, order_doc, order_vecs, wvecs, maps_by_id)
        if nv_id in order_doc["ids"]:
            oidx = order_doc["ids"].index(nv_id)
            order_vecs[oidx] = vec
        else:
            order_doc["ids"].append(nv_id)
            order_vecs = np.vstack([order_vecs, vec[None, :]])

        # Update correlation.json
        if nv_id not in corr_doc["ids"]:
            corr_doc["ids"].append(nv_id)
            for row in corr_doc["corr"]:
                row.append(None)
            corr_doc["corr"].append([None] * len(corr_doc["ids"]))

    # Recompute correlation rows/cols for all imported maps
    vj_idx_by_id = {mid: i for i, mid in enumerate(vj["ids"])}
    corr_idx_by_id = {mid: i for i, mid in enumerate(corr_doc["ids"])}
    for mid, vec_a in new_masked_f32.items():
        ia = corr_idx_by_id[mid]
        a64 = vec_a.astype(np.float64)
        for other_id, ib in corr_idx_by_id.items():
            if ia == ib:
                corr_doc["corr"][ia][ib] = 1.0
                continue
            if other_id in new_masked_f32:
                b64 = new_masked_f32[other_id].astype(np.float64)
            else:
                vidx = vj_idx_by_id.get(other_id)
                b64 = M[vidx].astype(np.float64) if vidx is not None else np.zeros_like(a64)
            r = safe_pearson(a64, b64)
            corr_doc["corr"][ia][ib] = r
            corr_doc["corr"][ib][ia] = r

    # Recompute meaning_rank for any new maps by inserting next to nearest cosine neighbor
    existing_ranked = sorted(
        [(int(k), int(v)) for k, v in order_doc["meaning_rank"].items() if int(k) in order_doc["ids"]],
        key=lambda x: x[1],
    )
    ranked_ids = [mid for mid, _ in existing_ranked]
    order_idx_by_id = {mid: i for i, mid in enumerate(order_doc["ids"])}
    for mid in order_doc["ids"]:
        if mid in ranked_ids:
            continue
        v = order_vecs[order_idx_by_id[mid]]
        best_pos = len(ranked_ids)
        best_sim = -2.0
        for pos, other in enumerate(ranked_ids):
            sim = float(np.dot(v, order_vecs[order_idx_by_id[other]]))
            if sim > best_sim:
                best_sim = sim
                best_pos = pos + 1
        ranked_ids.insert(best_pos, mid)
    order_doc["meaning_rank"] = {str(mid): idx for idx, mid in enumerate(ranked_ids)}
    order_doc["vectors"] = base64.b64encode(order_vecs.astype(np.float32).tobytes()).decode("ascii")

    # Update maps.json total & stats.json counts
    maps_doc["total"] = len(maps_doc["maps"])
    stats_doc["maps_indexed"] = len(maps_doc["maps"])
    stats_doc["collections_indexed"] = len(
        {str(m.get("doi") or m.get("collection_id")).lower() for m in maps_doc["maps"]}
    )
    stats_doc["built"] = dt.date.today().isoformat()

    # Recompute disorders.json and behaviors.json
    disorders_list = recompute_counts(maps_doc["maps"], "disorders")
    behaviors_list = recompute_counts(maps_doc["maps"], "behaviors")

    # Save all updated files
    (DATA_DIR / "maps.json").write_text(
        json.dumps(maps_doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    (DATA_DIR / "plain.json").write_text(
        json.dumps(plain_doc, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    (DATA_DIR / "stats.json").write_text(
        json.dumps(stats_doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    (DATA_DIR / "order.json").write_text(
        json.dumps(order_doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    (DATA_DIR / "correlation.json").write_text(
        json.dumps(corr_doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    (DATA_DIR / "disorders.json").write_text(
        json.dumps(disorders_list, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    (DATA_DIR / "behaviors.json").write_text(
        json.dumps(behaviors_list, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    (DATA_DIR / "voxels.json").write_text(json.dumps(vj), encoding="utf-8")
    (DATA_DIR / "voxels.bin").write_bytes(gzip.compress(mask.tobytes() + M.tobytes(), compresslevel=6))

    print(
        f"Done! Atlas now has {stats_doc['maps_indexed']} maps across "
        f"{stats_doc['collections_indexed']} studies "
        f"({len(disorders_list)} disorders, {len(behaviors_list)} behaviors)."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Import NeuroVault maps into Brain Atlas static data.")
    parser.add_argument("--verify", type=int, help="Run round-trip check against an existing NeuroVault map id.")
    parser.add_argument("--spec", type=Path, help="Path to JSON file listing maps to import.")
    parser.add_argument("--id", type=int, help="Single NeuroVault image id to import.")
    parser.add_argument("--title", type=str, help="Map display title (for --id mode).")
    parser.add_argument("--disorder", type=str, help="Disorder label (for --id mode).")
    parser.add_argument("--behavior", type=str, help="Behavior label (for --id mode).")
    parser.add_argument("--category", type=str, default="Meta-analyses", help="Atlas category (for --id mode).")
    parser.add_argument("--leader", type=str, default="NeuroVault open studies", help="Leader group name.")
    parser.add_argument("--approach", type=str, default="Published whole-brain statistical map", help="Approach label.")
    parser.add_argument("--cache-dir", type=Path, default=Path("/tmp/brain-atlas-nv-cache"), help="Download cache dir.")
    args = parser.parse_args()

    if args.verify is not None:
        verify_roundtrip(args.verify, args.cache_dir)
        return

    if args.spec:
        specs = json.loads(args.spec.read_text(encoding="utf-8"))
        import_batch(specs, args.cache_dir)
        return

    if args.id is not None:
        spec = {
            "id": args.id,
            "title": args.title or f"NeuroVault map {args.id}",
            "disorder": args.disorder,
            "behavior": args.behavior,
            "category": args.category,
            "leader": args.leader,
            "approach": args.approach,
            "sign": "Follows the contrast reported in the source publication.",
            "plain_says": f"Published whole-brain map imported from NeuroVault image {args.id}.",
            "plain_warm": "Higher positive statistic",
            "plain_cool": "Lower negative statistic",
            "plain_terms": ["meta", "z"],
        }
        import_batch([spec], args.cache_dir)
        return

    parser.print_help()


if __name__ == "__main__":
    main()
