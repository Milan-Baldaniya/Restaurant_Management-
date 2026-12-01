// Tier 1 specimens (legacy page lines 483-680). Extracted verbatim; no component library imports, no state.
// Block roots keep their own `gridColumn` so they span correctly inside the tier grid (see registry.tsx).
'use client';

export function Spec_1_1_Colors() {
  return (
    <div
      style={{
        gridColumn: '1 / -1',
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>1.1 M3 Semantic Color Palette</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
        {[
          { label: 'Primary', bg: 'var(--md-sys-color-primary)', text: 'var(--md-sys-color-on-primary)' },
          { label: 'Primary Container', bg: 'var(--md-sys-color-primary-container)', text: 'var(--md-sys-color-on-primary-container)' },
          { label: 'Secondary', bg: 'var(--md-sys-color-secondary)', text: 'var(--md-sys-color-on-secondary)' },
          { label: 'Secondary Container', bg: 'var(--md-sys-color-secondary-container)', text: 'var(--md-sys-color-on-secondary-container)' },
          { label: 'Tertiary', bg: 'var(--md-sys-color-tertiary)', text: 'var(--md-sys-color-on-tertiary)' },
          { label: 'Tertiary Container', bg: 'var(--md-sys-color-tertiary-container)', text: 'var(--md-sys-color-on-tertiary-container)' },
          { label: 'Error', bg: 'var(--md-sys-color-error)', text: 'var(--md-sys-color-on-error)' },
          { label: 'Error Container', bg: 'var(--md-sys-color-error-container)', text: 'var(--md-sys-color-on-error-container)' },
          { label: 'Surface', bg: 'var(--md-sys-color-surface)', text: 'var(--md-sys-color-on-surface)' },
          { label: 'Surface Container', bg: 'var(--md-sys-color-surface-container)', text: 'var(--md-sys-color-on-surface)' },
          { label: 'Surface Variant', bg: 'var(--md-sys-color-surface-variant)', text: 'var(--md-sys-color-on-surface-variant)' },
          { label: 'Outline', bg: 'var(--md-sys-color-outline)', text: 'var(--md-sys-color-surface)' },
        ].map((c) => (
          <div
            key={c.label}
            style={{
              backgroundColor: c.bg,
              color: c.text,
              padding: '16px 12px',
              borderRadius: 12,
              border: '1px solid var(--md-sys-color-outline-variant)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600 }}>{c.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Spec_1_2_Elevation() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>1.2 Elevation Levels (0–5)</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        {[0, 1, 2, 3, 4, 5].map((level) => (
          <div
            key={level}
            style={{
              padding: 16,
              borderRadius: 12,
              backgroundColor: 'var(--md-sys-color-surface)',
              border: '1px solid var(--md-sys-color-outline-variant)',
              boxShadow: `var(--md-sys-elevation-level${level}, none)`,
              textAlign: 'center',
              minHeight: 48,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600 }}>Level {level}</span>
            <span style={{ fontSize: 11, color: 'var(--md-sys-color-on-surface-variant)' }}>{level * 2}dp</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Spec_1_3_Shape() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>1.3 Shape & Corner Radii</h3>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        {[
          { name: 'None (0)', r: '0px' },
          { name: 'XS (4dp)', r: '4px' },
          { name: 'SM (8dp)', r: '8px' },
          { name: 'MD (12dp)', r: '12px' },
          { name: 'LG (16dp)', r: '16px' },
          { name: 'XL (28dp)', r: '28px' },
          { name: 'Full', r: '1000px' },
        ].map((sh) => (
          <div
            key={sh.name}
            style={{
              padding: '12px 16px',
              borderRadius: sh.r,
              backgroundColor: 'var(--md-sys-color-secondary-container)',
              color: 'var(--md-sys-color-on-secondary-container)',
              fontSize: 12,
              fontWeight: 600,
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            {sh.name}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Spec_1_4_MultiScript() {
  return (
    <div
      style={{
        gridColumn: '1 / -1',
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>
        1.4 Multi-Script Typography (Latin, Devanagari, Gujarati)
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {/* English Latin */}
        <div
          lang="en"
          style={{
            padding: 16,
            borderRadius: 12,
            backgroundColor: 'var(--md-sys-color-surface)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--md-sys-color-primary)', marginBottom: 8 }}>
            English (Latin) &bull; Roboto Flex
          </div>
          <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 4 }}>Unified Enterprise Architecture</div>
          <div style={{ fontSize: 14, color: 'var(--md-sys-color-on-surface-variant)' }}>
            Pure, resilient Material 3 foundations with WCAG 2.2 AA accessibility.
          </div>
        </div>

        {/* Hindi Devanagari */}
        <div
          lang="hi"
          style={{
            padding: 16,
            borderRadius: 12,
            backgroundColor: 'var(--md-sys-color-surface)',
            border: '1px solid var(--md-sys-color-outline-variant)',
            letterSpacing: '0px',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--md-sys-color-primary)', marginBottom: 8, letterSpacing: '0px' }}>
            Hindi (Devanagari) &bull; Noto Sans Devanagari
          </div>
          <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 4, letterSpacing: '0px' }}>
            एकीकृत एंटरप्राइज सिस्टम
          </div>
          <div style={{ fontSize: 14, color: 'var(--md-sys-color-on-surface-variant)', letterSpacing: '0px' }}>
            मात्राओं की स्पष्टता और शून्य लेटर-स्पेसिंग के साथ सुरक्षित डिस्प्ले।
          </div>
        </div>

        {/* Gujarati */}
        <div
          lang="gu"
          style={{
            padding: 16,
            borderRadius: 12,
            backgroundColor: 'var(--md-sys-color-surface)',
            border: '1px solid var(--md-sys-color-outline-variant)',
            letterSpacing: '0px',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--md-sys-color-primary)', marginBottom: 8, letterSpacing: '0px' }}>
            Gujarati &bull; Noto Sans Gujarati
          </div>
          <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 4, letterSpacing: '0px' }}>
            સંપૂર્ણ એન્ટરપ્રાઇઝ ડિઝાઇન
          </div>
          <div style={{ fontSize: 14, color: 'var(--md-sys-color-on-surface-variant)', letterSpacing: '0px' }}>
            ગુજરાતી લિપિના સર્વોચ્ચ વાંચન ધોરણો સાથે આધુનિક ઈન્ટરફેસ.
          </div>
        </div>
      </div>
    </div>
  );
}
