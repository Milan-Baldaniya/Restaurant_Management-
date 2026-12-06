import type { CSSProperties } from 'react';
import { EDITOR, GUEST, KITCHEN, ORDERS, POS, SCREENS_SAMPLE, type OrderRow, type OrderStatusWord, type Ticket } from './screensCopy';
import styles from './screens.module.css';

// The five screens of the "Screens" section, drawn as paper-and-ink DOM (design-system-site.md section 7 and design-site.md): warm sand frame, paper cards, 1 px hairlines,
// 2 px ink strokes on the controls, radii 14 / 20 / 26, Onest with tabular numerals. Never a screenshot, never the product's Material 3 look, no device chrome.
// They are server components and PURE ILLUSTRATIONS: nothing in them is a button, link or input (no tab stop, nothing to press), so a drawn "Add" or switch is a
// <span>. Every word and every number is real DOM text in the order a reader meets it (graphic-language GL1: words stay DOM). Each row carries its meaning in text,
// never in colour alone: the veg marker is a square with a dot AND the words "Veg" (visually hidden) in the row's accessible name; a switch's state is the word
// "Available" or "Sold out"; a status is its word; the highlighted order or ticket also has a thicker ink ring.
//
// Two hooks for the tab shell (ScreenTabs.tsx) that draws the callout line: `data-callout-target` (what the line points at) and the `reveal` class with `--n` (the rows
// that stagger in, 60 ms apart). The shell puts every frame on the plate's well: the guest phone (300 px) is centred there, and the four wide frames FILL it (their grids
// stretch to the well's height; screens.module.css says how each one uses the room). Nothing here moves by itself.

const at = (n: number): CSSProperties => ({ '--n': n }) as CSSProperties;
const frameLabel = (title: string) => `${title}: ${SCREENS_SAMPLE}`;

// Drawn strokes for the POS counter (a 16 x 16 box, the same 2 px ink line as the quantity steppers). Paths start with a capital on purpose (icons:check).
const GLYPH = {
  minus: 'M3 8h10',
  plus: 'M3 8h10M8 3v10',
  magnifier: 'M7 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10 10l3.5 3.5',
  printer: 'M4.5 6V2.5h7V6M4.5 11.5h-2v-5h11v5h-2M4.5 9h7v4.5h-7z',
  bubble: 'M2.5 13.5l.9-3A5.5 5.5 0 1 1 5.6 12.6z',
} as const;

/** A small square with a dot, plus the words "Veg" for the accessible name (never colour alone). */
function VegMark() {
  return (
    <>
      <span className={styles.sr}>{GUEST.veg}. </span>
      <span className={styles.veg} aria-hidden="true" />
    </>
  );
}

/** "Rs" as a small label, the number as a tabular numeral. */
function Price({ n }: { n: number }) {
  return (
    <span className={styles.price}>
      <span className={styles.rs}>Rs</span> <span className={styles.num}>{n}</span>
    </span>
  );
}

function Stroke({ d }: { d: string }) {
  return (
    <svg className={styles.glyph} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

// ---- 1. Guest ka phone ------------------------------------------------------------------------------------------------------------------------------------------

export function GuestFrame({ title }: { title: string }) {
  let row = 0;
  return (
    <div className={`${styles.frame} ${styles.guest}`} role="group" aria-label={frameLabel(title)}>
      <div className={styles.gHead}>
        <span className={styles.gName}>{GUEST.restaurant}</span>
        <span className={styles.pill}>{GUEST.table}</span>
      </div>
      <ul className={styles.gChips}>
        {GUEST.categories.map((name, index) => (
          <li key={name} className={`${styles.cat} ${index === 0 ? styles.catOn : ''}`}>
            {index === 0 ? <span className={styles.sr}>{GUEST.selected}: </span> : null}
            {name}
          </li>
        ))}
      </ul>
      <div className={styles.gBody}>
        {GUEST.sections.map((section) => (
          <div key={section.title} className={styles.gSection}>
            <p className={styles.gSectionTitle}>{section.title}</p>
            <ul className={styles.gList}>
              {section.dishes.map(({ dish, qty, offer }) => (
                <li key={dish.name} className={`${styles.gRow} ${styles.reveal}`} style={at(row++)}>
                  <VegMark />
                  <div className={styles.gText}>
                    <span className={styles.gDish}>{dish.name}</span>
                    <span className={styles.gMeta}>
                      <Price n={dish.price} />
                      {offer ? <span className={styles.tag}>{GUEST.offer}</span> : null}
                    </span>
                  </div>
                  {qty > 0 ? (
                    <span className={styles.qty}>
                      <span className={styles.sr}>{GUEST.inOrder}: </span>
                      <Stroke d="M3 8h10" />
                      <span className={styles.qtyN}>{qty}</span>
                      <Stroke d="M3 8h10M8 3v10" />
                    </span>
                  ) : (
                    <span className={styles.add}>{GUEST.add}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className={styles.cart} data-callout-target="">
        <span className={styles.cartText}>
          <span className={styles.cartCount}>{GUEST.cartCount}</span>
          <Price n={GUEST.cartTotal} />
        </span>
        <span className={styles.cartBtn}>{GUEST.viewCart}</span>
      </div>
    </div>
  );
}

// ---- 2. Menu editor ---------------------------------------------------------------------------------------------------------------------------------------------

export function EditorFrame({ title }: { title: string }) {
  return (
    <div className={`${styles.frame} ${styles.editor}`} role="group" aria-label={frameLabel(title)}>
      <div className={styles.eCats}>
        <p className={styles.paneLabel}>{EDITOR.categoriesTitle}</p>
        <ul className={styles.eCatList}>
          {EDITOR.categories.map((category) => {
            const on = category.name === EDITOR.selectedCategory;
            return (
              <li key={category.name} className={`${styles.eCat} ${on ? styles.eCatOn : ''}`}>
                <span className={styles.eCatName}>
                  {on ? <span className={styles.sr}>{GUEST.selected}: </span> : null}
                  {category.name}
                </span>
                <span className={styles.eCatCount}>{category.count}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className={styles.ePane}>
        <div className={styles.ePaneHead}>
          <p className={styles.paneLabel}>{EDITOR.selectedCategory}</p>
          <span className={styles.btn}>{EDITOR.addDish}</span>
        </div>
        <p className={styles.eCols} aria-hidden="true">
          <span>{EDITOR.colDish}</span>
          <span>{EDITOR.colPrice}</span>
          <span>{EDITOR.colAvailable}</span>
        </p>
        <ul className={styles.eList}>
          {EDITOR.rows.map(({ dish, available }, index) => (
            <li key={dish.name} className={`${styles.eRow} ${styles.reveal}`} style={at(index)}>
              <VegMark />
              <div className={styles.eText}>
                <span className={styles.gDish}>{dish.name}</span>
                {available ? null : <span className={styles.soldOut}>{EDITOR.soldOut}</span>}
              </div>
              <span className={styles.field}>
                <span className={styles.sr}>{EDITOR.colPrice} </span>
                <span className={styles.rs}>Rs</span>
                <span className={styles.num}>{dish.price}</span>
              </span>
              <span className={styles.sw} data-callout-target={available ? undefined : ''}>
                <span className={`${styles.swTrack} ${available ? styles.swOn : ''}`} aria-hidden="true" />
                <span className={styles.sr}>{available ? EDITOR.colAvailable : EDITOR.soldOut}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---- 3. Orders --------------------------------------------------------------------------------------------------------------------------------------------------

const STATUS_CLASS: Readonly<Record<OrderStatusWord, string>> = {
  Placed: styles.stPlaced,
  Accepted: styles.stAccepted,
  Preparing: styles.stPreparing,
  Ready: styles.stReady,
  Served: styles.stServed,
};

function OrderLine({ row, n }: { row: OrderRow; n: number }) {
  return (
    <li className={`${styles.oRow} ${row.highlighted ? styles.hl : ''} ${styles.reveal}`} style={at(n)}>
      <div className={styles.oMain}>
        <span className={styles.oTable}>{row.table}</span>
        <span className={styles.oItems}>
          <span className={styles.sr}>{row.count}. </span>
          {row.itemsText}
        </span>
      </div>
      <div className={styles.oSide}>
        <span className={`${styles.status} ${STATUS_CLASS[row.status]}`} data-callout-target={row.highlighted ? '' : undefined}>
          {row.status}
        </span>
        <span className={styles.oTime}>{row.time}</span>
      </div>
    </li>
  );
}

export function OrdersFrame({ title }: { title: string }) {
  return (
    <div className={`${styles.frame} ${styles.orders}`} role="group" aria-label={frameLabel(title)}>
      <div className={styles.oHead}>
        <p className={styles.paneLabel}>{ORDERS.title}</p>
        <span className={styles.oMeta}>
          <span className={styles.pill}>{ORDERS.range}</span>
          <span>{ORDERS.summary}</span>
        </span>
      </div>
      <ul className={styles.oList}>
        {ORDERS.rows.map((row, index) => (
          <OrderLine key={row.table} row={row} n={index} />
        ))}
      </ul>
    </div>
  );
}

// ---- 4. Kitchen screen ------------------------------------------------------------------------------------------------------------------------------------------

function TicketCard({ ticket, n }: { ticket: Ticket; n: number }) {
  return (
    <li className={`${styles.ticket} ${ticket.highlighted ? styles.ticketHl : ''} ${styles.reveal}`} style={at(n)} data-callout-target={ticket.highlighted ? '' : undefined}>
      <div className={styles.tHead}>
        <span className={styles.tTable}>
          {ticket.highlighted ? <span className={styles.sr}>{KITCHEN.highlight}: </span> : null}
          {ticket.table}
        </span>
        <span className={styles.tTimer}>
          <span className={styles.sr}>{KITCHEN.elapsed} </span>
          {ticket.timer}
        </span>
      </div>
      <ul className={styles.tLines}>
        {ticket.lines.map((line) => (
          <li key={line.name}>
            <span className={styles.qn}>{line.qty}</span> {line.name}
          </li>
        ))}
      </ul>
    </li>
  );
}

export function KitchenFrame({ title }: { title: string }) {
  let n = 0;
  return (
    <div className={`${styles.frame} ${styles.kitchen}`} role="group" aria-label={frameLabel(title)}>
      <div className={styles.kHead}>
        <p className={styles.paneLabel}>{KITCHEN.title}</p>
        <span className={styles.live}>{KITCHEN.live}</span>
      </div>
      <div className={styles.kCols}>
        {KITCHEN.columns.map((column) => (
          <div key={column.label} className={styles.kCol}>
            <p className={styles.colLabel}>{column.label}</p>
            <ul className={styles.kTickets}>
              {column.tickets.map((ticket) => (
                <TicketCard key={ticket.table} ticket={ticket} n={n++} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- 5. POS counter ---------------------------------------------------------------------------------------------------------------------------------------------
// The staff's counter screen (D-34): the table switcher across the top; on the left the dish pane (a search field, the category pills, the dish tiles, each tile with the
// count already on the bill); on the right the running bill for Table 7 (lines with quantity steppers, subtotal, CGST, SGST, total with the "GST compliant" chip) and the
// three actions, "Bill banao" being what the callout line points at. All drawn: the actions are <span>s, never buttons. No brand green here (the WhatsApp action is ink
// with a small ink bubble); orange only on the selected table and the selected category, as everywhere else on this plate.

export function PosFrame({ title }: { title: string }) {
  return (
    <div className={`${styles.frame} ${styles.pos}`} role="group" aria-label={frameLabel(title)}>
      <ul className={styles.pTables} aria-label={POS.tablesLabel}>
        {POS.tables.map((table) => {
          const on = table === POS.selectedTable;
          return (
            <li key={table} className={`${styles.cat} ${on ? styles.catOn : ''}`}>
              {on ? <span className={styles.sr}>{GUEST.selected}: </span> : null}
              {table}
            </li>
          );
        })}
      </ul>

      <div className={styles.pBody}>
        <div className={styles.pMenu}>
          <span className={styles.pSearch}>
            <Stroke d={GLYPH.magnifier} />
            {POS.search}
          </span>
          <ul className={styles.pCats}>
            {POS.categories.map((name) => {
              const on = name === POS.selectedCategory;
              return (
                <li key={name} className={`${styles.cat} ${on ? styles.catOn : ''}`}>
                  {on ? <span className={styles.sr}>{GUEST.selected}: </span> : null}
                  {name}
                </li>
              );
            })}
          </ul>
          <ul className={styles.pGrid}>
            {POS.tiles.map(({ dish, qty }, index) => (
              <li key={dish.name} className={`${styles.pTile} ${qty > 0 ? styles.hl : ''} ${styles.reveal}`} style={at(index)}>
                <span className={styles.pTileTop}>
                  <VegMark />
                  {qty > 0 ? (
                    <span className={styles.pBadge}>
                      <span className={styles.sr}>{POS.inBill}: </span>
                      {qty}
                    </span>
                  ) : null}
                </span>
                <span className={styles.pTileText}>
                  <span className={styles.gDish}>{dish.name}</span>
                  <Price n={dish.price} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.pBill}>
          <div className={styles.pBillHead}>
            <p className={styles.paneLabel}>{POS.billTitle}</p>
            <span className={styles.pMeta}>{POS.itemCount}</span>
          </div>
          <ul className={styles.pLines}>
            {POS.lines.map(({ dish, qty }, index) => (
              <li key={dish.name} className={`${styles.pLine} ${styles.reveal}`} style={at(index)}>
                <span className={styles.gDish}>{dish.name}</span>
                <span className={styles.pStep}>
                  <span className={styles.sr}>{POS.qtyLabel}: </span>
                  <Stroke d={GLYPH.minus} />
                  <span className={styles.qtyN}>{qty}</span>
                  <Stroke d={GLYPH.plus} />
                </span>
                <Price n={dish.price * qty} />
              </li>
            ))}
          </ul>
          <dl className={styles.pSums}>
            <div className={styles.pSum}>
              <dt>{POS.subtotalLabel}</dt>
              <dd>
                <Price n={POS.subtotal} />
              </dd>
            </div>
            {POS.taxes.map((tax) => (
              <div key={tax.label} className={styles.pSum}>
                <dt>{tax.label}</dt>
                <dd>
                  <Price n={tax.amount} />
                </dd>
              </div>
            ))}
            <div className={styles.pTotal}>
              <dt>
                {POS.totalLabel}
                <span className={styles.tag}>{POS.gst}</span>
              </dt>
              <dd>
                <Price n={POS.total} />
              </dd>
            </div>
          </dl>
          <div className={styles.pActions}>
            <span className={styles.pPrimary} data-callout-target="">
              {POS.makeBill}
            </span>
            <span className={`${styles.btn} ${styles.pAct}`}>
              <Stroke d={GLYPH.printer} />
              {POS.print}
            </span>
            <span className={`${styles.btn} ${styles.pAct}`}>
              <Stroke d={GLYPH.bubble} />
              {POS.whatsapp}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
