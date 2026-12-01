// Shared by scripts/gen-ds-nav.mjs (static guideline cards) and scripts/gen-ds-library-cards.mjs (library cards).
//
// Scopes a source card's <style> under the .ds-card wrapper the viewer renders in place of the page <body>:
//   body / html selectors  ->  .ds-card
//   every other selector   ->  ".ds-card " + selector
// The card styles are flat rule lists; an at-rule would need real parsing, so it is rejected loudly.
export function scopeCss(css) {
  const out = [];
  for (const rule of css.split('}')) {
    const i = rule.indexOf('{');
    if (i < 0) continue;
    const sels = rule.slice(0, i).trim();
    const body = rule.slice(i + 1).trim();
    if (!sels || sels.startsWith('@')) throw new Error('unsupported at-rule in static card css: ' + sels);
    const scoped = sels.split(',').map((s) => {
      s = s.trim();
      return s === 'body' || s === 'html' ? '.ds-card' : '.ds-card ' + s;
    }).join(',');
    out.push(`${scoped}{${body}}`);
  }
  return out.join('\n');
}
