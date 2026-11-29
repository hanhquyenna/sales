#!/usr/bin/env python3
"""Background-remove the Quarry 3D spot renders to alpha.

Method (same discipline as the cards wave, numpy/scipy only):
 1. Estimate the smooth studio-backdrop field B by diffusion from the border.
 2. Candidate background = pixels close to B; keep only the component connected
    to the border (enclosed cream object parts survive).
 3. Soft contact shadow: backdrop-connected pixels that are darker than B keep
    partial alpha (only near the object).
 4. Feather the matte and unmultiply the backdrop colour from edge pixels.
Usage: matte.py in.png out.webp [thresh]
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage


def estimate_backdrop(img, iters=300, sigma=3.0):
    # The backdrop is a smooth gradient: diffuse at low res, then upsample.
    h, w, _ = img.shape
    scale = 128.0 / max(h, w)
    sh, sw = max(8, int(h * scale)), max(8, int(w * scale))
    small = np.asarray(
        Image.fromarray(img.astype(np.uint8)).resize((sw, sh), Image.BICUBIC)
    ).astype(np.float32)
    B = small.copy()
    known = np.zeros((sh, sw), bool)
    known[:2, :] = known[-2:, :] = True
    known[:, :2] = known[:, -2:] = True
    border_vals = B[known].copy()
    for _ in range(iters):
        B = ndimage.gaussian_filter(B, sigma=(sigma, sigma, 0))
        B[known] = border_vals
    up = Image.fromarray(np.clip(B, 0, 255).astype(np.uint8)).resize(
        (w, h), Image.BICUBIC)
    return np.asarray(up).astype(np.float32)


def grow_bg(cand, grad, grad_max, max_iters=600):
    """Grow the background from the border through candidate pixels, never
    crossing a strong local gradient (object edges, even soft shadow rims,
    are gradient ridges; the studio backdrop is smooth)."""
    h, w = cand.shape
    bg = np.zeros((h, w), bool)
    bg[0, :] = bg[-1, :] = True
    bg[:, 0] = bg[:, -1] = True
    bg &= cand
    passable = cand & (grad < grad_max)
    struct = np.ones((3, 3), bool)
    for _ in range(max_iters):
        grown = ndimage.binary_dilation(bg, structure=struct) & passable
        grown |= bg
        if (grown == bg).all():
            break
        bg = grown
    return bg


def matte(path_in, path_out, thresh=22.0, grad_max=14.0):
    im = Image.open(path_in).convert("RGB")
    I = np.asarray(im).astype(np.float32)
    B = estimate_backdrop(I)
    D = np.abs(I - B).max(axis=2)

    lum = I.mean(axis=2)
    gx = ndimage.sobel(lum, axis=1)
    gy = ndimage.sobel(lum, axis=0)
    grad = np.hypot(gx, gy) / 8.0

    cand = D < thresh
    bg = grow_bg(cand, grad, grad_max)

    # Fill enclosed holes: transparent regions unreachable from the border
    # inside the object mask are interior (cream object bodies) — restore.
    obj = ~bg
    lab, _ = ndimage.label(~obj)
    border_labels = set(np.unique(np.concatenate([
        lab[0, :], lab[-1, :], lab[:, 0], lab[:, -1]]))) - {0}
    holes = bg & ~np.isin(lab, list(border_labels))
    bg = bg & ~holes

    alpha = np.where(bg, 0.0, 1.0).astype(np.float32)

    # soft shadow: bg pixels darker than the backdrop field, near the object
    lum_I = I.mean(axis=2)
    lum_B = B.mean(axis=2)
    dark_ratio = 1.0 - lum_I / np.maximum(lum_B, 1.0)
    near = ndimage.binary_dilation(alpha > 0.5, iterations=30)
    shadow = bg & near & (dark_ratio > 0.045) & (D < 60)
    alpha[shadow] = np.clip(dark_ratio[shadow] * 3.0, 0.0, 0.38)

    alpha = ndimage.gaussian_filter(alpha, sigma=1.1)
    alpha = np.clip(alpha, 0.0, 1.0)

    a = alpha[..., None]
    out = np.where(a > 0.02, (I - (1.0 - a) * B) / np.maximum(a, 0.02), 0.0)
    out = np.clip(out, 0, 255)
    rgba = np.dstack([out, alpha * 255.0]).astype(np.uint8)
    res = Image.fromarray(rgba, "RGBA")
    if path_out.endswith(".webp"):
        res.save(path_out, "WEBP", quality=92, method=6)
    else:
        res.save(path_out)
    cov = (alpha > 0.5).mean() * 100
    print(f"{path_in} -> {path_out}  object coverage {cov:.1f}%")


if __name__ == "__main__":
    t = float(sys.argv[3]) if len(sys.argv) > 3 else 30.0
    matte(sys.argv[1], sys.argv[2], t)
