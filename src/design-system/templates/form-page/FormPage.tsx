'use client';

// Port of templates/form-page/FormPage.dc.html (Pass A: faithful 1:1 port, defects preserved).
// Create/edit form: single 640px column, grouped sections, field-level validation, cancel/save footer.

import * as React from 'react';
import { M3Button, M3RadioGroup, M3Switch, M3TextField, type M3RadioOption } from '@/design-system';
import { ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';

export type FormPageFieldVariant = 'outlined' | 'filled';

export interface FormPageProps {
  /** Text field style. Source default: 'outlined'. */
  fieldVariant?: FormPageFieldVariant;
  /** Show every field in its error state with the error supporting text. Source default: false. */
  showErrors?: boolean;
}

/** Mirrors the source `data-props` block. */
export const FORM_PAGE_PROPS: Record<string, TemplateProp> = {
  fieldVariant: { editor: 'enum', options: ['outlined', 'filled'], default: 'outlined', section: 'Fields' },
  showErrors: { editor: 'boolean', default: false, section: 'Fields' },
};

// Source lines 52-56 (`renderVals`), verbatim.
const CYCLE_OPTIONS: M3RadioOption[] = [
  { value: 'monthly', label: 'Monthly', supportingText: 'Invoice on the 1st of each month' },
  { value: 'quarterly', label: 'Quarterly', supportingText: 'Invoice at the start of each quarter' },
  { value: 'annual', label: 'Annual', supportingText: 'One invoice per contract year' },
];

export function FormPage({ fieldVariant, showErrors: showErrorsProp }: FormPageProps) {
  // state = { cycle: 'monthly', emailInvoices: true }
  const [cycle, setCycle] = React.useState('monthly');
  const [emailInvoices, setEmailInvoices] = React.useState(true);

  const showErrors = showErrorsProp ?? false;
  const variant = fieldVariant ?? 'outlined';
  const nameSupport = showErrors ? 'Enter the company name — this field is required.' : 'Legal name as registered';
  const emailSupport = showErrors ? 'Enter an email address like name@company.com.' : 'Used for invoices and receipts';
  const toggleEmailInvoices = () => setEmailInvoices((v) => !v);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', fontFamily: 'Roboto,sans-serif', padding: '48px 24px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <header>
          <h1 style={{ margin: '0', fontSize: '32px', lineHeight: '40px', fontWeight: '400' }}>New customer</h1>
          <p style={{ margin: '8px 0 0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', lineHeight: '20px', letterSpacing: '0.25px' }}>Required fields are marked with an asterisk. Fields validate when you leave them; the form re-checks everything on save.</p>
        </header>
        <section style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ margin: '0', fontSize: '16px', lineHeight: '24px', fontWeight: '500' }}>Identity</h2>
          {/* source: style="width:100%" on an x-import reaches only the host wrapper (see dc-runtime.tsx), not the field */}
          <ScHost hostStyle={{ width: '100%' }}>
            <M3TextField variant={variant} label="Company name*" supportingText={nameSupport} error={showErrors} />
          </ScHost>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <ScHost hostStyle={{ width: '100%' }}>
              <M3TextField variant={variant} label="Contact email*" supportingText={emailSupport} error={showErrors} />
            </ScHost>
            <ScHost hostStyle={{ width: '100%' }}>
              <M3TextField variant={variant} label="Phone" supportingText="Optional" />
            </ScHost>
          </div>
        </section>
        <section style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ margin: '0', fontSize: '16px', lineHeight: '24px', fontWeight: '500' }}>Billing</h2>
          <ScHost>
            <M3RadioGroup label="Billing cycle*" name="billing-cycle" options={CYCLE_OPTIONS} value={cycle} onChange={setCycle} />
          </ScHost>
          <ScHost>
            <M3Switch label="Send invoices by email" id="form-email-invoices" selected={emailInvoices} onChange={toggleEmailInvoices} />
          </ScHost>
        </section>
        <footer style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--md-sys-color-outline-variant)', paddingTop: '24px' }}>
          <ScHost>
            <M3Button variant="text" label="Cancel" />
          </ScHost>
          <ScHost>
            <M3Button variant="filled" label="Create customer" />
          </ScHost>
        </footer>
      </div>
    </div>
  );
}

export default FormPage;
