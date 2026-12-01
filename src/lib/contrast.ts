/**
 * WCAG 2.1 / 2.2 Relative Luminance and Contrast Ratio calculations
 */

export function hexToRgb(hex: string): [number, number, number] {
  const sanitized = hex.replace('#', '').trim();
  if (sanitized.length === 3) {
    return [
      parseInt(sanitized[0] + sanitized[0], 16),
      parseInt(sanitized[1] + sanitized[1], 16),
      parseInt(sanitized[2] + sanitized[2], 16),
    ];
  }
  return [
    parseInt(sanitized.substring(0, 2), 16),
    parseInt(sanitized.substring(2, 4), 16),
    parseInt(sanitized.substring(4, 6), 16),
  ];
}

export function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((val) => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function contrastRatio(color1: string, color2: string): number {
  const [r1, g1, b1] = hexToRgb(color1);
  const [r2, g2, b2] = hexToRgb(color2);
  const l1 = relativeLuminance(r1, g1, b1);
  const l2 = relativeLuminance(r2, g2, b2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
