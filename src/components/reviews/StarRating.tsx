'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';

const STARS = [1, 2, 3, 4, 5] as const;

/**
 * Five stars. With `onChange` it is a radio group (one tab stop, arrow keys move and choose, each star is a 44px target at least); without it,
 * it is a picture of a rating with the words in `label`. Colours come from the tokens: `primary` for a chosen star, `outline` for an empty one.
 */
export function StarRating({
  value,
  onChange,
  label,
  starLabel,
  size = 28,
  large = false,
  testId,
}: {
  value: number;
  onChange?: (value: number) => void;
  /** The group's name when it can be changed, or the whole rating in words ("4 out of 5 stars") when it cannot. */
  label: string;
  /** The name of one star, "3 out of 5 stars". Only used when `onChange` is set. */
  starLabel?: (value: number) => string;
  size?: number;
  /** 48px targets instead of 44px, for the guest's own rating. */
  large?: boolean;
  testId?: string;
}) {
  const buttons = React.useRef<(HTMLButtonElement | null)[]>([]);

  if (!onChange) {
    return (
      <span role="img" aria-label={label} className="inline-flex items-center" data-testid={testId} data-value={value}>
        {STARS.map((n) => (
          <EntIcon key={n} name="star" size={size} fill={n <= value ? 1 : 0} className={n <= value ? 'text-primary' : 'text-outline'} />
        ))}
      </span>
    );
  }

  const choose = (next: number) => {
    const clamped = Math.min(5, Math.max(1, next));
    onChange(clamped);
    buttons.current[clamped - 1]?.focus();
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      choose((value || 0) + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      choose((value || 2) - 1);
    }
  };
  // One tab stop: the chosen star, or the first one when nothing is chosen yet.
  const stop = value || 1;
  const target = large ? 'h-12 w-12' : 'h-11 w-11';

  return (
    <div role="radiogroup" aria-label={label} className="inline-flex items-center" onKeyDown={onKeyDown} data-testid={testId} data-value={value}>
      {STARS.map((n) => (
        <button
          key={n}
          ref={(node) => {
            buttons.current[n - 1] = node;
          }}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={starLabel ? starLabel(n) : String(n)}
          tabIndex={n === stop ? 0 : -1}
          onClick={() => onChange(n)}
          className={`${target} inline-flex cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 ${n <= value ? 'text-primary' : 'text-outline'}`}
          data-testid={testId ? `${testId}-${n}` : undefined}
        >
          <EntIcon name="star" size={size} fill={n <= value ? 1 : 0} />
        </button>
      ))}
    </div>
  );
}
