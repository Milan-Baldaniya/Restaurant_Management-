/**
 * A number and what it counts: a label, a big tabular figure and, where it applies, what it changed against. Nothing else
 * goes in a stat card (no sparkline, no icon), so the four of them read at a glance.
 */
export function StatCard({ id, label, value, note }: { id: string; label: string; value: string; note: string }) {
  return (
    <div data-testid={`stat-${id}`} className="flex min-w-0 flex-col gap-1 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:p-5">
      <dt className="text-m3-label-large text-on-surface-variant">{label}</dt>
      <dd className="m-0 break-words text-m3-headline-medium font-medium tabular-nums" data-testid={`stat-${id}-value`}>
        {value}
      </dd>
      <dd className="m-0 text-m3-body-small text-on-surface-variant" data-testid={`stat-${id}-note`}>
        {note}
      </dd>
    </div>
  );
}
