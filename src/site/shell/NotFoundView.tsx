import Image from 'next/image';
import Link from 'next/link';
import '@/site/tokens.css';
import { COPY } from '@/site/copy/hinglish';
import { fontBody, fontDisplay } from '@/site/fonts';
import styles from './notFound.module.css';

// The designed 404 of the public site (design-site.md craft list; the line is the approved microcopy, copy-spine.md). The parent wires it into
// the route's not-found file: `export default function NotFound() { return <NotFoundView />; }`. It is self-contained so it looks right wherever it
// is mounted: it loads the tokens, puts the two font variables on its own <main>, paints its own paper, and needs neither the shell nor a layout's
// <html> classes. One <h1> (the page has no other), then the way home.
//
// The approved line is "Yeh parchi kahin kho gayi. Wapas chaliye?": the statement is the heading and the question is the link, so not one word is
// new. The link is a plain internal link ("/"), a full page load when the not-found page sits under a different root layout than the home page.

const NOT_FOUND: string = COPY.micro.notFound;
const SPLIT = NOT_FOUND.indexOf('. ');
const LOST = SPLIT === -1 ? NOT_FOUND : NOT_FOUND.slice(0, SPLIT + 1);
const BACK = SPLIT === -1 ? NOT_FOUND : NOT_FOUND.slice(SPLIT + 2);

export function NotFoundView() {
  return (
    <main id="main" className={`${fontDisplay.variable} ${fontBody.variable} ${styles.main}`} data-testid="site-not-found">
      <Image className={styles.logo} src="/brand/restonu-logo.png" alt="Restonu" width={1200} height={424} sizes="(min-width: 1024px) 91px, 79px" priority />
      <h1 className={styles.lost}>{LOST}</h1>
      <Link href="/" className={styles.back} data-testid="site-not-found-home">
        {BACK}
      </Link>
    </main>
  );
}
