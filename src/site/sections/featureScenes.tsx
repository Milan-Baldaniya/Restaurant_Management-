import type { CSSProperties, ReactElement } from 'react';
import { SCENE_SAMPLE, type FeatureId } from './featuresCopy';
import { QrPattern } from './QrPattern';
import s from './featureScenes.module.css';

// The eight micro-scenes of the Features bento (docs/website/design/design-system-site.md, graphic-language-2026-12.md): small pictures drawn from the
// product's own objects and UI states, in DOM and inline SVG (2 px ink strokes, round caps, a 24 px grid for the icons), never a mockup, a phone silhouette,
// a receipt, a ledger or a mascot. SERVER components with no hooks: the end state is simply the markup plus the stylesheet. The card (FeatureCard.tsx) arms
// a scene by writing `data-state="armed"` on the scene box, plays it with `data-state="play"` when 60 % of the card is on screen and again on hover or tap;
// featureScenes.module.css holds the start state of every moving part (armed) and its animation (play). Without a script, in Halka mode and under reduced
// motion nothing is armed, so every scene stays in the end state it is drawn in here. All of it is `aria-hidden` (the card's title and line say the same
// in words); the numbers and dish names are sample content.

const delay = (index: number) => ({ '--k': index }) as CSSProperties;

const [PANEER, DAL, DOSA] = SCENE_SAMPLE.dishes;

/** 1. QR menu: the QR is scanned (a line sweeps down it) and the guest's menu opens beside it. */
function QrScene() {
  return (
    <div className={s.qr}>
      <div className={`${s.obj} ${s.qrTile}`}>
        <QrPattern seed={3} className={s.qrCode} />
        <span className={s.beam} />
      </div>
      <div className={`${s.obj} ${s.qrPanel}`}>
        <span className={s.qrHead}>{SCENE_SAMPLE.menu}</span>
        {[PANEER, DAL, DOSA].map((dish, index) => (
          <span key={dish.name} className={s.qrRow} style={delay(index)}>
            <span>{dish.name}</span>
            <span>{dish.price}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** 2. Rate badliye: the price field goes 180 to 200 (the old number struck), an arrow draws, the guest's row updates. */
function RateScene() {
  return (
    <div className={s.rate}>
      <div className={s.rateEditor}>
        <span className={s.rateLabel}>{SCENE_SAMPLE.rate}</span>
        <div className={`${s.obj} ${s.rateField}`}>
          <span className={s.rateOld}>{PANEER.price}</span>
          <span className={s.rateNew}>{PANEER.newPrice}</span>
        </div>
      </div>
      <svg className={s.rateArrow} viewBox="0 0 32 16" aria-hidden="true" focusable="false">
        <path d="M2 8H28M22 2L28 8L22 14" pathLength={1} />
      </svg>
      <div className={`${s.obj} ${s.rateGuest}`}>
        <span>{PANEER.name}</span>
        <span className={s.ratePrice}>
          <span className={`${s.rateOld} ${s.rateOldGuest}`}>{PANEER.price}</span>
          <span className={s.rateNewGuest}>{PANEER.newPrice}</span>
        </span>
      </div>
    </div>
  );
}

/** 3. Offers: an offer tag slides onto a dish row. */
function OffersScene() {
  return (
    <div className={s.offers}>
      <div className={`${s.obj} ${s.offerRow}`}>
        <span>{PANEER.name}</span>
        <span>{PANEER.price}</span>
        <span className={s.offerTag}>{SCENE_SAMPLE.offer}</span>
      </div>
      <div className={`${s.obj} ${s.offerRow}`}>
        <span>{DAL.name}</span>
        <span>{DAL.price}</span>
      </div>
    </div>
  );
}

const TENTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const LIFTED_TENT = 7;

/** 4. Table ke QR: a row of table tents numbered 1 to 8; tent 7 lifts and shows a QR. */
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
                {lifted ? <QrPattern seed={7} className={s.tentQr} /> : null}
                <span className={s.tentNumber}>{number}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 5. Order aur kitchen screen: the guest sends the cart, a ticket slides into the kitchen screen's column and pushes the older ones down. */
function OrdersScene() {
  return (
    <div className={s.orders}>
      <div className={`${s.obj} ${s.cart}`}>
        {SCENE_SAMPLE.cart.map((row) => (
          <span key={row}>{row}</span>
        ))}
        <span className={s.cartButton}>{SCENE_SAMPLE.send}</span>
      </div>
      <div className={s.screenWrap}>
        <div className={s.screen}>
          <span className={s.screenLabel}>{SCENE_SAMPLE.kitchen}</span>
          <div className={s.queue}>
            <span className={s.queued} />
            <span className={s.queued} />
          </div>
        </div>
        <div className={s.ticket}>
          <span className={s.ticketTable}>{SCENE_SAMPLE.table}</span>
          <span>{SCENE_SAMPLE.ticket}</span>
        </div>
      </div>
    </div>
  );
}

/** A tiny check mark on the 24 px grid (2 px stroke, round). */
function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 12.5L10 17.5L19 7" />
    </svg>
  );
}

const STEPS = [1, 2, 3, 4, 5] as const;

/** 6. Call waiter aur status: a bell pings twice, then a five-block stepper lights block by block (the last block stays current). */
function WaiterScene() {
  return (
    <div className={s.waiter}>
      <div className={s.bellBox}>
        <span className={s.ring} />
        <span className={`${s.ring} ${s.ringLate}`} />
        <svg className={s.bell} viewBox="0 0 44 40" aria-hidden="true" focusable="false">
          <path d="M20 8V5M17 5H23" />
          <path d="M9 28a11 11 0 0 1 22 0" />
          <rect x="5" y="28" width="30" height="6" rx="2" />
        </svg>
      </div>
      <div className={s.steps}>
        {STEPS.map((step) => {
          const current = step === STEPS.length;
          return (
            <span key={step} className={`${s.block} ${current ? s.blockCurrent : s.blockDone}`} style={delay(step - 1)}>
              <span className={s.blockNumber}>{step}</span>
              {current ? null : <CheckIcon className={s.blockCheck} />}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** 7. Staff login: three role chips come in and the lock closes. */
function StaffScene() {
  return (
    <div className={s.staff}>
      <svg className={s.lock} viewBox="0 0 44 44" aria-hidden="true" focusable="false">
        <g className={s.shackle}>
          <path d="M14 20V14a8 8 0 0 1 16 0v6" />
        </g>
        <rect className={s.lockBody} x="8" y="20" width="28" height="20" rx="5" />
        <circle cx="22" cy="29" r="2.5" />
        <path d="M22 31.5V35" />
      </svg>
      <div className={s.roles}>
        {SCENE_SAMPLE.roles.map((role, index) => (
          <span key={role} className={`${s.obj} ${s.role}`} style={delay(index)}>
            {role}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 8. Guest ki bhasha: the language chips cycle (the last one, English, stays); the word "Menu" does not change, the text lines under it do. */
function LanguageScene() {
  const [hindi, gujarati, english] = SCENE_SAMPLE.languages;
  return (
    <div className={s.language}>
      <div className={s.langChips}>
        <span className={`${s.obj} ${s.langChip} ${s.langHindi}`}>{hindi}</span>
        <span className={`${s.obj} ${s.langChip} ${s.langGujarati}`}>{gujarati}</span>
        <span className={`${s.obj} ${s.langChip} ${s.langEnglish}`}>{english}</span>
      </div>
      <div className={`${s.obj} ${s.langPanel}`}>
        <span className={s.langMenu}>{SCENE_SAMPLE.menu}</span>
        <span className={`${s.langBar} ${s.langBarA}`} />
        <span className={`${s.langBar} ${s.langBarB}`} />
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
  staff: StaffScene,
  language: LanguageScene,
};
