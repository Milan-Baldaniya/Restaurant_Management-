'use client';

import React from 'react';

// Material Symbols Rounded — DESIGN.md §2.3. Fill axis conveys selection; sizes 20/24/40/48.
export const EntIcon = React.forwardRef(function EntIcon({ name, size = 24, fill = 0, weight = 400, grade = 0, color, decorative = true, label, style, className = '', ...rest }, ref) {
  const px = typeof size === 'number' ? size + 'px' : size;
  const opsz = Math.min(48, Math.max(20, parseInt(px, 10) || 24));
  return (
    <span
      ref={ref}
      className={('material-symbols-rounded ' + className).trim()}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      style={{
        fontSize: px, width: px, height: px, color: color || 'inherit', flex: '0 0 auto', overflow: 'hidden',
        fontVariationSettings: "'FILL' " + fill + ", 'wght' " + weight + ", 'GRAD' " + grade + ", 'opsz' " + opsz,
        ...style,
      }}
      {...rest}
    >{name}</span>
  );
});
