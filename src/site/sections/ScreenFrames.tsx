import type { CSSProperties } from 'react';
import { EDITOR, GUEST, KITCHEN, ORDERS, SCREENS_SAMPLE, type OrderRow, type OrderStatusWord, type Ticket } from './screensCopy';
import styles from './screens.module.css';

// The four screens of the "Screens" section, drawn as paper-and-ink DOM (design-system-site.md section 7 and design-site.md): warm sand frame, paper cards, 1 px hairlines,
// 2 px ink strokes on the controls, radii 14 / 20 / 26, Onest with tabular numerals. Never a screenshot, never the product's Material 3 look, no device chrome.
// They are server components and PURE ILLUSTRATIONS: nothing in them is a button, link or input (no tab stop, nothing to press), so a drawn "Add" or switch is a
// <span>. Every word and every number is real DOM text in the order a reader meets it (graphic-language GL1: words stay DOM). Each row carries its meaning in text,
// never in colour alone: the veg marker is a square with a dot AND the words "Veg" (visually hidden) in the row's accessible name; a switch's state is the word
// "Available" or "Sold out"; a status is its word; the highlighted order or ticket also has a thicker ink ring.
//
// Two hooks for the tab shell (ScreenTabs.tsx) that draws the callout line: `data-callout-target` (what the line points at) and the `reveal` class with `--n` (the rows
// that stagger in, 60 ms apart). The shell puts every frame on the plate's well: the guest phone (300 px) is centred there, and the three wide frames FILL it (their grids
// stretch to the well's height; screens.module.css says how each one uses the room). Nothing here moves by itself.

const at = (n: number): CSSProperties => ({ '--n': n }) as CSSProperties;
const frameLabel = (title: string) => `${title}: ${SCREENS_SAMPLE}`;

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
