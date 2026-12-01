'use client';

import * as React from 'react';
import { EntButton } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Invoice, Order } from '@/lib/services/types';
import type { ZoneFormat } from '../orders/time';
import { useVenue } from '../venue/useVenue';
import { InvoiceView } from './InvoiceView';
import { IssueInvoiceDialog } from './IssueInvoiceDialog';

const px44 = (theme: any) => theme.spacing(11);

type Known = { phase: 'loading' } | { phase: 'hidden' } | { phase: 'none' } | { phase: 'has'; invoice: Invoice };

/**
 * The invoice step inside an order's detail: "Create invoice" for a served order that has none, "View invoice" when it has one, and
 * nothing for an order that is not served or when this restaurant has no invoices module (or the person may not see it). Creating
 * opens the buyer dialog, then the new invoice.
 */
export function OrderInvoiceAction({ order, fmt }: { order: Pick<Order, 'id' | 'number' | 'status' | 'guest'>; fmt: ZoneFormat }) {
  const { t } = useLocale();
  const { restaurant, admin } = useVenue();
  const served = order.status === 'completed';
  const [known, setKnown] = React.useState<Known>({ phase: 'loading' });
  const [issuing, setIssuing] = React.useState(false);
  const [viewing, setViewing] = React.useState(false);

  // Stepping to another order in the detail asks again; an answer for the order that was left is dropped.
  React.useEffect(() => {
    if (!served) return;
    let current = true;
    setKnown({ phase: 'loading' });
    setIssuing(false);
    setViewing(false);
    admin.invoices
      .forOrder(restaurant, order.id)
      .then((invoice) => current && setKnown(invoice ? { phase: 'has', invoice } : { phase: 'none' }))
      .catch(() => current && setKnown({ phase: 'hidden' }));
    return () => {
      current = false;
    };
  }, [admin, restaurant, order.id, served]);

  if (!served || known.phase === 'hidden') return null;

  return (
    <>
      {known.phase === 'has' ? (
        <EntButton variant="outlined" icon="receipt_long" onClick={() => setViewing(true)} sx={{ minHeight: px44 }} data-testid="order-view-invoice">
          {t('adminInvoices.order.view')}
        </EntButton>
      ) : (
        <EntButton
          variant="outlined"
          icon="post_add"
          loading={known.phase === 'loading'}
          disabled={known.phase === 'loading'}
          onClick={() => setIssuing(true)}
          sx={{ minHeight: px44 }}
          data-testid="order-create-invoice"
        >
          {known.phase === 'loading' ? t('adminInvoices.order.checking') : t('adminInvoices.order.create')}
        </EntButton>
      )}

      {issuing ? (
        <IssueInvoiceDialog
          order={order}
          onClose={() => setIssuing(false)}
          onIssued={(invoice) => {
            setIssuing(false);
            setKnown({ phase: 'has', invoice });
            setViewing(true);
          }}
        />
      ) : null}
      {viewing && known.phase === 'has' ? (
        <InvoiceView invoice={known.invoice} fmt={fmt} currency={restaurant.currency} onClose={() => setViewing(false)} onChange={(invoice) => setKnown({ phase: 'has', invoice })} />
      ) : null}
    </>
  );
}
