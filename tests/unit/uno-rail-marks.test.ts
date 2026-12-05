/**
 * `UX-02` — the compact rail's marks are distinguishable, and they come only from authored labels.
 *
 * A rail without labels is only usable if its marks differ. These are the cases a Site actually produces: labels that share an opening
 * (`Home`/`How we work`), labels that are already unique at two graphemes, labels in a language with multi-byte graphemes, and the
 * pathological set that shares six — where the whole label is the only honest mark left.
 */
import { describe, expect, it } from 'vitest';

import { marksOf } from '../../src/components/uno-site-shell';

describe('the compact destination marks', () => {
  it('uses the label’s own opening graphemes', () => {
    expect(marksOf(['Foundation Uno', 'About this starter', 'Components'])).toEqual(['FO', 'AB', 'CO']);
  });

  it('lengthens a colliding mark until every destination differs', () => {
    expect(marksOf(['Home', 'How we work'])).toEqual(['HOM', 'HOW']);
  });

  it('separates a set that only differs later', () => {
    expect(marksOf(['Product', 'Process', 'Profile'])).toEqual(['PROD', 'PROC', 'PROF']);
  });

  it('keeps a multi-byte label whole rather than splitting a grapheme', () => {
    expect(marksOf(['Über uns', 'Öffnungszeiten'])).toEqual(['ÜB', 'ÖF']);
  });

  it('falls back to the whole label when six graphemes cannot separate two of them', () => {
    expect(marksOf(['Components', 'Component'])).toEqual(['COMPONENTS', 'COMPONENT']);
  });

  it('is a property of the set, not of the order it is given', () => {
    const forward = marksOf(['Home', 'How we work']);
    const reverse = marksOf(['How we work', 'Home']);
    expect([...reverse].reverse()).toEqual(forward);
  });
});
