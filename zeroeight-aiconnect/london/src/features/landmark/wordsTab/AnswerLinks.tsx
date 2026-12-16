// "Links in these answers" (L-2e spec §4.4, the honest form of "Which sites AI cites"): the sites the AI wrote in its
// answer text here, one row per page with the answers that wrote it. L-2k (owner, 6 Dec 2026): the page's name is a
// link to the full address the answer wrote (a new tab; noreferrer: no opener, no referrer; nofollow); personal profiles stay one row with no link. Not
// the sources an assistant searched: those are in response_json, which /responses does not return (backend №14).
import { useMemo, type Ref } from 'react';
import { copy } from '../../../copy/en';
import { countLinks } from '../../../lib/textSignals/links';
import type { TextAnswer } from '../../../lib/textSignals/readableAnswers';
import { SeparatedText } from '../../../ui/SeparatedText';
import { WordsSection } from './WordsSection';
import styles from './WordsTab.module.css';

export interface AnswerLinksProps {
  answers: readonly TextAnswer[];
  ref?: Ref<HTMLElement>;
}

export function AnswerLinks({ answers, ref }: AnswerLinksProps) {
  // The adapted Markdown: a link inside a removed access sentence is already gone.
  const links = useMemo(
    () =>
      countLinks(
        answers.map(({ answer }) => (answer.text.kind === 'shown' ? answer.text.markdown : '')),
      ),
    [answers],
  );

  return (
    <WordsSection ref={ref} heading={copy.links.heading}>
      {links.length === 0 ? (
        <p className={styles.line}>{copy.links.none(answers.length)}</p>
      ) : (
        <ul className={styles.rows}>
          {links.map(({ host, answers: k, url }) => (
            <li key={host} className={styles.line}>
              {url === undefined ? (
                copy.links.social
              ) : (
                <a href={url} target="_blank" rel="noreferrer nofollow">
                  {host}
                </a>
              )}
              <SeparatedText text={copy.links.line(k, answers.length)} />
            </li>
          ))}
        </ul>
      )}
      <p className={styles.note}>{copy.links.caption}</p>
    </WordsSection>
  );
}
