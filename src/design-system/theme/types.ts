// Module augmentation — teaches MUI about the M3 additions so every one is type-checked at the call site.
import type { CSSProperties } from 'react';

declare module '@mui/material/styles' {
  interface TypographyVariants {
    displayLarge: CSSProperties; displayMedium: CSSProperties; displaySmall: CSSProperties;
    headlineLarge: CSSProperties; headlineMedium: CSSProperties; headlineSmall: CSSProperties;
    titleLarge: CSSProperties; titleMedium: CSSProperties; titleSmall: CSSProperties;
    bodyLarge: CSSProperties; bodyMedium: CSSProperties; bodySmall: CSSProperties;
    labelLarge: CSSProperties; labelMedium: CSSProperties; labelSmall: CSSProperties;
    fontFamilyBrand: string; fontFamilyMono: string;
  }
  interface TypographyVariantsOptions extends Partial<TypographyVariants> {}

  interface M3SurfaceRoles {
    surface: string; onSurface: string; surfaceVariant: string; onSurfaceVariant: string;
    surfaceDim: string; surfaceBright: string;
    surfaceContainerLowest: string; surfaceContainerLow: string; surfaceContainer: string;
    surfaceContainerHigh: string; surfaceContainerHighest: string;
    outline: string; outlineVariant: string;
    inverseSurface: string; inverseOnSurface: string; inversePrimary: string;
    shadow: string; scrim: string;
    primary: string; onPrimary: string; primaryContainer: string; onPrimaryContainer: string;
    secondary: string; onSecondary: string; secondaryContainer: string; onSecondaryContainer: string;
    tertiary: string; onTertiary: string; tertiaryContainer: string; onTertiaryContainer: string;
    error: string; onError: string; errorContainer: string; onErrorContainer: string;
    [key: string]: string;
  }
  interface Palette {
    tertiary: Palette['primary']; m3: M3SurfaceRoles;
  }
  interface PaletteOptions {
    tertiary?: PaletteOptions['primary']; m3?: Partial<M3SurfaceRoles>;
  }
  // Every accent role carries its M3 container pair.
  interface PaletteColor { container: string; onContainer: string }
  interface SimplePaletteColorOptions { container?: string; onContainer?: string }

  interface Theme {
    m3: {
      shape: Record<string, number>;
      state: Record<string, number>;
      spacing: Record<string, number>;
      layout?: Record<string, number>;
      elevation?: string[];
      highContrast?: boolean;
      spring?: any;
      motionScheme?: string;
    };
  }
  interface ThemeOptions {
    m3?: {
      shape?: Record<string, number>;
      state?: Record<string, number>;
      spacing?: Record<string, number>;
      layout?: Record<string, number>;
      elevation?: string[];
      highContrast?: boolean;
      spring?: any;
      motionScheme?: string;
    };
  }

  // M3 window size classes replace MUI's defaults (DESIGN.md §1.6.4).
  interface BreakpointOverrides {
    xs: false; sm: false; md: false; lg: false; xl: false;
    compact: true; medium: true; expanded: true; large: true; xlarge: true;
  }
  interface Duration {
    short1: number; short2: number; short3: number; short4: number;
    medium1: number; medium2: number; medium3: number; medium4: number;
    long1: number; long2: number; long3: number; long4: number;
    extraLong1?: number; extraLong2?: number; extraLong3?: number; extraLong4?: number;
    reduced?: number;
  }
  interface Easing {
    standard: string; standardAccelerate: string; standardDecelerate: string;
    emphasized: string; emphasizedAccelerate: string; emphasizedDecelerate: string;
    legacy?: string; linear?: string;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    displayLarge: true; displayMedium: true; displaySmall: true;
    headlineLarge: true; headlineMedium: true; headlineSmall: true;
    titleLarge: true; titleMedium: true; titleSmall: true;
    bodyLarge: true; bodyMedium: true; bodySmall: true;
    labelLarge: true; labelMedium: true; labelSmall: true;
  }
}

export {};
