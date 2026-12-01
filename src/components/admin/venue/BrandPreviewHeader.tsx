'use client';

import { EntIcon } from '@/design-system/ent';
import { RestaurantBrand } from '@/components/restaurant/RestaurantBrand';

/** The top of the guest menu as the restaurant will show it: its mark and name, and the table the guest is at. */
export function BrandPreviewHeader({ name, logoUrl, tableLabel }: { name: string; logoUrl: string | null; tableLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-surface-container px-4 py-2">
      <RestaurantBrand name={name} logoUrl={logoUrl} />
      <span className="inline-flex shrink-0 items-center gap-1 rounded-m3-sm bg-primary-container px-2 py-1 text-m3-label-medium text-on-primary-container">
        <EntIcon name="table_restaurant" size={18} />
        {tableLabel}
      </span>
    </div>
  );
}
