#!/usr/bin/env python3
"""Chroma-key a flat-magenta render to alpha + synthetic soft contact shadow.

The Quarry spot objects whose cream bodies are indistinguishable from the
studio backdrop by matting were re-rendered (same objects) on flat #FF00FF.
Keying: alpha from colour distance to the sampled key colour, edge pixels
unmultiplied against the key colour, then a soft elliptical contact shadow
is painted under the object's base (the magenta renders cast none).
Usage: chromakey.py in.webp out.webp|out.png
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage


def key(path_in, path_out):
    im = Image.open(path_in).convert("RGB")
    I = np.asarray(im).astype(np.float32)
    h, w, _ = I.shape
    # key colour = median of the four corners
    corners = np.concatenate([
        I[:24, :24].reshape(-1, 3), I[:24, -24:].reshape(-1, 3),
        I[-24:, :24].reshape(-1, 3), I[-24:, -24:].reshape(-1, 3)])
    K = np.median(corners, axis=0)
    D = np.abs(I - K).max(axis=2)
    # Two smooth criteria, multiplied:
    #  - RGB distance from the key colour (stable on object pixels), and
    #  - magenta-ness M = min(r,b)-g, which stays high even for SHADOWED
    #    key colour (the pink fringe) but is < 40 for every object colour
    #    (cream, green, ink, tan) including magenta-bounce-lit cream.
    a_rgb = np.clip((D - 30.0) / 110.0, 0.0, 1.0)
    M = np.minimum(I[..., 0], I[..., 2]) - I[..., 1]
    a_mag = np.clip((150.0 - M) / 60.0, 0.0, 1.0)
    alpha = (a_rgb * a_mag).astype(np.float32)
    alpha = ndimage.gaussian_filter(alpha, sigma=0.6)
    alpha = np.clip(alpha, 0, 1)

    a = alpha[..., None]
    out = np.where(a > 0.02, (I - (1.0 - a) * K) / np.maximum(a, 0.02), 0.0)
    out = np.clip(out, 0, 255)

    # Lens repair: a glass lens rendered over magenta keeps a pink cast blob
    # enclosed inside the object. Fill such blobs with a warm glass gradient.
    # Magenta-family cast only: blue channel ABOVE green (warm tan/cream
    # shadows have B << G and must never match).
    cast = (out[..., 2] - out[..., 1] > 8) & (out[..., 0] - out[..., 1] > 25) & (alpha > 0.1)
    lab, n = ndimage.label(cast)
    for i in range(1, n + 1):
        region = lab == i
        if region.sum() < 2000 or region.sum() > 0.3 * alpha.size:
            continue
        if region[0, :].any() or region[-1, :].any() or region[:, 0].any() or region[:, -1].any():
            continue
        ys, xs = np.where(region)
        cy, cx = ys.mean(), xs.mean()
        r = max(xs.max() - xs.min(), ys.max() - ys.min()) / 2.0
        yy, xx = np.mgrid[0:out.shape[0], 0:out.shape[1]]
        t = np.clip(np.hypot(yy - cy, xx - cx) / max(r, 1.0), 0, 1)
        grad_col = (np.array([251, 247, 236]) * (1 - t[..., None])
                    + np.array([233, 226, 205]) * t[..., None])
        fill = region & (np.hypot(yy - cy, xx - cx) < r * 1.02)
        out[fill] = grad_col[fill]
        alpha[fill] = np.maximum(alpha[fill], 0.97)

    # (Interior hole-boost removed: the product alpha is speckle-free, and
    # enclosed weak regions are handled by the lens repair above.)
    rgba = Image.fromarray(
        np.dstack([out, alpha * 255.0]).astype(np.uint8), "RGBA")

    # synthetic soft contact shadow under the object's base
    ys, xs = np.where(alpha > 0.5)
    if len(xs):
        x0, x1, y1 = xs.min(), xs.max(), ys.max()
        cx, cy = (x0 + x1) / 2.0, y1 - (y1 - ys.min()) * 0.02
        ew, eh = (x1 - x0) * 0.42, (y1 - ys.min()) * 0.055 + 8
        shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(shadow)
        d.ellipse([cx - ew, cy - eh, cx + ew, cy + eh], fill=(43, 34, 22, 66))
        shadow = shadow.filter(ImageFilter.GaussianBlur(radius=max(6, ew * 0.10)))
        base = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        base.alpha_composite(shadow)
        base.alpha_composite(rgba)
        rgba = base

    if path_out.endswith(".webp"):
        rgba.save(path_out, "WEBP", quality=92, method=6)
    else:
        rgba.save(path_out)
    print(f"{path_in} -> {path_out}  key={K.astype(int)} coverage {(alpha > 0.5).mean() * 100:.1f}%")


if __name__ == "__main__":
    key(sys.argv[1], sys.argv[2])
