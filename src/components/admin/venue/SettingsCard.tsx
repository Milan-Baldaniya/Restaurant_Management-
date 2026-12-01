import * as React from 'react';
import { EntIcon } from '@/design-system/ent';

/** One boxed group of related settings: a title, an optional sentence under it, then the fields. */
export function SettingsCard({ id, title, body, icon, eyebrow, children }: { id: string; title: string; body?: string; icon?: string; eyebrow?: string; children?: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:p-6">
      <div className={icon ? 'flex items-start gap-3' : undefined}>
        {icon ? <EntIcon name={icon} size={24} className="mt-0.5 shrink-0 text-on-surface-variant" /> : null}
        <div className="flex min-w-0 flex-col gap-1">
          {eyebrow ? <p className="m-0 text-m3-label-large text-on-surface-variant">{eyebrow}</p> : null}
          <h3 id={id} className="m-0 text-m3-title-large">
            {title}
          </h3>
          {body ? <p className="m-0 text-m3-body-medium text-on-surface-variant">{body}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}
