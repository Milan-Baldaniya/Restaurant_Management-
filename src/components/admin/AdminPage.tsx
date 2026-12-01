import * as React from 'react';

/**
 * The common body of every admin screen. The section title is already the app bar's heading, so a page adds only an optional
 * one-line description and its own actions (an "Add dish" button, say), then the content.
 */
export function AdminPage({ description, actions, children }: { description?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 m3-medium:p-6">
      {description || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {description ? <p className="m-0 max-w-2xl text-m3-body-large text-on-surface-variant">{description}</p> : <span />}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}
