// Small statistics helpers for the speed harness: median, p75, min, max, MAD, and the "is this really a gain" rule.

const finite = (xs) => xs.filter((x) => typeof x === 'number' && Number.isFinite(x));

export function median(xs) {
  const v = finite(xs).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** Linear-interpolated percentile (0..100), the same definition numpy uses by default. */
export function percentile(xs, p) {
  const v = finite(xs).sort((a, b) => a - b);
  if (!v.length) return null;
  const pos = ((v.length - 1) * p) / 100;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return v[lo] + (v[hi] - v[lo]) * (pos - lo);
}

/** Median absolute deviation (unscaled): the median of |x - median|. Robust to one bad sample, unlike the standard deviation. */
export function mad(xs) {
  const m = median(xs);
  if (m === null) return null;
  return median(finite(xs).map((x) => Math.abs(x - m)));
}

export function summarize(xs) {
  const v = finite(xs);
  if (!v.length) return null;
  return { n: v.length, median: median(v), p75: percentile(v, 75), min: Math.min(...v), max: Math.max(...v), mad: mad(v) };
}

/** (max - min) / median: how wide the samples scatter relative to their centre. Above 0.25 the harness takes more samples. */
export function spread(xs) {
  const s = summarize(xs);
  if (!s || !s.median) return null;
  return (s.max - s.min) / s.median;
}

/**
 * The program's rule. `before` and `after` are summarize() results of a "lower is better" metric.
 *   gain        the new median is OUTSIDE the old min..max range and below it
 *   regression  the new median is more than 10 percent worse AND more than 2 MAD worse than the old median
 *   same        anything else ("no measurable gain")
 */
export function judge(before, after) {
  if (!before || !after) return 'n/a';
  if (after.median < before.min) return 'gain';
  const worseBy = after.median - before.median;
  const noise = 2 * Math.max(before.mad ?? 0, after.mad ?? 0);
  if (worseBy > 0.1 * before.median && worseBy > noise) return 'REGRESSION';
  if (after.median > before.max) return 'worse (outside range, under the regression bar)';
  return 'same';
}
