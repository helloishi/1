// A line copy/en.ts joined with ' · ' (meta lines, service lines, totals, the phrase line, t:455, t:1531, t:1617,
// t:1759), drawn with each dot as a ui/Separator so it gets room around it. The spaces stay in the parts, so the line
// reads and copies exactly as the copy wrote it.
import { Fragment } from 'react';
import { separatedParts } from '../copy/en';
import { Separator } from './Separator';

export interface SeparatedTextProps {
  text: string;
}

export function SeparatedText({ text }: SeparatedTextProps) {
  return (
    <>
      {separatedParts(text).map((part, index) => (
        // The parts of one string never reorder, so their place is a stable key.
        <Fragment key={index}>
          {index > 0 && <Separator />}
          {part}
        </Fragment>
      ))}
    </>
  );
}
