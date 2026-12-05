import { COPY } from '@/site/copy/hinglish';
import styles from './aiCaption.module.css';

// The persistent AI line as a caption (design-system-site.md 7.6): the approved microcopy line on a solid paper pill, a real <figcaption> (never text in the
// picture), so it is read aloud and never lies over a face on a picture's own pixels. Put it inside the <figure> of a plate and place it with `className`
// (layout.module.css `.caption` puts it bottom-left, inside the margin).

export function AiCaption({ className }: { className?: string }) {
  return <figcaption className={['t-small', styles.pill, className].filter(Boolean).join(' ')}>{COPY.micro.ai}</figcaption>;
}
