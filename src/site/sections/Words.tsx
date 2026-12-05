import * as React from 'react';
import styles from './words.module.css';

// The words of a heading, each in its own clip mask, for the CSS-only word rise (docs/website/design/d4-amendments.md, D-A20; the rules are in
// words.module.css). A SERVER component: the text, the spaces and the order are in the first HTML, so a reader, a search engine and a visitor with no script
// all get the plain sentence. Put `words.load` (the h1) or `words.scroll` (an h2) from this file's stylesheet on the heading itself, next to its type role.
//
//   <h2 className={`t-headline ${wordsStyles.scroll}`}><Words text="Ek message bhejiye. Baaki hum dekh lenge" beats /></h2>
//
// `beats` puts every sentence on its own line (a full stop followed by a space ends a beat): the line keeps its approved words exactly and the page gets the
// rhythm of "Ek message bhejiye." then "Baaki hum dekh lenge".

export const wordMotion = { load: styles.load, scroll: styles.scroll } as const;

/** The sentences of `text`: it is cut after every full stop that is followed by a space. */
export function beatsOf(text: string): string[] {
  const beats: string[] = [];
  let rest = text;
  for (let cut = rest.indexOf('. '); cut !== -1; cut = rest.indexOf('. ')) {
    beats.push(rest.slice(0, cut + 1));
    rest = rest.slice(cut + 2);
  }
  beats.push(rest);
  return beats;
}

export interface WordsProps {
  text: string;
  /** One sentence per line. */
  beats?: boolean;
}

export function Words({ text, beats = false }: WordsProps) {
  const lines = beats ? beatsOf(text) : [text];
  let index = 0;
  return (
    <>
      {lines.map((line, lineNumber) => (
        <React.Fragment key={lineNumber}>
          {lineNumber > 0 ? ' ' : null}
          <span className={beats ? styles.beat : undefined}>
            {line.split(' ').map((word, wordNumber) => {
              const style = { '--i': index++ } as React.CSSProperties;
              return (
                <React.Fragment key={wordNumber}>
                  {wordNumber > 0 ? ' ' : null}
                  <span className={styles.word}>
                    <span className={styles.inner} style={style}>
                      {word}
                    </span>
                  </span>
                </React.Fragment>
              );
            })}
          </span>
        </React.Fragment>
      ))}
    </>
  );
}
