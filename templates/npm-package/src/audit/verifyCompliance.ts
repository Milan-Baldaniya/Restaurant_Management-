/**
 * Programmatic M3 compliance audit. Runs against a live DOM subtree and reports what is actually
 * rendered — not what the source intended.
 *
 * The policy encoded here is the one this system settled on, which is NOT "48dp everywhere":
 * buttons (40dp) and chips (32dp) keep M3's own heights, pass WCAG 2.2 AA's 24x24 minimum, and are
 * recorded exceptions. Contrast targets AA (4.5:1 body, 3:1 large/UI), because the M3 baseline
 * palette does not reach AAA's 7:1 and must not be forced to.
 */

export interface Finding {
  rule: string;
  severity: string;
  message: string;
  element: string;
}

export interface ComplianceReport {
  passed: boolean;
  counts: any;
  findings: Finding[];
}

export interface ComplianceOptions {
  /** Skip the contrast pass (it is the slowest). */
  skipContrast?: boolean;
  /** Minimum touch target in px. Defaults to 48. */
  minTarget?: number;
}

// M3 motion tokens, cross-checked against the spec's easing-and-duration table.
const M3_DURATIONS = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 700, 800, 900, 1000];
const M3_EASINGS = [
  'cubic-bezier(0.2, 0, 0, 1)', 'cubic-bezier(0.3, 0, 1, 1)', 'cubic-bezier(0, 0, 0, 1)',
  'cubic-bezier(0.05, 0.7, 0.1, 1)', 'cubic-bezier(0.3, 0, 0.8, 0.15)',
  'cubic-bezier(0, 0, 1, 1)', 'linear', 'ease', 'ease-in-out',
];
// Components M3 sizes below 48dp on purpose. Their own heights ARE the spec.
const TARGET_EXEMPT = ['.MuiButton-root', '.MuiChip-root', '.MuiTab-root', '.MuiBottomNavigationAction-root',
  '.MuiToggleButton-root'];
// Wrappers that ARE the interactive target when the element measured is a bare <input>.
const CONTROL_ROOTS = ['.MuiInputBase-root', '.MuiSlider-root', '.MuiFormControlLabel-root', '.MuiSwitch-root', 'label'];

function describe(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const cls = (el.getAttribute('class') || '').split(' ').filter(function (c) { return c.indexOf('Mui') === 0; })[0];
  const txt = (el.textContent || '').trim().slice(0, 24);
  return tag + (cls ? '.' + cls : '') + (txt ? ' "' + txt + '"' : '');
}

function accessibleName(el: Element): string {
  const aria = el.getAttribute('aria-label');
  if (aria) return aria.trim();
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const ref = el.ownerDocument.getElementById(by);
    if (ref) return (ref.textContent || '').trim();
  }
  const title = el.getAttribute('title');
  if (title) return title.trim();
  // A form control is named by its <label>, either associated by id or wrapping it. Missing this is
  // how an audit tells you a perfectly labelled text field is broken.
  const id = el.getAttribute('id');
  if (id) {
    const forLabel = el.ownerDocument.querySelector('label[for="' + id + '"]');
    if (forLabel) return (forLabel.textContent || '').trim();
  }
  const wrapping = el.closest('label');
  if (wrapping) return (wrapping.textContent || '').trim();
  return (el.textContent || '').trim();
}

/** True when the node holds real prose of its own — not an icon-font glyph or an empty wrapper. */
function hasOwnText(el: Element): boolean {
  if (el.classList.contains('material-symbols-rounded')) return false;
  if (el.classList.contains('material-icons')) return false;
  return Array.prototype.slice.call(el.childNodes).some(function (n: any) {
    return n.nodeType === 3 && n.textContent.trim().length > 1;
  });
}

function luminance(rgb: number[]): number {
  const a = rgb.map(function (v) {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function parseRgb(s: string): number[] {
  const m = /rgba?\(([^)]+)\)/.exec(s || '');
  if (!m) return [];
  const parts = m[1].split(',').map(function (x) { return parseFloat(x); });
  if (parts.length >= 4 && parts[3] === 0) return [];
  return [parts[0], parts[1], parts[2]];
}

function effectiveBackground(el: Element): number[] {
  let node: any = el;
  while (node && node.nodeType === 1) {
    const bg = parseRgb(getComputedStyle(node).backgroundColor);
    if (bg.length) return bg;
    node = node.parentElement;
  }
  return [255, 255, 255];
}

function contrast(a: number[], b: number[]): number {
  const l1 = luminance(a), l2 = luminance(b);
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function verifyCompliance(root: any, options: ComplianceOptions = {}): ComplianceReport {
  const scope = root || document.body;
  const minTarget = options.minTarget == null ? 48 : options.minTarget;
  const findings: Finding[] = [];
  const add = function (rule: string, severity: string, message: string, el: Element) {
    findings.push({ rule: rule, severity: severity, message: message, element: describe(el) });
  };

  const interactive = Array.prototype.slice.call(
    scope.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=checkbox], [role=switch], [role=tab], [role=menuitem]')
  );

  interactive.forEach(function (el: Element) {
    // --- touch targets ---
    const exempt = TARGET_EXEMPT.some(function (sel) { return el.matches(sel) || !!el.closest(sel); });
    if (!exempt) {
      const r = (el as HTMLElement).getBoundingClientRect();
      let w = r.width, h = r.height;
      const after = getComputedStyle(el, '::after');
      if (after && after.content && after.content !== 'none') {
        w = Math.max(w, parseFloat(after.width) || 0);
        h = Math.max(h, parseFloat(after.height) || 0);
      }
      // A form control's real target is the labelled control it belongs to — a text field's 56dp
      // container, a slider's track — not the bare <input>, which is often visually hidden and a few
      // pixels tall. Measuring the input alone fails components that are perfectly compliant, and an
      // audit that cries wolf gets ignored.
      if (el.tagName === 'INPUT') {
        CONTROL_ROOTS.forEach(function (sel) {
          const host = el.closest(sel);
          if (host) {
            const hr = host.getBoundingClientRect();
            w = Math.max(w, hr.width); h = Math.max(h, hr.height);
          }
        });
      }
      if (r.width > 0 && (w < minTarget - 0.5 || h < minTarget - 0.5)) {
        add('a11y/touch-target', 'error',
          'Target is ' + Math.round(w) + 'x' + Math.round(h) + ', below ' + minTarget + 'dp.', el);
      }
    }
    // --- accessible name ---
    if (!accessibleName(el)) {
      add('a11y/name', 'error', 'Interactive element has no accessible name.', el);
    }
    // --- focus visibility ---
    const cs = getComputedStyle(el);
    if (cs.outlineStyle === 'none' && cs.outlineWidth === '0px' && !cs.boxShadow.length) {
      add('a11y/focus', 'warn', 'No outline and no box-shadow — check the focus ring is not suppressed.', el);
    }
  });

  // --- navigation semantics ---
  Array.prototype.slice.call(scope.querySelectorAll('[aria-selected="true"]')).forEach(function (el: Element) {
    if (el.closest('nav')) {
      add('a11y/nav-current', 'error', 'Navigation destinations use aria-current="page", not aria-selected.', el);
    }
  });

  // --- text safety ---
  Array.prototype.slice.call(scope.querySelectorAll('*')).forEach(function (el: Element) {
    if (!hasOwnText(el)) return;
    const cs = getComputedStyle(el);
    if (cs.whiteSpace === 'nowrap' && cs.overflow === 'hidden' && cs.textOverflow !== 'ellipsis') {
      add('text/truncation', 'warn', 'Clipped without an ellipsis — text will be cut mid-word.', el);
    }
  });

  // --- motion ---
  Array.prototype.slice.call(scope.querySelectorAll('*')).forEach(function (el: Element) {
    const cs = getComputedStyle(el);
    const durs = (cs.transitionDuration || '').split(',').map(function (d) { return d.trim(); });
    const eases = (cs.transitionTimingFunction || '').split(/,(?![^(]*\))/).map(function (e) { return e.trim(); });
    durs.forEach(function (d) {
      if (!d || d === '0s') return;
      const ms = d.indexOf('ms') > -1 ? parseFloat(d) : parseFloat(d) * 1000;
      if (M3_DURATIONS.indexOf(Math.round(ms)) === -1) {
        add('motion/duration', 'warn', d + ' is not an M3 duration token.', el);
      }
    });
    eases.forEach(function (e) {
      if (!e) return;
      if (M3_EASINGS.indexOf(e) === -1) {
        add('motion/easing', 'warn', e + ' is not an M3 easing token.', el);
      }
    });
  });

  // --- contrast (WCAG 2.2 AA) ---
  if (!options.skipContrast) {
    Array.prototype.slice.call(scope.querySelectorAll('*')).forEach(function (el: Element) {
      if (!hasOwnText(el)) return;
      const cs = getComputedStyle(el);
      const fg = parseRgb(cs.color);
      if (!fg.length) return;
      const bg = effectiveBackground(el);
      const size = parseFloat(cs.fontSize);
      const bold = parseInt(cs.fontWeight, 10) >= 700;
      const large = size >= 24 || (size >= 18.66 && bold);
      const need = large ? 3 : 4.5;
      const ratio = contrast(fg, bg);
      if (ratio < need) {
        add('color/contrast', 'error',
          ratio.toFixed(2) + ':1 against ' + need + ':1 required (' + Math.round(size) + 'px' + (bold ? ' bold' : '') + ').', el);
      }
    });
  }

  const counts: any = {};
  findings.forEach(function (f) { counts[f.rule] = (counts[f.rule] || 0) + 1; });
  return {
    passed: findings.filter(function (f) { return f.severity === 'error'; }).length === 0,
    counts: counts,
    findings: findings,
  };
}
