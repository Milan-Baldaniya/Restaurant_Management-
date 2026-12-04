import { ImageResponse } from 'next/og';
import en from '@/components/landing/copy/en';
import { generateTheme } from '@/design-system/theme/hct';
import { BRAND_SEED } from '@/design-system/theme/seed-presets';

// The card WhatsApp, Slack and search results show when the home page's link is shared. Its colours are the brand scheme's own
// (the same roles the page uses), so it can never drift from the site. Latin letters only: the renderer has no Indic font.
export const alt = en.meta.title;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  const c = generateTheme({ brandPrimaryHex: BRAND_SEED }).light.hex;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: c['surface'], padding: 56 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            borderRadius: 48,
            background: c['primary-container'],
            color: c['on-primary-container'],
            padding: 64,
          }}
        >
          <div style={{ display: 'flex', fontSize: 44, fontWeight: 500 }}>Restonu</div>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 78, lineHeight: 1.1 }}>
            <div style={{ display: 'flex' }}>One QR on every table.</div>
            <div style={{ display: 'flex' }}>Your whole restaurant behind it</div>
          </div>
          <div style={{ display: 'flex', fontSize: 34 }}>{en.hero.eyebrow}</div>
        </div>
      </div>
    ),
    size,
  );
}
