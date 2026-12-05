// A QR-LOOKING pattern for the Features scenes: three finder squares, the timing lines and a fixed pseudo-random fill on a 21 x 21 grid (a version-1 code).
// It is a picture of a QR code and NOT one: there are no format bits and no real data, it will not scan, and it is `aria-hidden`. The real, scannable QR of the
// site (the tent card's) is a different thing (graphic-language-2026-12.md section 3). Server component, no hooks, drawn as ONE path of unit squares
// (rows of neighbouring modules are merged), in `currentColor`, with `crispEdges` so the modules stay square at any size.

const SIZE = 21;

/** mulberry32: a tiny seeded generator, so a pattern is the same on the server and in the browser. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map<number, string>();

function pathFor(seed: number): string {
  const cached = cache.get(seed);
  if (cached) return cached;
  const next = random(seed);
  const on: boolean[][] = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => false));
  const fixed: boolean[][] = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => false));

  // The three finder squares with their one-module separator: a 7 x 7 ring around a 3 x 3 block.
  const finder = (left: number, top: number) => {
    for (let y = -1; y <= 7; y += 1) {
      for (let x = -1; x <= 7; x += 1) {
        const px = left + x;
        const py = top + y;
        if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) continue;
        fixed[py][px] = true;
        const inside = x >= 0 && x <= 6 && y >= 0 && y <= 6;
        const ring = x === 0 || x === 6 || y === 0 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        on[py][px] = inside && (ring || core);
      }
    }
  };
  finder(0, 0);
  finder(SIZE - 7, 0);
  finder(0, SIZE - 7);

  // The timing lines between the finders.
  for (let i = 8; i < SIZE - 8; i += 1) {
    fixed[6][i] = true;
    on[6][i] = i % 2 === 0;
    fixed[i][6] = true;
    on[i][6] = i % 2 === 0;
  }

  // Everything else is a fixed fill, a little denser than half so it reads as a code.
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (!fixed[y][x]) on[y][x] = next() < 0.52;
    }
  }

  let d = '';
  for (let y = 0; y < SIZE; y += 1) {
    let x = 0;
    while (x < SIZE) {
      if (!on[y][x]) {
        x += 1;
        continue;
      }
      let run = 1;
      while (x + run < SIZE && on[y][x + run]) run += 1;
      d += `M${x} ${y}h${run}v1h-${run}z`;
      x += run;
    }
  }
  cache.set(seed, d);
  return d;
}

export interface QrPatternProps {
  /** Picks one of many fixed fills. */
  seed?: number;
  className?: string;
}

export function QrPattern({ seed = 1, className }: QrPatternProps) {
  return (
    <svg className={className} viewBox={`0 0 ${SIZE} ${SIZE}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <path d={pathFor(seed)} fill="currentColor" />
    </svg>
  );
}
