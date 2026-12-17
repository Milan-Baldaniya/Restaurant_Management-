'use client';

import * as React from 'react';
import { getPublicSiteTheme, millisecondsUntilNextIndiaMidnight } from '@/lib/seasonal-brand';

/** Keeps an already-open public-site tab in the right seasonal theme when India crosses midnight. */
export function SiteThemeSync() {
  React.useEffect(() => {
    let timer: number | undefined;
    const sync = () => {
      document.documentElement.dataset.siteTheme = getPublicSiteTheme();
      timer = window.setTimeout(sync, millisecondsUntilNextIndiaMidnight() + 50);
    };

    sync();
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  return null;
}
