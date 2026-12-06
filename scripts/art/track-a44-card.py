#!/usr/bin/env python
"""Tracks the tent card's front face in the clip A44 (the owner carries the card to the round table) and writes its four corners for EVERY frame into
scripts/art/video-print-quads.json (key "a44"), which scripts/art/bake-video-prints.mjs reads. Run it only when the clip changes; the JSON is committed, so the
bake itself needs neither Python nor OpenCV.

    python scripts/art/track-a44-card.py [--clip scratch-art/clips-src-original/A44_clip_t2.mp4] [--out scripts/art/video-print-quads.json] [--check]

How (all of it measured on the unprinted clip, 1080 x 1920, 94 frames):
  1. The face is the one large cream area: HSV (OpenCV scale) saturation 60..97, value >= 180, hue 8..24 (the face measures S 75..80, V 214..225 in every frame),
     minus skin: pixels with saturation >= 108 (hue 3..22, value >= 70) grown by 3 px, so the thumb and fingers on the top edge are not taken for card.
  2. Per frame: the connected component nearest to the previous quad's centre, its contour, a minimum-area rectangle, and for each of the four sides a least-squares
     line through the contour points near that side (central 70%), clipped at 2 sigma; the quad is the four intersections (TL, TR, BR, BL).
  3. The 94 quads are smoothed in time with a robust LOESS (window 9, quadratic, 4 bisquare passes): it removes the frames where the fit slipped (a glass next to the
     lip in frames 43-44, a finger highlight) without rounding off the fast part of the move (frames 25-47, up to 22 px per frame).
--check only compares the result with the quads already in the JSON and prints the largest difference.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
W, H = 1080, 1920


def read_frames(clip):
    cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-nostdin', '-i', str(clip), '-map', '0:v:0', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-']
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    size = W * H * 3
    while True:
        buf = proc.stdout.read(size)
        if len(buf) < size:
            break
        yield np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    proc.wait()


def cream(im):
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    face = ((s >= 60) & (s <= 97) & (v >= 180) & (h >= 8) & (h <= 24)).astype(np.uint8)
    skin = ((s >= 108) & (v >= 70) & (h >= 3) & (h <= 22)).astype(np.uint8)
    skin = cv2.dilate(skin, np.ones((7, 7), np.uint8))
    return (face & (1 - skin)).astype(np.uint8)


def order(q):
    q = np.array(q, float)
    idx = np.argsort(q[:, 1])
    top, bot = q[idx[:2]], q[idx[2:]]
    top = top[np.argsort(top[:, 0])]
    bot = bot[np.argsort(bot[:, 0])]
    return np.array([top[0], top[1], bot[1], bot[0]])


def pca_line(pts):
    pts = pts.astype(np.float64)
    for _ in range(4):
        c0 = pts.mean(0)
        _, _, vt = np.linalg.svd(pts - c0, full_matrices=False)
        d = vt[0]
        res = np.abs((pts - c0) @ np.array([-d[1], d[0]]))
        keep = res < max(1.0, 2.0 * res.std())
        if keep.sum() < 8 or keep.all():
            break
        pts = pts[keep]
    return c0, d


def intersect(l1, l2):
    (p1, d1), (p2, d2) = l1, l2
    t = np.linalg.solve(np.array([d1, -d2]).T, p2 - p1)
    return p1 + t[0] * d1


def fit_quad(mask, prev):
    n, lab, stats, cent = cv2.connectedComponentsWithStats(mask)
    cands = [(stats[i, 4], i) for i in range(1, n) if stats[i, 4] > 15000]
    target = prev.mean(0) if prev is not None else np.array([700.0, 1060.0])
    cands.sort(key=lambda a: np.hypot(*(cent[a[1]] - target)))
    comp = (lab == cands[0][1]).astype(np.uint8)
    comp = cv2.morphologyEx(comp, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    cnts, _ = cv2.findContours(comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cnts, key=cv2.contourArea)[:, 0, :].astype(np.float32)
    box = order(cv2.boxPoints(cv2.minAreaRect(c)))
    lines = []
    for k in range(4):
        a, b = box[k], box[(k + 1) % 4]
        dv = b - a
        length = np.linalg.norm(dv)
        u = dv / length
        nr = np.array([-u[1], u[0]])
        t = (c - a) @ u
        dist = (c - a) @ nr
        sel = (t > 0.15 * length) & (t < 0.85 * length) & (np.abs(dist) < 7)
        pts = c[sel]
        if len(pts) < 10:
            lines.append((a, u))
            continue
        c0, d = pca_line(pts)
        if abs(d @ u) < 0.97:
            c0, d = a, u
        lines.append((c0, d))
    return np.array([intersect(lines[3], lines[0]), intersect(lines[0], lines[1]), intersect(lines[1], lines[2]), intersect(lines[2], lines[3])])


def loess(y, half=4, deg=2, iters=4):
    n = len(y)
    x = np.arange(n, dtype=float)
    robust = np.ones(n)
    out = np.zeros(n)
    for _ in range(iters):
        for i in range(n):
            lo, hi = max(0, i - half), min(n, i + half + 1)
            xs, ys = x[lo:hi] - i, y[lo:hi]
            w = (1 - np.abs(xs / (half + 1)) ** 3) ** 3 * robust[lo:hi]
            d = min(deg, len(xs) - 1)
            sw = np.sqrt(w)[:, None]
            coef, *_ = np.linalg.lstsq(np.vander(xs, d + 1, increasing=True) * sw, ys * sw[:, 0], rcond=None)
            out[i] = coef[0]
        r = y - out
        s = np.median(np.abs(r)) * 6 + 1e-6
        robust = (1 - np.clip(np.abs(r) / s, 0, 1) ** 2) ** 2
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--clip', default=str(ROOT / 'scratch-art' / 'clips-src-original' / 'A44_clip_t2.mp4'))
    ap.add_argument('--out', default=str(ROOT / 'scripts' / 'art' / 'video-print-quads.json'))
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()

    raw = []
    prev = None
    for frame in read_frames(args.clip):
        q = fit_quad(cream(frame), prev)
        raw.append(q)
        prev = q
    raw = np.array(raw)  # (frames, 4, 2)
    smooth = np.zeros_like(raw)
    for k in range(4):
        for c in range(2):
            smooth[:, k, c] = loess(raw[:, k, c])
    frames = [[[round(float(x), 1), round(float(y), 1)] for x, y in q] for q in smooth]
    print(f'{len(frames)} frames tracked')

    out = Path(args.out)
    data = json.loads(out.read_text(encoding='utf8'))
    if args.check:
        old = np.array(data['a44']['frames'])
        print('largest difference to the quads in the JSON: %.2f px' % np.abs(old - np.array(frames)).max())
        return
    data['a44'] = {'frames': frames}
    out.write_text(json.dumps(data, separators=(',', ':')), encoding='utf8')
    print(f'written to {out}')


if __name__ == '__main__':
    sys.exit(main())
