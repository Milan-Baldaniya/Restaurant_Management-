// Shared types for the template registry (re-exported from ./index.ts).
// Kept in their own module so each template folder can type its prop metadata without importing
// the registry (which imports every template) back.

import type * as React from 'react';

/** One entry of a template's `data-props` block: the editor control the source design tool shows. */
export interface TemplateProp {
  editor: 'boolean' | 'enum';
  options?: string[];
  default: string | boolean;
  section?: string;
}

export type TemplateSlug =
  | 'console-screen'
  | 'dashboard'
  | 'error-page'
  | 'form-page'
  | 'list-page'
  | 'record-detail'
  | 'settings-page'
  | 'wizard';

export interface TemplateEntry {
  slug: TemplateSlug;
  /** From the source's `<!-- @template name="..." -->` header. */
  name: string;
  /** From the source's `<!-- @template description="..." -->` header. */
  description: string;
  Component: React.ComponentType<any>;
  props: Record<string, TemplateProp>;
  /** Path of the source `.dc.html`, relative to the source design system root. */
  source: string;
}
