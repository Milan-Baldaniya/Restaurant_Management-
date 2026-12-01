'use client';

// Port of templates/wizard/Wizard.dc.html (Pass A: faithful 1:1 port, defects preserved).
// Multi-step form: step indicator, one decision per step, review before commit.

import * as React from 'react';
import { M3Button, M3RadioGroup, M3Switch, M3TextField, type M3RadioOption } from '@/design-system';
import { Interp, ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';

// The source declares no `data-props`: the wizard has no template props.
export type WizardProps = Record<string, never>;

/** The source has no `data-props` block, so there is nothing to edit. */
export const WIZARD_PROPS: Record<string, TemplateProp> = {};

// Source lines 66-68, 90-94 (`renderVals`), verbatim.
const TITLES: Record<number, string> = { 1: 'Company identity', 2: 'Billing preferences', 3: 'Review and create' };
const LABELS = ['Identity', 'Billing', 'Review'];
const CYCLES: Record<string, string> = { monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual' };
const CYCLE_OPTIONS: M3RadioOption[] = [
  { value: 'monthly', label: 'Monthly', supportingText: 'Invoice on the 1st of each month' },
  { value: 'quarterly', label: 'Quarterly', supportingText: 'Invoice at the start of each quarter' },
  { value: 'annual', label: 'Annual', supportingText: 'One invoice per contract year' },
];

export function Wizard(_props: WizardProps) {
  // state = { step: 1, cycle: 'monthly', emailInvoices: true }
  const [step, setStep] = React.useState(1);
  const [cycle, setCycle] = React.useState('monthly');
  const [emailInvoices, setEmailInvoices] = React.useState(true);

  const steps = LABELS.map((label, i) => {
    const n = i + 1;
    const done = n < step;
    const current = n === step;
    return {
      label,
      current: current ? ('step' as const) : undefined,
      notCurrent: !current,
      mark: done ? '✓' : String(n),
      filled: done || current,
      upcoming: !done && !current,
    };
  });
  const isStep1 = step === 1;
  const isStep2 = step === 2;
  const isStep3 = step === 3;
  const canBack = step > 1;
  const atStart = step === 1;
  const nextLabel = step === 3 ? 'Create billing profile' : 'Next';
  const next = () => setStep((s) => Math.min(s + 1, 3));
  const back = () => setStep((s) => Math.max(s - 1, 1));
  const toggleEmail = () => setEmailInvoices((v) => !v);
  const cycleLabel = CYCLES[cycle];
  const emailLabel = emailInvoices ? 'Yes' : 'No';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', fontFamily: 'Roboto,sans-serif', padding: '48px 24px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <header>
          <h1 style={{ margin: '0', fontSize: '32px', lineHeight: '40px', fontWeight: '400' }}>Set up billing</h1>
          <p style={{ margin: '8px 0 0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', lineHeight: '20px', letterSpacing: '0.25px' }}>Step <Interp>{String(step)}</Interp> of 3 · <Interp>{TITLES[step]}</Interp></p>
        </header>
        <nav aria-label="Progress" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {steps.map((s, i) => (
            <React.Fragment key={i}>
              <span aria-current={s.current} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flex: 'none' }}>
                {s.filled && (
                  <span style={{ width: '28px', height: '28px', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: '13px', fontWeight: '500', background: 'var(--md-sys-color-primary)', color: 'var(--md-sys-color-on-primary)', border: 'none' }}>
                    <Interp>{s.mark}</Interp>
                  </span>
                )}
                {s.upcoming && (
                  <span style={{ width: '28px', height: '28px', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: '13px', fontWeight: '500', background: 'transparent', color: 'var(--md-sys-color-on-surface-variant)', border: '1px solid var(--md-sys-color-outline)' }}>
                    <Interp>{s.mark}</Interp>
                  </span>
                )}
                {s.current && (
                  <span style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface)' }}>
                    <Interp>{s.label}</Interp>
                  </span>
                )}
                {s.notCurrent && (
                  <span style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                    <Interp>{s.label}</Interp>
                  </span>
                )}
              </span>
              <span style={{ flex: '1', height: '1px', background: 'var(--md-sys-color-outline-variant)' }}></span>
            </React.Fragment>
          ))}
        </nav>
        {isStep1 && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* source: style="width:100%" on an x-import reaches only the host wrapper (see dc-runtime.tsx), not the field */}
            <ScHost hostStyle={{ width: '100%' }}>
              <M3TextField variant="outlined" label="Company name*" supportingText="Legal name as registered" />
            </ScHost>
            <ScHost hostStyle={{ width: '100%' }}>
              <M3TextField variant="outlined" label="VAT number" supportingText="Optional — added to every invoice" />
            </ScHost>
          </section>
        )}
        {isStep2 && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <ScHost>
              <M3RadioGroup label="Billing cycle*" name="wizard-cycle" options={CYCLE_OPTIONS} value={cycle} onChange={setCycle} />
            </ScHost>
            <ScHost>
              <M3Switch label="Send invoices by email" id="wizard-email" selected={emailInvoices} onChange={toggleEmail} />
            </ScHost>
          </section>
        )}
        {isStep3 && (
          <section aria-label="Review" style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h2 style={{ margin: '0', fontSize: '16px', lineHeight: '24px', fontWeight: '500' }}>Review</h2>
            <div><p style={{ margin: '0', fontSize: '12px', lineHeight: '16px', color: 'var(--md-sys-color-on-surface-variant)', letterSpacing: '0.4px' }}>Billing cycle</p><p style={{ margin: '2px 0 0', fontSize: '14px', lineHeight: '20px' }}><Interp>{cycleLabel}</Interp></p></div>
            <div><p style={{ margin: '0', fontSize: '12px', lineHeight: '16px', color: 'var(--md-sys-color-on-surface-variant)', letterSpacing: '0.4px' }}>Invoices by email</p><p style={{ margin: '2px 0 0', fontSize: '14px', lineHeight: '20px' }}><Interp>{emailLabel}</Interp></p></div>
            <p style={{ margin: '0', fontSize: '12px', lineHeight: '16px', color: 'var(--md-sys-color-on-surface-variant)' }}>Nothing is saved until you choose Create — going back keeps your entries.</p>
          </section>
        )}
        <footer style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', borderTop: '1px solid var(--md-sys-color-outline-variant)', paddingTop: '24px' }}>
          {canBack && (
            <ScHost>
              <M3Button variant="text" showIcon icon="ArrowBack" label="Back" onClick={back} />
            </ScHost>
          )}
          {atStart && (
            <ScHost>
              <M3Button variant="text" label="Cancel" />
            </ScHost>
          )}
          <ScHost>
            <M3Button variant="filled" label={nextLabel} onClick={next} />
          </ScHost>
        </footer>
      </div>
    </div>
  );
}

export default Wizard;
