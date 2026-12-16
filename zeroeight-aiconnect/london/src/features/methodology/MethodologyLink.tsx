// `How we count` (t:787's name; L-2c §4.7): a text button that opens the sheet. In the header, in the drawer's footer
// beside `What this map can't tell you`, and after the Neighbourhood lines. Visible signed out too.
import { copy } from '../../copy/en';
import { Button } from '../../ui/Button';
import { openMethodology } from './methodologyStore';

export interface MethodologyLinkProps {
  className?: string;
  /** The heading of the section to open the sheet at (L-2d §3.8), else its top. */
  section?: string;
}

export function MethodologyLink({ className, section }: MethodologyLinkProps) {
  return (
    <Button
      variant="text"
      className={className}
      aria-haspopup="dialog"
      onClick={() => {
        openMethodology(section);
      }}
    >
      {copy.header.howWeCount}
    </Button>
  );
}
