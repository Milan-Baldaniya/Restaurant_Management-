import * as React from 'react';
import Link from 'next/link';

/**
 * A Next link that does not fetch the code of the screen it points to as soon as it is on screen. The home page links into the
 * product (the sign-in, the kitchen, the demo menus); prefetching all of them cost 60 KB and more of script that competed with the page
 * itself on a slow phone, for screens most visitors never open. Used as `component={NoPrefetchLink}` on a design-system button.
 */
export const NoPrefetchLink = React.forwardRef<HTMLAnchorElement, React.ComponentProps<typeof Link>>(function NoPrefetchLink(props, ref) {
  return <Link ref={ref} prefetch={false} {...props} />;
});
