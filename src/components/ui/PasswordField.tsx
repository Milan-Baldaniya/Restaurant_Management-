'use client';

import * as React from 'react';
import { InputAdornment } from '@mui/material';
import { EntIcon, EntIconButton, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';

export interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  errorText?: string;
  autoComplete?: string;
  name?: string;
  id?: string;
}

/**
 * Password input with a show/hide control. The control is a real button whose name changes with its state, it never
 * blocks paste or password managers, and the label stays visible (placeholders are not labels).
 */
export function PasswordField({ label, value, onChange, error, errorText, autoComplete = 'current-password', name = 'password', id }: PasswordFieldProps) {
  const { t } = useLocale();
  const [visible, setVisible] = React.useState(false);
  const toggleLabel = visible ? t('signIn.hidePassword') : t('signIn.showPassword');

  return (
    <EntTextField
      id={id}
      name={name}
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      error={error}
      errorText={errorText}
      autoComplete={autoComplete}
      // Replaces the library's default adornments for this field only (the shared field keeps its own icons).
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <EntIcon name="lock" size={24} color="var(--md-palette-m3-onSurfaceVariant)" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <EntIconButton
                type="button"
                icon={visible ? 'visibility_off' : 'visibility'}
                label={toggleLabel}
                onClick={() => setVisible((v) => !v)}
                sx={{ width: (theme: any) => theme.spacing(11), height: (theme: any) => theme.spacing(11) }}
              />
            </InputAdornment>
          ),
        },
        htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false },
      }}
    />
  );
}
