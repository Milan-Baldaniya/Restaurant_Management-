// A fixed CPU micro-benchmark, run in the same browser (unthrottled) before every sample. Its job is to tell whether two runs happened on
// comparable machine speed: this laptop's clock changes with temperature, power and what else is running, and a "speed-up" that is
// really a cooler CPU is not a speed-up. compare.mjs refuses to diff results whose benchmark medians differ by more than 15 percent.
// Three short workloads (integer mixing, a numeric sort, a JSON round trip) are timed three times; the fastest of the three is kept.

export async function cpuBench(page) {
  return page.evaluate(() => {
    const once = () => {
      const t0 = performance.now();
      let x = 123456789;
      for (let i = 0; i < 6_000_000; i++) {
        x ^= x << 13;
        x ^= x >>> 17;
        x ^= x << 5;
      }
      const a = new Float64Array(150_000);
      let s = 1;
      for (let i = 0; i < a.length; i++) {
        s = (s * 1664525 + 1013904223) >>> 0;
        a[i] = s;
      }
      a.sort();
      const o = Array.from({ length: 4000 }, (_, i) => ({ id: i, name: `item${i}`, tags: ['a', 'b', 'c'], price: i * 1.5 }));
      let n = 0;
      for (let k = 0; k < 6; k++) n += JSON.parse(JSON.stringify(o)).length;
      return { ms: performance.now() - t0, check: (x | 0) + a[0] + n };
    };
    const runs = [once(), once(), once()].map((r) => r.ms);
    return Math.round(Math.min(...runs) * 10) / 10;
  });
}
