'use client';

import * as React from 'react';
import Image from 'next/image';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp'];

export interface FileUploadDropzoneProps {
  label: string;
  /** The current image as a URL or data URL, or null. */
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  /** Largest accepted file in bytes (default 5 MiB). */
  maxBytes?: number;
  /** The image is scaled down so neither side exceeds this, then stored as WebP (default 1200). */
  maxDimension?: number;
  /** Shape of the preview: a photo slot or a square logo. */
  shape?: 'photo' | 'square';
}

/** Reads a file, scales it down in the browser and returns it as a small WebP data URL. */
async function prepare(file: File, maxDimension: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.85);
}

/**
 * A drag-and-drop image field that also works from the keyboard (it is a real file input behind a label). It accepts PNG, JPEG
 * and WebP up to a size limit, scales the picture down in the browser, and shows a preview with Replace and Remove. SVG is
 * refused on purpose: it can carry scripts.
 */
export function FileUploadDropzone({ label, value, onChange, maxBytes = 5 * 1024 * 1024, maxDimension = 1200, shape = 'photo' }: FileUploadDropzoneProps) {
  const { t } = useLocale();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const take = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!ACCEPT.includes(file.type)) return setError(t('common.upload.wrongType'));
    if (file.size > maxBytes) return setError(t('common.upload.tooLarge', { mb: Math.round(maxBytes / 1024 / 1024) }));
    setBusy(true);
    try {
      onChange(await prepare(file, maxDimension));
    } catch {
      setError(t('common.upload.failed'));
    } finally {
      setBusy(false);
    }
  };

  const slot = shape === 'square' ? 'h-24 w-24' : 'aspect-[4/3] w-full max-w-xs';

  return (
    <div className="flex flex-col gap-2" data-testid="dropzone">
      <p className="m-0 text-m3-title-small">{label}</p>
      <div className="flex flex-wrap items-start gap-4">
        {value ? (
          <div className={`relative overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-high ${slot}`}>
            <Image src={value} alt="" fill unoptimized className="object-cover" data-testid="dropzone-preview" />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void take(e.dataTransfer.files[0]);
            }}
            className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-m3-lg border-2 border-dashed px-4 py-4 text-center focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-secondary ${
              dragging ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline bg-surface-container-low text-on-surface'
            }`}
          >
            <EntIcon name="upload_file" size={24} />
            <span className="text-m3-label-large font-medium">{busy ? t('common.loading') : t('common.upload.drop')}</span>
            <span className="text-m3-body-small text-on-surface-variant">{t('common.upload.hint', { mb: Math.round(maxBytes / 1024 / 1024) })}</span>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT.join(',')}
              className="sr-only"
              data-testid="dropzone-input"
              aria-label={label}
              onChange={(e) => {
                void take(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>

          {value ? (
            <div className="flex flex-wrap gap-2">
              <EntButton variant="text" icon="swap_horiz" onClick={() => inputRef.current?.click()} sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
                {t('common.upload.replace')}
              </EntButton>
              <EntButton variant="text" icon="delete" onClick={() => onChange(null)} data-testid="dropzone-remove" sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
                {t('common.upload.remove')}
              </EntButton>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="m-0 flex items-center gap-2 text-m3-body-medium text-error" data-testid="dropzone-error">
              <EntIcon name="error" size={20} />
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
