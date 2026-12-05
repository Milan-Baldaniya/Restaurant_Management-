import type { CSSProperties, ReactElement } from 'react';
import { SCENE_SAMPLE, type FeatureId } from './featuresCopy';
import { QrPattern } from './QrPattern';
import s from './featureScenes.module.css';

// The nine micro-scenes of the Features bento (docs/website/design/design-system-site.md, graphic-language-2026-12.md): small pictures drawn from the
// product's own objects and UI states, in DOM and inline SVG (2 px ink strokes, round caps, paper objects), never a mockup of a device brand, a thermal receipt, a
// ledger or a mascot. SERVER components with no hooks: the end state is simply the markup plus the stylesheet. The card (FeatureCard.tsx) arms a scene by
// writing `data-state="armed"` on the scene box, plays it with `data-state="play"` when 60 % of the card is on screen and again on hover or tap;
// featureScenes.module.css holds the start state of every moving part (armed) and its animation (play). Without a script, in Halka mode and under reduced
// motion nothing is armed, so every scene stays in the end state it is drawn in here. All of it is `aria-hidden` (the card's title and line say the same
// in words); the numbers, dish names and the offer code are sample content.
//
// Every scene is a fixed-size STAGE (168 px wide, the orders and the phone-width QR scene 240 px) and the card scales it with `zoom` (features.module.css), so
// the drawing never reflows. A scene sits on a card that is sand, paper, a tint, ink or saffron (and changes colour on hover), so it follows one rule: the
// OBJECTS are paper with an ink border and ink text on every card; the FREE strokes (the scan frame, the bell, the arrows, the table line) use currentColor, which the
// card turns to paper on a dark surface; nothing free is filled with ink.

const k = (index: number) => ({ '--k': index }) as CSSProperties;

const [PANEER, DAL, DOSA] = SCENE_SAMPLE.dishes;
const OFFER = SCENE_SAMPLE.offer;
const BILL = SCENE_SAMPLE.bill;

/** A tiny check mark on the 24 px grid (2 px stroke, round). */
function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 12.5L10 17.5L19 7" />
    </svg>
  );
}

/** 1. QR menu: a scan frame closes round the QR, a beam sweeps it, a tick lands, and the guest's menu (a phone) opens beside it (under it on the tall card). */
function QrScene() {
  return (
    <div className={s.qr}>
      <div className={s.qrScan}>
        <span className={`${s.corner} ${s.cornerTl}`} />
        <span className={`${s.corner} ${s.cornerTr}`} />
        <span className={`${s.corner} ${s.cornerBl}`} />
        <span className={`${s.corner} ${s.cornerBr}`} />
        <div className={`${s.obj} ${s.qrTile}`}>
          <QrPattern seed={3} className={s.qrCode} />
          <span className={s.beam} />
        </div>
        <span className={s.scanOk}>
          <CheckIcon className={s.scanOkIcon} />
        </span>
      </div>
      <div className={`${s.obj} ${s.qrPhone}`}>
        <span className={s.qrNotch} />
        <span className={s.qrHead}>{SCENE_SAMPLE.menu}</span>
        <span className={s.qrCats}>
          <span className={s.qrCatOn}>{SCENE_SAMPLE.categories[0]}</span>
          <span className={s.qrCat}>{SCENE_SAMPLE.categories[1]}</span>
        </span>
        {[PANEER, DAL, DOSA].map((dish, index) => (
          <span key={dish.name} className={s.qrRow} style={k(index)}>
            <span>{dish.name}</span>
            <span>{dish.price}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** 2. Rate badliye: the price field goes 180 to 200 (the old number struck), an arrow draws, the guest's row updates (and flashes); another row stays as it was. */
function RateScene() {
  return (
    <div className={s.rate}>
      <div className={`${s.obj} ${s.rateEditor}`}>
        <span className={s.rateLabel}>{SCENE_SAMPLE.rate}</span>
        <span className={s.rateNums}>
          <span className={s.rateOld}>{PANEER.price}</span>
          <span className={s.rateNew}>{PANEER.newPrice}</span>
        </span>
      </div>
      <svg className={s.rateArrow} viewBox="0 0 16 24" aria-hidden="true" focusable="false">
        <path d="M8 2V20M3 15L8 20L13 15" pathLength={1} />
      </svg>
      <div className={s.rateGuestWrap}>
        <div className={`${s.obj} ${s.rateGuest} ${s.rateChanged}`}>
          <span>{PANEER.name}</span>
          <span className={s.ratePrice}>
            <span className={`${s.rateOld} ${s.rateOldGuest}`}>{PANEER.price}</span>
            <span className={s.rateNewGuest}>{PANEER.newPrice}</span>
          </span>
        </div>
        <span className={s.rateDashes}>
          <span />
          <span />
          <span />
        </span>
      </div>
      <div className={`${s.obj} ${s.rateGuest}`}>
        <span>{DAL.name}</span>
        <span className={s.ratePrice}>{DAL.price}</span>
      </div>
    </div>
  );
}

/** 3. Offers: a code stamps onto the offer banner (a title, a percent and the code the guest types in the cart), then the cart shows the discount line. */
function OffersScene() {
  return (
    <div className={s.offers}>
      <div className={`${s.obj} ${s.offerBanner}`}>
        <span className={s.offerTitle}>{OFFER.title}</span>
        <span className={s.offerLine}>
          <span className={s.offerPercent}>{OFFER.percent}</span>
          <span className={s.offerCode}>{OFFER.code}</span>
        </span>
      </div>
      <div className={`${s.obj} ${s.offerCart}`}>
        <span className={s.offerRow}>
          <span>{OFFER.subtotalLabel}</span>
          <span>{OFFER.subtotal}</span>
        </span>
        <span className={`${s.offerRow} ${s.offerDiscount}`}>
          <span>{OFFER.discountLabel}</span>
          <span>{OFFER.discount}</span>
        </span>
      </div>
    </div>
  );
}

const TENTS = [5, 6, 7, 8, 9] as const;
const LIFTED_TENT = 7;

/** 4. Table ke QR: a row of table tents; tent 7 lifts, its QR flashes and a "Table 7" label points at it. */
function TablesScene() {
  return (
    <div className={s.tables}>
      <div className={s.tentRow}>
        {TENTS.map((number) => {
          const lifted = number === LIFTED_TENT;
          return (
            <div key={number} className={`${s.tent} ${lifted ? s.tentLifted : ''}`}>
              <div className={`${s.obj} ${s.tentCard}`}>
                <span className={`${s.tentLines} ${lifted ? s.tentLinesLifted : ''}`}>
                  <span />
                  <span />
                </span>
                {lifted ? (
                  <span className={s.tentQrBox}>
                    <QrPattern seed={7} className={s.tentQr} />
                  </span>
                ) : null}
                <span className={s.tentNumber}>{number}</span>
              </div>
              {lifted ? (
                <>
                  <span className={`${s.obj} ${s.tentLabel}`}>{SCENE_SAMPLE.table}</span>
                  <span className={s.sparks}>
                    <span />
                    <span />
                    <span />
                  </span>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 5. Order aur kitchen screen: the guest sends the cart, a dashed path draws, a ticket flies along it into the kitchen screen's column and pushes the older ones down. */
function OrdersScene() {
  return (
    <div className={s.orders}>
      <div className={`${s.obj} ${s.cart}`}>
        {SCENE_SAMPLE.cart.map((row) => (
          <span key={row}>{row}</span>
        ))}
        <span className={s.cartButton}>{SCENE_SAMPLE.send}</span>
      </div>
      <svg className={s.flight} viewBox="0 0 44 100" aria-hidden="true" focusable="false">
        <path className={s.flightArc} d="M2 86C2 40 24 20 38 50" />
        <path className={s.flightHead} d="M38.7 42L38 50L31.4 45.4" />
      </svg>
      <div className={s.screenWrap}>
        <div className={s.screen}>
          <span className={s.screenLabel}>{SCENE_SAMPLE.kitchen}</span>
          <div className={s.queue}>
            <span className={s.queued} />
            <span className={s.queued} />
          </div>
        </div>
        <div className={s.ticketX}>
          <div className={s.ticketY}>
            <div className={s.ticket}>
              <span className={s.ticketHead}>
                <span className={s.ticketTable}>{SCENE_SAMPLE.table}</span>
                <span className={s.newDot} />
              </span>
              {SCENE_SAMPLE.ticket.map((row) => (
                <span key={row}>{row}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const STEPS = [1, 2, 3, 4, 5] as const;

/** 6. Call waiter aur status: a bell dings (arcs, rings, a "Table 7" tag), then a five-block stepper lights block by block with the status word changing under it. */
function WaiterScene() {
  const words = SCENE_SAMPLE.steps;
  return (
    <div className={s.waiter}>
      <div className={s.bellRow}>
        <div className={s.bellBox}>
          <span className={s.ring} />
          <span className={`${s.ring} ${s.ringLate}`} />
          <svg className={s.bell} viewBox="0 0 60 44" aria-hidden="true" focusable="false">
            <path d="M28 10V7M25 7H31" />
            <path d="M17 30a11 11 0 0 1 22 0" />
            <rect x="13" y="30" width="30" height="6" rx="2" />
            <circle cx="28" cy="40" r="2" />
          </svg>
          <svg className={s.dings} viewBox="0 0 60 44" aria-hidden="true" focusable="false">
            <path d="M9 20Q5 26 9 32M3 17Q-3 26 3 35" />
            <path d="M51 20Q55 26 51 32M57 17Q63 26 57 35" />
          </svg>
        </div>
        <span className={`${s.obj} ${s.callTag}`}>{SCENE_SAMPLE.table}</span>
      </div>
      <div className={s.steps}>
        {STEPS.map((step) => {
          const current = step === STEPS.length;
          return (
            <span key={step} className={`${s.block} ${current ? s.blockCurrent : s.blockDone}`} style={k(step - 1)}>
              <span className={s.blockNumber}>{step}</span>
              {current ? null : <CheckIcon className={s.blockCheck} />}
            </span>
          );
        })}
      </div>
      <div className={s.stepWords}>
        {words.map((word, index) => (
          <span key={word} className={`${s.stepWord} ${index === words.length - 1 ? s.stepWordLast : ''}`} style={k(index)}>
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 7. Bill aur GST invoice: a tax invoice slip is written line by line (items, subtotal, CGST, SGST, total, payment), a "Bill ready" stamp lands, then the Print pill presses. */
function BillScene() {
  return (
    <div className={s.bill}>
      <div className={s.slipWrap}>
        <div className={`${s.obj} ${s.slip}`}>
          <span className={`${s.slipLine} ${s.slipTitle}`} style={k(0)}>
            {BILL.title}
          </span>
          <span className={`${s.slipLine} ${s.slipMuted}`} style={k(1)}>
            {BILL.order}
          </span>
          <span className={s.slipRule} />
          {BILL.lines.map((line, index) => (
            <span key={line.name} className={`${s.slipLine} ${s.slipRow}`} style={k(2 + index)}>
              <span>{line.name}</span>
              <span>{line.amount}</span>
            </span>
          ))}
          <span className={s.slipRule} />
          <span className={`${s.slipLine} ${s.slipRow}`} style={k(4)}>
            <span>{BILL.subtotal.label}</span>
            <span>{BILL.subtotal.amount}</span>
          </span>
          <span className={`${s.slipLine} ${s.slipRow}`} style={k(5)}>
            <span>{BILL.cgst.label}</span>
            <span>{BILL.cgst.amount}</span>
          </span>
          <span className={`${s.slipLine} ${s.slipRow}`} style={k(6)}>
            <span>{BILL.sgst.label}</span>
            <span>{BILL.sgst.amount}</span>
          </span>
          <span className={s.slipRule} />
          <span className={`${s.slipLine} ${s.slipRow} ${s.slipTotal}`} style={k(7)}>
            <span>{BILL.total.label}</span>
            <span>{BILL.total.amount}</span>
          </span>
          <span className={`${s.slipLine} ${s.slipRow} ${s.slipMuted}`} style={k(8)}>
            <span>{BILL.payment.label}</span>
            <span>{BILL.payment.value}</span>
          </span>
        </div>
        <span className={s.stamp}>{BILL.stamp}</span>
      </div>
      <div className={s.slipTools}>
        <span className={`${s.obj} ${s.seg}`}>
          <span className={s.segOn}>{BILL.paper[0]}</span>
          <span className={s.segOff}>{BILL.paper[1]}</span>
        </span>
        <span className={`${s.obj} ${s.printPill}`}>{BILL.print}</span>
      </div>
    </div>
  );
}

/** 8. Staff login: three role badges come in, each opens its own small screen (a chart, a list, a ticket), and the lock closes. */
function StaffScene() {
  return (
    <div className={s.staff}>
      <svg className={s.lock} viewBox="0 0 44 44" aria-hidden="true" focusable="false">
        <g className={s.shackle}>
          <path d="M14 20V14a8 8 0 0 1 16 0v6" />
        </g>
        <rect className={s.lockBody} x="8" y="20" width="28" height="20" rx="5" />
        <g className={s.keyhole}>
          <circle cx="22" cy="29" r="2.5" />
          <path d="M22 31.5V35" />
        </g>
      </svg>
      <div className={s.roles}>
        {SCENE_SAMPLE.roles.map((role, index) => (
          <div key={role} className={s.roleRow} style={k(index)}>
            <span className={`${s.obj} ${s.role}`}>{role}</span>
            <span className={s.link} />
            <span className={`${s.obj} ${s.mini}`}>
              {index === 0 ? (
                <span className={s.miniBars}>
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
              ) : null}
              {index === 1 ? (
                <span className={s.miniList}>
                  <span />
                  <span />
                  <span />
                </span>
              ) : null}
              {index === 2 ? (
                <span className={s.miniTicket}>
                  <span />
                  <span />
                  <span className={s.miniDot} />
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 9. Guest ki bhasha: the language chips cycle (English stays), and the menu's helper words (Add, View cart) are written again in place in each language; dish names do not change. */
function LanguageScene() {
  const [english, hindi, gujarati] = SCENE_SAMPLE.languages;
  const { add, cart } = SCENE_SAMPLE.helpers;
  const [thali, dosa] = SCENE_SAMPLE.shortDishes;
  const helper = (words: readonly string[]) => (
    <span className={s.helper}>
      <span className={s.hEn}>{words[0]}</span>
      <span className={s.hHi}>{words[1]}</span>
      <span className={s.hGu}>{words[2]}</span>
    </span>
  );
  return (
    <div className={s.language}>
      <div className={s.langChips}>
        <span className={`${s.obj} ${s.langChip} ${s.langEnglish}`}>{english}</span>
        <span className={`${s.obj} ${s.langChip} ${s.langHindi}`}>{hindi}</span>
        <span className={`${s.obj} ${s.langChip} ${s.langGujarati}`}>{gujarati}</span>
      </div>
      <div className={`${s.obj} ${s.langPanel}`}>
        <span className={s.langRow}>
          <span>{thali}</span>
          <span className={s.langBtn}>{helper(add)}</span>
        </span>
        <span className={s.langRow}>
          <span>{dosa}</span>
          <span className={s.langBtn}>{helper(add)}</span>
        </span>
        <span className={s.langCart}>{helper(cart)}</span>
      </div>
    </div>
  );
}

export const FEATURE_SCENES: Record<FeatureId, () => ReactElement> = {
  qr: QrScene,
  rate: RateScene,
  offers: OffersScene,
  tables: TablesScene,
  orders: OrdersScene,
  waiter: WaiterScene,
  bill: BillScene,
  staff: StaffScene,
  language: LanguageScene,
};
