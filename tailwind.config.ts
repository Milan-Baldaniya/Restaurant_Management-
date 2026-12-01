import type { Config } from 'tailwindcss';

const m3Color = (token: string) => `rgb(var(--md-sys-color-${token}-rgb) / <alpha-value>)`;

// The 15 M3 type styles as utilities (text-m3-title-medium ...). Size, line-height, tracking and weight all come
// from the --md-sys-typescale-* tokens, so the Hindi and Gujarati overrides in tokens/scripts.css apply automatically.
const M3_TYPE_STYLES = [
  'display-large', 'display-medium', 'display-small',
  'headline-large', 'headline-medium', 'headline-small',
  'title-large', 'title-medium', 'title-small',
  'body-large', 'body-medium', 'body-small',
  'label-large', 'label-medium', 'label-small',
] as const;
type M3FontSize = [string, { lineHeight: string; letterSpacing: string; fontWeight: string }];
const m3FontSize: Record<string, M3FontSize> = Object.fromEntries(
  M3_TYPE_STYLES.map((style): [string, M3FontSize] => [
    `m3-${style}`,
    [
      `var(--md-sys-typescale-${style}-size)`,
      {
        lineHeight: `var(--md-sys-typescale-${style}-line-height)`,
        letterSpacing: `var(--md-sys-typescale-${style}-tracking)`,
        fontWeight: `var(--md-sys-typescale-${style}-weight)`,
      },
    ],
  ]),
);

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    // The /design-system shell, readme and card renderers live here; without this their utility classes are never generated.
    './src/design-system/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    screens: {
      // Default Tailwind breakpoints preserved for legacy /kitchen classes
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      // Explicit M3 Window Size Classes
      'm3-compact': '0px',
      'm3-medium': '600px',
      'm3-expanded': '840px',
      'm3-large': '1200px',
      'm3-xlarge': '1600px',
    },
    extend: {
      colors: {
        // Core M3 Roles (Dynamic CSS Variables)
        primary: m3Color('primary'),
        'on-primary': m3Color('on-primary'),
        'primary-container': m3Color('primary-container'),
        'on-primary-container': m3Color('on-primary-container'),

        secondary: m3Color('secondary'),
        'on-secondary': m3Color('on-secondary'),
        'secondary-container': m3Color('secondary-container'),
        'on-secondary-container': m3Color('on-secondary-container'),

        tertiary: m3Color('tertiary'),
        'on-tertiary': m3Color('on-tertiary'),
        'tertiary-container': m3Color('tertiary-container'),
        'on-tertiary-container': m3Color('on-tertiary-container'),

        error: m3Color('error'),
        'on-error': m3Color('on-error'),
        'error-container': m3Color('error-container'),
        'on-error-container': m3Color('on-error-container'),

        success: m3Color('success'),
        'on-success': m3Color('on-success'),
        'success-container': m3Color('success-container'),
        'on-success-container': m3Color('on-success-container'),

        warning: m3Color('warning'),
        'on-warning': m3Color('on-warning'),
        'warning-container': m3Color('warning-container'),
        'on-warning-container': m3Color('on-warning-container'),

        info: m3Color('info'),
        'on-info': m3Color('on-info'),
        'info-container': m3Color('info-container'),
        'on-info-container': m3Color('on-info-container'),

        surface: m3Color('surface'),
        'surface-dim': m3Color('surface-dim'),
        'surface-bright': m3Color('surface-bright'),
        'surface-container-lowest': m3Color('surface-container-lowest'),
        'surface-container-low': m3Color('surface-container-low'),
        'surface-container': m3Color('surface-container'),
        'surface-container-high': m3Color('surface-container-high'),
        'surface-container-highest': m3Color('surface-container-highest'),
        'surface-variant': m3Color('surface-variant'),
        'on-surface': m3Color('on-surface'),
        'on-surface-variant': m3Color('on-surface-variant'),

        background: m3Color('background'),
        'on-background': m3Color('on-background'),

        outline: m3Color('outline'),
        'outline-variant': m3Color('outline-variant'),

        'inverse-surface': m3Color('inverse-surface'),
        'inverse-on-surface': m3Color('inverse-on-surface'),
        'inverse-primary': m3Color('inverse-primary'),
        'surface-tint': m3Color('surface-tint'),

        shadow: m3Color('shadow'),
        scrim: m3Color('scrim'),

        // Fixed Roles
        'primary-fixed': m3Color('primary-fixed'),
        'primary-fixed-dim': m3Color('primary-fixed-dim'),
        'on-primary-fixed': m3Color('on-primary-fixed'),
        'on-primary-fixed-variant': m3Color('on-primary-fixed-variant'),

        'secondary-fixed': m3Color('secondary-fixed'),
        'secondary-fixed-dim': m3Color('secondary-fixed-dim'),
        'on-secondary-fixed': m3Color('on-secondary-fixed'),
        'on-secondary-fixed-variant': m3Color('on-secondary-fixed-variant'),

        'tertiary-fixed': m3Color('tertiary-fixed'),
        'tertiary-fixed-dim': m3Color('tertiary-fixed-dim'),
        'on-tertiary-fixed': m3Color('on-tertiary-fixed'),
        'on-tertiary-fixed-variant': m3Color('on-tertiary-fixed-variant'),

        // Domain & Invariant Roles
        'diet-nonveg': 'rgb(var(--md-domain-diet-nonveg-rgb) / <alpha-value>)',
        'qr-fg': 'rgb(var(--md-domain-qr-fg-rgb) / <alpha-value>)',
        'qr-bg': 'rgb(var(--md-domain-qr-bg-rgb) / <alpha-value>)',

        // Legacy compatibility keys for unmigrated customer/kitchen screens
        'background-light': '#f8f7f5',
        'background-dark': '#120e0a',
        'glass-white': 'rgba(255, 255, 255, 0.05)',
        'glass-border': 'rgba(255, 255, 255, 0.1)',
      },
      fontSize: m3FontSize,
      fontFamily: {
        display: ['var(--md-ref-typeface-plain)', 'sans-serif'],
        sans: ['var(--md-ref-typeface-plain)', 'sans-serif'],
        mono: ['var(--md-ref-typeface-mono)', 'monospace'],
      },
      borderRadius: {
        'm3-none': 'var(--md-sys-shape-corner-none, 0px)',
        'm3-xs': 'var(--md-sys-shape-corner-extra-small, 4px)',
        'm3-sm': 'var(--md-sys-shape-corner-small, 8px)',
        'm3-md': 'var(--md-sys-shape-corner-medium, 12px)',
        'm3-lg': 'var(--md-sys-shape-corner-large, 16px)',
        'm3-xl': 'var(--md-sys-shape-corner-extra-large, 28px)',
        'm3-full': 'var(--md-sys-shape-corner-full, 9999px)',
      },
      boxShadow: {
        'm3-0': 'var(--md-sys-elevation-level0, none)',
        'm3-1': 'var(--md-sys-elevation-level1)',
        'm3-2': 'var(--md-sys-elevation-level2)',
        'm3-3': 'var(--md-sys-elevation-level3)',
        'm3-4': 'var(--md-sys-elevation-level4)',
        'm3-5': 'var(--md-sys-elevation-level5)',
        '3d-depth':
          '0 20px 40px -15px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.1)',
      },
      zIndex: {
        sticky: 'var(--md-sys-z-sticky, 10)',
        'app-bar': 'var(--md-sys-z-app-bar, 100)',
        'drawer-standard': 'var(--md-sys-z-drawer-standard, 200)',
        fab: 'var(--md-sys-z-fab, 300)',
        scrim: 'var(--md-sys-z-scrim, 1000)',
        'drawer-modal': 'var(--md-sys-z-drawer-modal, 1100)',
        dialog: 'var(--md-sys-z-dialog, 1200)',
        menu: 'var(--md-sys-z-menu, 1300)',
        snackbar: 'var(--md-sys-z-snackbar, 1400)',
        tooltip: 'var(--md-sys-z-tooltip, 1500)',
      },
      animation: {
        'spin-slow': 'spin 8s linear infinite',
        'bounce-subtle': 'bounceSubtle 3s ease-in-out infinite',
        'fade-in-up': 'fadeInUp 0.8s ease-out forwards',
        'bounce-3d': 'bounce3D 2.5s ease-in-out infinite',
        'spin-3d': 'spin3D 7s linear infinite',
        'shadow-pulse': 'shadowPulse 2.5s ease-in-out infinite',
      },
      keyframes: {
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        bounce3D: {
          '0%, 100%': { transform: 'translateY(0) scale(1)', animationTimingFunction: 'ease-out' },
          '50%': { transform: 'translateY(-20px) scale(1.02)', animationTimingFunction: 'ease-in' },
        },
        spin3D: {
          '0%': { transform: 'rotateX(20deg) rotateY(0deg) rotateZ(-10deg)' },
          '25%': { transform: 'rotateX(25deg) rotateY(90deg) rotateZ(0deg)' },
          '50%': { transform: 'rotateX(20deg) rotateY(180deg) rotateZ(10deg)' },
          '75%': { transform: 'rotateX(25deg) rotateY(270deg) rotateZ(0deg)' },
          '100%': { transform: 'rotateX(20deg) rotateY(360deg) rotateZ(-10deg)' },
        },
        shadowPulse: {
          '0%, 100%': { transform: 'translateY(-8px) scale(0.9)', opacity: '0.5' },
          '50%': { transform: 'translateY(-8px) scale(1.05)', opacity: '0.9' },
        },
      },
    },
  },
  plugins: [
    // Class strategy: only elements that opt in with .form-input and friends are styled. The default "base" strategy
    // restyled EVERY input[type=email|password|text...] on the page, drawing a blue focus ring (a box-shadow) on the
    // inner <input> of the design system's text fields (Ent* and M3*), which draw their own focus indicator.
    require('@tailwindcss/forms')({ strategy: 'class' }),
    require('@tailwindcss/container-queries'),
    require('tailwindcss-animate'),
  ],
};

export default config;
