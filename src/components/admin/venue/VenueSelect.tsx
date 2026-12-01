'use client';

import * as React from 'react';
import { AppSelect } from '@/components/ui/AppSelect';

export interface VenueSelectOption {
  value: string;
  label: string;
}

/**
 * The venue screens' dropdown: the app's Material 3 select, with the options as plain value and label. In a table row the label
 * is read aloud but not drawn (the column header carries the meaning) and the field is 48px. A long list (the time zones) gets its
 * filter box from AppSelect without being asked.
 */
export function VenueSelect({
  label,
  value,
  options,
  onChange,
  hideLabel = false,
  disabled = false,
  describedBy,
  testId,
}: {
  label: string;
  value: string;
  options: VenueSelectOption[];
  onChange: (value: string) => void;
  hideLabel?: boolean;
  disabled?: boolean;
  describedBy?: string;
  testId?: string;
}) {
  return <AppSelect label={label} value={value} options={options} onChange={onChange} hideLabel={hideLabel} disabled={disabled} aria-describedby={describedBy} data-testid={testId} />;
}
