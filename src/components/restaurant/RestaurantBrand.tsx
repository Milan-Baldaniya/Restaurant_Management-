import Image from 'next/image';

const MARK = {
  sm: { px: 36, box: 'h-9 w-9 rounded-m3-md', letter: 'text-m3-title-medium' },
  lg: { px: 56, box: 'h-14 w-14 rounded-m3-lg', letter: 'text-m3-headline-small' },
} as const;

/**
 * The restaurant's logo, or, without one, its first letter in the brand colour, so the mark is never a broken image or the
 * platform's own logo. Decorative: the name is always written next to it.
 */
export function RestaurantMark({ name, logoUrl, size = 'sm' }: { name: string; logoUrl: string | null; size?: keyof typeof MARK }) {
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() ?? '';
  const m = MARK[size];
  return logoUrl ? (
    // Not optimised because logos live in the restaurant's own storage.
    <Image src={logoUrl} alt="" width={m.px} height={m.px} unoptimized className={`${m.box} shrink-0 bg-surface-container object-contain p-1`} />
  ) : (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center bg-primary font-medium text-on-primary ${m.box} ${m.letter}`}>
      {initial}
    </span>
  );
}

/** A restaurant's own identity: the mark and its name, side by side. */
export function RestaurantBrand({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  return (
    <div className="flex min-h-11 items-center gap-3" data-testid="restaurant-brand">
      <RestaurantMark name={name} logoUrl={logoUrl} />
      <span className="min-w-0 text-m3-title-medium font-medium">{name}</span>
    </div>
  );
}
