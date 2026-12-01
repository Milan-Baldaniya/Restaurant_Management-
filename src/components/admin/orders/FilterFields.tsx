'use client';

import * as React from 'react';
import { EntSnackbar } from '@/design-system/ent';
import { AppSelect, type AppSelectOption } from '@/components/ui/AppSelect';

const FIELD =
  'relative rounded-t-m3-xs border-b border-on-surface-variant bg-surface-container-highest focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary';
const LABEL = 'pointer-events-none absolute start-4 top-2 text-m3-body-small text-on-surface-variant';
const CONTROL = 'h-14 w-full cursor-pointer border-0 bg-transparent pb-1.5 ps-4 pt-6 text-m3-body-large text-on-surface outline-none';

const textOf = (node: React.ReactNode): string =>
  React.Children.toArray(node)
    .map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : ''))
    .join('');

/** The `<option>` children the filter bar writes, read as options (fragments and lists are walked; anything else is skipped). */
function optionsOf(children: React.ReactNode): AppSelectOption[] {
  const found: AppSelectOption[] = [];
  const walk = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (!React.isValidElement(child)) return;
      const props = child.props as { value?: string | number; disabled?: boolean; children?: React.ReactNode };
      if (child.type === React.Fragment) walk(props.children);
      else if (child.type === 'option') found.push({ value: String(props.value ?? textOf(props.children)), label: textOf(props.children), disabled: props.disabled });
    });
  };
  walk(children);
  return found;
}

/**
 * The filter bar's dropdown: the app's Material 3 select (AppSelect). It is still written with `<option>` children, so the bar reads
 * as a list of choices. The filter bar sets many of these side by side, so it is the one control used for all of them.
 */
export function FilterSelect({
  id,
  label,
  value,
  onChange,
  children,
  'data-testid': testId,
}: { id: string; label: string; value: string; onChange: (value: string) => void; children: React.ReactNode; 'data-testid'?: string }) {
  return <AppSelect id={id} label={label} value={value} onChange={onChange} options={optionsOf(children)} data-testid={testId} />;
}

/** A native date field in the same frame. The value is "YYYY-MM-DD" or empty. */
export function FilterDate({
  id,
  label,
  value,
  onChange,
  ...rest
}: { id: string; label: string; value: string; onChange: (value: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'id' | 'type'>) {
  return (
    <div className={FIELD}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} className={`${CONTROL} pe-4`} {...rest} />
    </div>
  );
}

const VISIBLE_MS = 4000;

/** One confirmation at a time that names what happened. It leaves by itself; a phone's bottom navigation bar sits below it. */
export function useToast() {
  const [state, setState] = React.useState({ open: false, message: '' });
  const timer = React.useRef<ReturnType<typeof setTimeout>>();

  const show = React.useCallback((message: string) => {
    clearTimeout(timer.current);
    setState({ open: true, message });
    timer.current = setTimeout(() => setState((s) => ({ ...s, open: false })), VISIBLE_MS);
  }, []);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const toast = <EntSnackbar open={state.open} message={state.message} className="!bottom-24 m3-medium:!bottom-6" data-testid="snackbar" />;
  return { show, toast };
}
