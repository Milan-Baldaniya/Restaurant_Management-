'use client';

// Renders docs/README.md (a byte-for-byte copy of the source readme.md) with react-markdown.
//   remark-gfm   tables and autolinks (the readme has 6 tables, 2 autolinks)
//   rehype-raw   the readme puts a raw <br> inside a table cell (line 60)
//   rehype-slug  stable heading ids for deep links
// Styling is token-only (Tailwind arbitrary values over --md-sys-*), so it follows all four modes and any seed.
import * as React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';

const surface = 'text-[color:var(--md-sys-color-on-surface)]';
const muted = 'text-[color:var(--md-sys-color-on-surface-variant)]';
const line = 'border-[color:var(--md-sys-color-outline-variant)]';

const components: Components = {
  h1: ({ node: _n, ...p }) => <h1 {...p} className={`mb-2 text-[length:var(--md-sys-typescale-headline-large-size)] leading-[var(--md-sys-typescale-headline-large-line-height)] font-normal ${surface}`} />,
  h2: ({ node: _n, ...p }) => <h2 {...p} className={`mb-3 mt-12 scroll-mt-6 border-b pb-2 text-[length:var(--md-sys-typescale-headline-small-size)] leading-[var(--md-sys-typescale-headline-small-line-height)] font-normal ${surface} ${line}`} />,
  h3: ({ node: _n, ...p }) => <h3 {...p} className={`mb-2 mt-8 scroll-mt-6 text-[length:var(--md-sys-typescale-title-large-size)] leading-[var(--md-sys-typescale-title-large-line-height)] font-medium ${surface}`} />,
  h4: ({ node: _n, ...p }) => <h4 {...p} className={`mb-2 mt-6 text-[length:var(--md-sys-typescale-title-medium-size)] font-medium ${surface}`} />,
  p: ({ node: _n, ...p }) => <p {...p} className={`my-3 break-words text-[length:var(--md-sys-typescale-body-large-size)] leading-[var(--md-sys-typescale-body-large-line-height)] ${surface}`} />,
  a: ({ node: _n, ...p }) => <a {...p} target="_blank" rel="noreferrer noopener" className="text-[color:var(--md-sys-color-primary)] underline underline-offset-2" />,
  ul: ({ node: _n, ...p }) => <ul {...p} className={`my-3 list-disc space-y-1 pl-6 ${surface}`} />,
  ol: ({ node: _n, ...p }) => <ol {...p} className={`my-3 list-decimal space-y-1 pl-6 ${surface}`} />,
  li: ({ node: _n, ...p }) => <li {...p} className="break-words text-[length:var(--md-sys-typescale-body-large-size)] leading-[var(--md-sys-typescale-body-large-line-height)]" />,
  strong: ({ node: _n, ...p }) => <strong {...p} className="font-medium" />,
  hr: () => <hr className={`my-8 ${line}`} />,
  blockquote: ({ node: _n, ...p }) => <blockquote {...p} className={`my-4 border-l-4 pl-4 ${line} ${muted}`} />,
  code: ({ node: _n, className, children, ...p }) => (
    <code {...p} className={`${className ?? ''} break-words rounded-[var(--md-sys-shape-corner-extra-small)] bg-[color:var(--md-sys-color-surface-container-highest)] px-1.5 py-0.5 font-mono text-[0.875em] text-[color:var(--md-sys-color-on-surface)]`}>{children}</code>
  ),
  pre: ({ node: _n, ...p }) => <pre {...p} className="my-4 overflow-x-auto rounded-[var(--md-sys-shape-corner-medium)] bg-[color:var(--md-sys-color-surface-container)] p-4" />,
  table: ({ node: _n, ...p }) => (
    // Wide tables scroll sideways on narrow screens; a focusable, labelled region lets keyboard users scroll them.
    <div role="region" aria-label="Table (scrollable)" tabIndex={0} className={`my-4 overflow-x-auto rounded-[var(--md-sys-shape-corner-medium)] border ${line} focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--md-sys-color-secondary)]`}>
      <table {...p} className="w-full border-collapse text-left text-[length:var(--md-sys-typescale-body-medium-size)]" />
    </div>
  ),
  thead: ({ node: _n, ...p }) => <thead {...p} className="bg-[color:var(--md-sys-color-surface-container)]" />,
  th: ({ node: _n, ...p }) => <th {...p} className={`border-b px-4 py-3 align-top font-medium ${surface} ${line}`} />,
  td: ({ node: _n, ...p }) => <td {...p} className={`border-b px-4 py-3 align-top ${surface} ${line}`} />,
};

export function ReadmeView({ source }: { source: string }) {
  return (
    <article data-testid="readme" className="mx-auto w-full max-w-[var(--md-sys-layout-max-content,960px)] px-6 py-8 md:px-10">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSlug]} components={components}>
        {source}
      </ReactMarkdown>
    </article>
  );
}
