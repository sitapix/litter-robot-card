import { fromLink, type LinkScope, linkOf } from './draft';
import { draft, show } from './form';

/** Shows the draft the page's address describes. */
export const restore = (): void =>
  show(fromLink(location.hash.slice(1), draft().scheme));

/**
 * Puts the current draft's shared link in the address.
 * @param {LinkScope} scope - What the shown card offers and the robot lacks
 */
export const remember = (scope: LinkScope): void => {
  const hash = linkOf(draft(), scope);
  history.replaceState(
    null,
    '',
    hash ? `#${hash}` : location.pathname + location.search,
  );
};
