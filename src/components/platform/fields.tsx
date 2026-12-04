'use client';

import * as React from 'react';
import { EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { SOURCES } from '@/lib/platform/types';
import { AppSelect } from '@/components/ui/AppSelect';

/** The portal's text field: the system's field with its value as a plain string and its test id on the input itself. */
export function Field({
  id,
  label,
  value,
  onChange,
  hint,
  error,
  invalid,
  max,
  type,
  autoComplete,
  icon,
  multiline,
  rows,
  counter,
  inputMode,
  required,
  disabled,
  shrink,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string | null;
  /** Marks the field as wrong without a message of its own (the page says what is wrong, e.g. in an alert above the buttons). */
  invalid?: boolean;
  max?: number;
  type?: string;
  autoComplete?: string;
  icon?: string;
  multiline?: boolean;
  rows?: number;
  counter?: number;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  required?: boolean;
  disabled?: boolean;
  /** Keeps the label above the value even when the field is empty (a date field draws its own placeholder). */
  shrink?: boolean;
}) {
  return (
    <EntTextField
      id={id}
      name={id}
      label={label}
      value={value}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      supportingText={hint}
      error={!!error || !!invalid}
      errorText={error ?? undefined}
      leadingIcon={icon}
      type={type}
      multiline={multiline}
      rows={rows}
      counterMax={counter}
      required={required}
      disabled={disabled}
      slotProps={{
        htmlInput: { maxLength: max, autoComplete, inputMode, 'data-testid': id },
        ...(shrink ? { inputLabel: { shrink: true } } : {}),
      }}
    />
  );
}

/** Where a customer came from. Stored as a short key; a value written by another tool is kept and shown as it is. */
export function SourceSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useLocale();
  const known = (SOURCES as readonly string[]).includes(value);
  return (
    <AppSelect
      label={t('platform.fields.source')}
      value={value}
      onChange={onChange}
      options={[
        { value: '', label: t('platform.fields.sourceNone') },
        ...SOURCES.map((key) => ({ value: key, label: t(`platform.sources.${key}`) })),
        ...(value && !known ? [{ value, label: value }] : []),
      ]}
      data-testid="field-source"
    />
  );
}

/** A customer's source as words: the shown name for a known key, the stored text itself for anything else. */
export function useSourceLabel() {
  const { t } = useLocale();
  return (value: string | null | undefined): string => {
    if (!value) return '';
    return (SOURCES as readonly string[]).includes(value) ? t(`platform.sources.${value as (typeof SOURCES)[number]}`) : value;
  };
}
