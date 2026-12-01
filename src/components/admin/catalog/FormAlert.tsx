import * as React from 'react';
import { EntIcon } from '@/design-system/ent';

/** A problem with the whole form (or a failed save), in words with an icon, announced when it appears. */
export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" data-testid="form-alert" className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
      <EntIcon name="error" size={24} className="mt-0.5" />
      <p className="m-0 text-m3-body-medium">{children}</p>
    </div>
  );
}
