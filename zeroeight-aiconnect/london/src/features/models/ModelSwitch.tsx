// The header `Model` switch (L-2 spec §2.4; t:239, t:1772; O-36): the open landmark's model chips, only while its
// drawer is open at the landmark level with a complete chain and there is a choice to see; else nothing. It is
// described by the note under Period (filters.appliesNote), which it does not show a second time.
import { copy } from '../../copy/en';
import { ModelChips } from './ModelChips';
import { useModelFacet } from './useModelFacet';
import styles from './ModelSwitch.module.css';

export function ModelSwitch() {
  const { facet, universe, ready, visible, llm, models } = useModelFacet();
  if (!ready) return null;

  return (
    <ModelChips
      facet={facet}
      universe={universe}
      llm={llm}
      models={models}
      visible={visible}
      description={copy.filters.appliesNote}
      className={styles.switch}
    />
  );
}
