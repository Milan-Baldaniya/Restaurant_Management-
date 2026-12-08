#!/usr/bin/env python
"""Measures food library pictures: how big and how centred the round vessel is, and how flat the background is.

    python scripts/lib/plate_qa.py picture.png [more pictures ...]
    python scripts/lib/plate_qa.py --stdin          (one path per line on standard input, UTF-8)

Prints ONE JSON line per picture and nothing else on standard output (the Node script scripts/library-process.mjs reads them and applies the pass rules, so
all the numbers live in one place there). Needs opencv-python and numpy.

How the vessel is found (docs/12-food-image-library.md):
  1. The background is the flat dark colour of the four corners (the median of the four corner patches). The picture is shrunk to at most 640 px first.
  2. The foreground is everything BRIGHTER than that background by a margin (a signed difference, so the soft shadow under the rim, which is darker than the
     background, is not counted). The margin is 40 percent of Otsu's threshold on that difference, kept between 14 and 32 grey levels, so a dull steel rim
     still counts.
  3. The largest outer contour is the vessel (a small corner watermark is a separate, smaller blob). Its CONVEX HULL is taken (a dark patch on a steel rim
     leaves a notch in the contour, never in a round vessel) and cv2.minEnclosingCircle of the hull gives the vessel's circle: coverage and centre.
  4. Used as the measure: this hull circle. It is exact to about a pixel on a clean disc, and a handle or a katori hanging over the rim inflates it, which is
     what the coverage rule must see. "roundness" (hull area / circle area) tells how round the shape is (1.0 = a disc; a clean vessel measures above 0.97).
     cv2.HoughCircles is the cross-check: a Hough circle within 3 percent of the hull circle (centre and size) confirms it and is reported as
     "houghCoverage"; it is null when Hough finds no such circle. It is not the measure: on a plate with a raised inner lip Hough often locks onto the lip
     instead of the outer rim, so it can confirm a fit but cannot be trusted to replace one.
Each corner patch is 6 percent of the shorter side and is measured with its MEDIAN, so a small watermark (the sparkle some tools stamp in a corner) cannot make a
good picture look uneven.
"""
import json
import math
import sys

import cv2
import numpy as np

PATCH = 0.06  # corner patch side, as a fraction of the picture's shorter side
MAX_SIDE = 640  # the longest side the analysis works at


def load(path):
    # np.fromfile + imdecode also reads paths with non-ASCII letters, which cv2.imread cannot on Windows.
    data = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR) if data.size else None


def corner_patches(arr, size):
    h, w = arr.shape[:2]
    return [arr[:size, :size], arr[:size, w - size:], arr[h - size:, :size], arr[h - size:, w - size:]]


def hough_circles(gray, side):  # every circle of a sensible size that Hough finds, as (x, y, radius) in pixels
    blurred = cv2.GaussianBlur(gray, (9, 9), 2)
    found = cv2.HoughCircles(
        blurred, cv2.HOUGH_GRADIENT, dp=1.2, minDist=side * 0.05, param1=100, param2=40,
        minRadius=int(side * 0.30), maxRadius=int(side * 0.56),
    )
    return [] if found is None else [(float(x), float(y), float(r)) for x, y, r in found[0]]


def measure(path):
    image = load(path)
    if image is None:
        return {"path": path, "error": "unreadable"}
    height, width = image.shape[:2]
    scale = min(1.0, MAX_SIDE / max(width, height))
    small = cv2.resize(image, (max(1, round(width * scale)), max(1, round(height * scale))), interpolation=cv2.INTER_AREA) if scale < 1 else image
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    sh, sw = gray.shape
    side = min(sw, sh)
    patch = max(2, int(round(PATCH * side)))

    corners = [float(np.median(p)) for p in corner_patches(gray, patch)]
    background = float(np.median(corners))
    corner_pixels = np.concatenate([p.reshape(-1, 3) for p in corner_patches(small, patch)])
    bg_rgb = [int(round(float(np.median(corner_pixels[:, c])))) for c in (2, 1, 0)]  # OpenCV order is BGR; the report is RGB

    out = {
        "path": path, "width": int(width), "height": int(height),
        "cornerLuma": [round(c, 2) for c in corners],
        "cornerMean": round(sum(corners) / 4, 2),
        "cornerSpread": round(max(corners) - min(corners), 2),
        "meanLuma": round(float(gray.mean()), 2),
        "background": bg_rgb,
    }

    blurred = cv2.GaussianBlur(gray, (0, 0), max(0.8, sw / 640.0))
    ahead = np.clip(blurred.astype(np.int16) - int(round(background)), 0, 255).astype(np.uint8)
    otsu, _ = cv2.threshold(ahead, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    margin = max(14.0, min(otsu * 0.4, 32.0))
    mask = np.where(ahead > margin, 255, 0).astype(np.uint8)
    k = max(3, int(round(side * 0.01)) | 1)
    # Close small gaps in the rim. The mask is padded with background first: without it, OpenCV's closing leaves a vessel that nearly touches an edge
    # stuck to that edge, which makes the shape (and the circle) too big.
    mask = cv2.copyMakeBorder(mask, k, k, k, k, cv2.BORDER_CONSTANT, value=0)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))[k:-k, k:-k]
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    contour = max(contours, key=cv2.contourArea) if contours else None
    if contour is None or cv2.contourArea(contour) < 0.02 * side * side:
        out.update({"coverage": 0.0, "centerOffset": 1.0, "roundness": 0.0, "houghCoverage": None, "circle": None})
        return out

    hull = cv2.convexHull(contour)
    (cx, cy), radius = cv2.minEnclosingCircle(hull)
    roundness = cv2.contourArea(hull) / (math.pi * radius * radius)
    near = [c for c in hough_circles(gray, side) if math.hypot(c[0] - cx, c[1] - cy) <= 0.03 * side and abs(c[2] - radius) <= 0.03 * side]
    hough = min(near, key=lambda c: abs(c[2] - radius), default=None)
    out.update({
        "coverage": round(2 * radius / side, 4),
        "centerOffset": round(math.hypot(cx - sw / 2.0, cy - sh / 2.0) / side, 4),
        "roundness": round(roundness, 4),
        "houghCoverage": round(2 * hough[2] / side, 4) if hough is not None else None,
        "circle": {"cx": round(cx / sw, 4), "cy": round(cy / sh, 4), "r": round(radius / side, 4)},
    })
    return out


def main(argv):
    paths = argv[1:]
    if paths == ["--stdin"]:
        paths = [line.strip() for line in sys.stdin.buffer.read().decode("utf-8").splitlines() if line.strip()]
    if not paths:
        sys.stderr.write(__doc__)
        return 2
    for path in paths:
        try:
            result = measure(path)
        except Exception as error:  # one bad picture must not stop the others
            result = {"path": path, "error": "%s: %s" % (type(error).__name__, error)}
        sys.stdout.write(json.dumps(result) + "\n")
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
