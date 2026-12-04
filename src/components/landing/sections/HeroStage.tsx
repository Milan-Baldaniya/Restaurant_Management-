'use client';

import * as React from 'react';
import { EntChip } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { KitchenTicket, type TicketLine } from '@/components/restaurant/KitchenTicket';
import { DEMO_MENU } from '@/lib/services/mock/demo-data';
import { useHaptics } from '@/lib/useHaptics';
import { useLandingCopy } from '../copy';
import { PhoneDemo, type DemoOrderLine } from '../demo/PhoneDemo';
import { useMotionTier } from '../motion/useMotionTier';
import { QrTent } from '../visuals/QrTent';
import styles from '../landing.module.css';

const SAMPLE = new Map(DEMO_MENU.flatMap((category) => category.items).map((item) => [item.id, item]));
const px44 = (theme: any) => theme.spacing(11);
/** The pointer tilts the phone by at most this many degrees (owner ruling: a few degrees, one object, never by itself). */
const TILT_X = 4;
const TILT_Y = 3;

/**
 * The first object of the page: a guest's phone that works, the QR card that stands on the table, and the kitchen's ticket. Tapping
 * "Place order" on the phone sets the guest's ticket down beside it, a moment later, with a short vibration where the phone can. The
 * phone is also the only thing that turns, and only by a few degrees, following a mouse; nothing moves by itself.
 */
export function HeroStage({ qr }: { qr: React.ReactNode }) {
  const { t, locale } = useLocale();
  const c = useLandingCopy();
  const tier = useMotionTier();
  const haptics = useHaptics();
  const { fire } = haptics;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef(0);
  const timer = React.useRef<number | undefined>(undefined);
  const counter = React.useRef(1025);
  const [placed, setPlaced] = React.useState<{ number: number; lines: DemoOrderLine[] } | null>(null);

  React.useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const onOrder = React.useCallback(
    (lines: DemoOrderLine[]) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        counter.current += 1;
        setPlaced({ number: counter.current, lines });
        fire('ticket');
      }, 450);
    },
    [fire],
  );

  const tilt = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage || tier !== 'full' || event.pointerType !== 'mouse') return;
    const box = stage.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width - 0.5) * 2;
    const y = ((event.clientY - box.top) / box.height - 0.5) * 2;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      stage.style.setProperty('--tx', `${(x * TILT_X).toFixed(2)}deg`);
      stage.style.setProperty('--ty', `${(-y * TILT_Y).toFixed(2)}deg`);
    });
  };
  const rest = () => {
    cancelAnimationFrame(frame.current);
    stageRef.current?.style.removeProperty('--tx');
    stageRef.current?.style.removeProperty('--ty');
  };

  const sample = (id: string, quantity: number): TicketLine => {
    const dish = SAMPLE.get(id);
    return { id, quantity, dietary: dish?.dietary ?? null, name: dish ? resolveLocalizedText(dish.name, locale) : id };
  };

  return (
    <div
      ref={stageRef}
      data-tier={tier}
      data-testid="hero-stage"
      onPointerMove={tilt}
      onPointerLeave={rest}
      className={`${styles.stage} gap-6 rounded-m3-xl bg-primary-container px-4 py-8 text-on-primary-container m3-medium:grid-flow-col m3-medium:justify-center m3-medium:gap-8 m3-medium:px-8`}
    >
      <PhoneDemo label={c.hero.phone} prev={c.hero.prev} next={c.hero.next} onOrder={onOrder} />

      <div className="flex w-full max-w-[260px] flex-col items-center gap-5 m3-medium:w-[210px] m3-medium:items-stretch">
        {placed ? (
          <KitchenTicket
            key={placed.number}
            className={styles.ticketIn}
            tableLabel={t('ticket.table', { n: 5 })}
            orderNumber={String(placed.number)}
            status="new"
            startSeconds={0}
            lines={placed.lines.map((line) => ({ id: line.id, quantity: line.quantity, dietary: 'veg', name: resolveLocalizedText(line.name, locale) }))}
          />
        ) : (
          <KitchenTicket
            tableLabel={t('ticket.table', { n: 5 })}
            orderNumber="1024"
            status="preparing"
            startSeconds={252}
            lines={[sample('paneer-tikka', 2), sample('chicken-tikka', 1), sample('butter-naan', 4)]}
            note={t('ticket.lessSpicy')}
          />
        )}
        <p className="m-0 text-m3-body-small">{t('hub.ticketCaption')}</p>

        <div className="hidden m3-medium:block">
          <QrTent qr={qr} table={t('ticket.table', { n: 5 })} hint={c.hero.tentHint} />
        </div>

        {haptics.available ? (
          <EntChip type="filter" label={c.hero.haptics} selected={haptics.enabled} onClick={() => {
              const next = !haptics.enabled;
              haptics.setEnabled(next);
              if (next) fire('tick'); // the tap that switches it on is also the permission to vibrate, so the visitor feels it at once
            }} data-testid="haptics-toggle" sx={{ minHeight: px44, height: px44 }} />
        ) : null}
      </div>
    </div>
  );
}
