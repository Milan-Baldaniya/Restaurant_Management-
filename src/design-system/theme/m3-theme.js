/* library/theme/m3-theme.js — the MUI theme bridge for the component build.
   Layer boundary: this file maps GENERATED token maps onto MUI's theme shape. It contains no colour,
   size, radius, duration or type literal of its own — every value comes from window.M3Schemes
   (library/theme/m3-scheme-tokens.js) or window.M3Sys (library/theme/m3-sys-tokens.js), both generated
   from design-system/tokens/. Components must read theme.vars.* / theme.palette.* and never a literal.

   Load order: React → @mui/material UMD → m3-scheme-tokens.js → m3-sys-tokens.js → this file.
   Exposes window.M3Theme = { standard, highContrast, get(mode), modes }.

   Four schemes ship as TWO CssVars theme objects because MUI v5's extendTheme accepts only the
   `light` and `dark` scheme keys. get(mode) returns the pair a provider needs. */
(function () {
  var MUI = window.MaterialUI, S = window.M3Schemes, SYS = window.M3Sys;
  if (!MUI) { console.error('m3-theme.js: load @mui/material UMD first.'); return; }
  if (!S || !SYS) { console.error('m3-theme.js: load m3-scheme-tokens.js and m3-sys-tokens.js first.'); return; }

  var shape = SYS.shape, st = SYS.state, ts = SYS.typescale;

  function palette(m, mode) {
    var p = {
      mode: mode,
      primary:   { main: m.primary,   contrastText: m.onPrimary,   container: m.primaryContainer,   onContainer: m.onPrimaryContainer },
      secondary: { main: m.secondary, contrastText: m.onSecondary, container: m.secondaryContainer, onContainer: m.onSecondaryContainer },
      tertiary:  { main: m.tertiary,  contrastText: m.onTertiary,  container: m.tertiaryContainer,  onContainer: m.onTertiaryContainer },
      error:     { main: m.error,     contrastText: m.onError,     container: m.errorContainer,     onContainer: m.onErrorContainer },
      background: { default: m.surface, paper: m.surfaceContainerLow },
      text: { primary: m.onSurface, secondary: m.onSurfaceVariant, disabled: m.onSurface },
      divider: m.outlineVariant,
      action: {
        active: m.onSurfaceVariant,
        hoverOpacity: st.hover, focusOpacity: st.focus, selectedOpacity: st.pressed,
        disabledOpacity: st.disabledContent, activatedOpacity: st.disabledContainer
      },
      m3: {}
    };
    // Every one of the 49 extracted roles stays addressable as theme.vars.palette.m3.<role>.
    Object.keys(m).forEach(function (role) { p.m3[role] = m[role]; });
    return p;
  }

  function shadows(scheme, hardened) {
    // M3 ships 6 elevation levels; MUI's array is 25 long. Levels 6-24 repeat level 5 so no M2 depth
    // is reachable. In high contrast, shadow is not a legal separator (DESIGN.md 2.4) — levels flatten
    // and MuiPaper carries a 1dp outline instead.
    var e = hardened ? SYS.elevation.map(function () { return SYS.elevation[0]; }) : SYS.elevation.slice();
    var out = e.slice(0, 6);
    while (out.length < 25) out.push(e[5]);
    return out;
  }

  function build(lightMap, darkMap, hardened) {
    var sh = shadows(lightMap, hardened);
    return MUI.experimental_extendTheme({
      cssVarPrefix: 'md',
      colorSchemes: {
        light: { palette: palette(lightMap, 'light') },
        dark:  { palette: palette(darkMap, 'dark') }
      },
      // M3 window size classes replace MUI's breakpoints.
      breakpoints: { values: { compact: 0, medium: 600, expanded: 840, large: 1200, xlarge: 1600 } },
      spacing: SYS.spacing['1'],
      shape: { borderRadius: shape.medium },
      m3: { shape: shape, state: st, spacing: SYS.spacing, layout: SYS.layout, elevation: SYS.elevation, highContrast: !!hardened, spring: SYS.motion.spring, motionScheme: 'expressive' },
      shadows: sh,
      typography: Object.assign({
        fontFamily: SYS.typeface.plain,
        fontFamilyBrand: SYS.typeface.brand,
        fontFamilyDisplay: SYS.typeface.display,
        fontFamilyMono: SYS.typeface.mono,
        fontWeightRegular: SYS.weight.regular,
        fontWeightMedium: SYS.weight.medium,
        fontWeightBold: SYS.weight.bold
      }, ts, {
        button: Object.assign({}, ts.labelLarge, { textTransform: 'none' }),
        h1: ts.headlineLarge, h2: ts.headlineMedium, h3: ts.headlineSmall,
        h4: ts.titleLarge, h5: ts.titleMedium, h6: ts.titleMedium,
        subtitle1: ts.titleMedium, subtitle2: ts.titleSmall,
        body1: ts.bodyLarge, body2: ts.bodyMedium,
        caption: ts.bodySmall, overline: Object.assign({}, ts.labelSmall, { textTransform: 'none' })
      }),
      transitions: { easing: SYS.motion.easing, duration: SYS.motion.duration },
      components: {
        MuiCssBaseline: { styleOverrides: {
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: SYS.motion.duration.reduced + 'ms !important',
              transitionDuration: SYS.motion.duration.reduced + 'ms !important'
            }
          },
          ':where(button, a, [role="button"], input, select, textarea):focus-visible': {
            outline: '3px solid var(--md-palette-secondary-main)', outlineOffset: '2px'
          }
        } },
        MuiPaper: {
          defaultProps: { elevation: 0 },
          styleOverrides: { root: hardened
            ? { backgroundImage: 'none', border: '1px solid var(--md-palette-m3-outline)' }
            : { backgroundImage: 'none' } }
        },
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: { root: { textTransform: 'none', borderRadius: shape.full, minWidth: 0 } }
        }
      }
    });
  }

  var standard = build(S.light, S.dark, false);
  var highContrast = build(S.lightHc, S.darkHc, true);

  window.M3Theme = {
    standard: standard,
    highContrast: highContrast,
    modes: ['light', 'dark', 'lightHc', 'darkHc'],
    // → { theme, colorScheme } for a CssVarsProvider. One mode per page load.
    get: function (mode) {
      /* #294: shells pass lowercase modes ('lighthc'); the old exact match handed them the
         STANDARD theme (and 'darkhc' even fell to the light scheme). Normalised. */
      var m = String(mode || '').toLowerCase();
      var hc = m === 'lighthc' || m === 'darkhc';
      var dark = m === 'dark' || m === 'darkhc';
      return { theme: hc ? highContrast : standard, colorScheme: dark ? 'dark' : 'light', highContrast: hc, mode: mode };
    }
  };

  /* #295 — deterministic scheme boot. MUI's CssVarsProvider restores a persisted mode from
     localStorage, which pre-#294 page loads poisoned (darkhc pages stored mode 'light'). The
     stored value silently OVERRIDES defaultColorScheme, so a poisoned workspace keeps rendering
     the wrong scheme even after #294. Every proof shell loads this file before React mounts and
     declares its mode in <meta name="m3-mode">; every board's storage keys carry that mode as a
     suffix — so force each matching m3-* entry to the TRUE scheme for this page's mode. We only
     overwrite values these boards themselves wrote. */
  (function () {
    try {
      var meta = document.querySelector('meta[name="m3-mode"]');
      if (!meta) return;
      var m = String(meta.content || '').toLowerCase();
      if (['light', 'dark', 'lighthc', 'darkhc'].indexOf(m) === -1) return;
      var want = (m === 'dark' || m === 'darkhc') ? 'dark' : 'light';
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var k = localStorage.key(i);
        if (k && k.indexOf('m3-') === 0 && k.toLowerCase().indexOf(m) !== -1) localStorage.setItem(k, want);
      }
    } catch (e) {}
  })();
})();
