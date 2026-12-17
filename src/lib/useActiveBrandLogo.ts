'use client';

import * as React from 'react';
import { getActiveBrandLogo, millisecondsUntilNextIndiaMidnight, type BrandLogoAsset } from './seasonal-brand';

/** Keeps an already-open tab in sync when the India date crosses the campaign boundary. */
export function useActiveBrandLogo(): BrandLogoAsset {
  const [logo, setLogo] = React.useState<BrandLogoAsset>(() => getActiveBrandLogo());

  React.useEffect(() => {
    let timer: number | undefined;
    const refreshAtIndiaMidnight = () => {
      setLogo(getActiveBrandLogo());
      timer = window.setTimeout(refreshAtIndiaMidnight, millisecondsUntilNextIndiaMidnight() + 50);
    };

    timer = window.setTimeout(refreshAtIndiaMidnight, millisecondsUntilNextIndiaMidnight() + 50);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  return logo;
}
