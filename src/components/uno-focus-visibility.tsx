/**
 * Foundation Uno — focus visibility for a document that keeps a band across it (`UX-06`, `IC6.14`).
 *
 * WHY THIS EXISTS. Native focus-triggered scrolling does not honour the room a persistent band keeps: measured at 320px, a contact field focused by `Tab`
 * settled with its bottom at 911px in a 900px viewport while the document still had 1190px of scroll to give, and an explicit `scrollIntoView` on the same
 * field placed it at 792–836px — inside the region `scroll-padding` and `scroll-margin` already describe. The stylesheet is therefore correct and the deficit is
 * in the user agent's own reveal, which is why every offset attempted at the stylesheet level only moved the failure between controls.
 *
 * WHAT IT DOES, AND WHAT IT REFUSES TO DO. On focus it compares the control's *actual rendered geometry* with the region a reader can see — the viewport,
 * reduced by the band only where the band genuinely overlaps — and corrects only a control that is really clipped or covered. A control that is already
 * visible is never scrolled to, so a mouse click cannot jump the page, and the correction is `behavior: "instant"`: no animation, hence nothing for
 * `prefers-reduced-motion` to object to, and no smooth-scroll to interrupt a reader mid-gesture. Focus identity is untouched — the element keeps focus and
 * `scrollIntoView` moves only the scroll position.
 *
 * IT IS AN ENHANCEMENT. Without scripting nothing here runs: document scrolling, scroll restoration, fragment navigation and the skip link keep their native
 * behaviour, and this island holds no state, reads no cookie and stores nothing.
 */
'use client';

import { useEffect } from 'react';

/** The band that overlays the document in the `bar` composition, when the stylesheet has made it fixed at this width. */
function overlappingBand(target: Element): DOMRect | null {
  const band = document.querySelector('.uno-nav[data-variant="bar"]');
  if (!(band instanceof HTMLElement)) return null;
  // A band's own children are inside it by definition; asking them to escape it would fight the reader.
  if (band === target || band.contains(target)) return null;
  if (getComputedStyle(band).position !== 'fixed') return null;
  return band.getBoundingClientRect();
}

/** Correct only what is genuinely unreachable: outside the viewport, or under the band. */
function needsReveal(box: DOMRect, band: DOMRect | null): boolean {
  if (box.top < 0 || box.left < 0 || box.bottom > window.innerHeight || box.right > window.innerWidth) return true;
  if (band === null) return false;
  return box.bottom > band.top && box.top < band.bottom;
}

export function UnoFocusVisibility() {
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const band = overlappingBand(target);
      if (!needsReveal(target.getBoundingClientRect(), band)) return;
      // The insets this has to respect are already declared once, in the stylesheet: `scroll-padding` on the scrolling box and `scroll-margin` on the control.
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      // A reveal can land an element flush with the edge of the viewport, where a fractional layout leaves it a fraction of a pixel outside — visible to the
      // predicate, invisible to the reader, and not something any inset can fix. The residual is corrected by the exact number of pixels the geometry reports.
      const after = target.getBoundingClientRect();
      const below = Math.ceil(after.bottom - window.innerHeight);
      const above = Math.ceil(-after.top);
      if (below > 0) window.scrollBy({ top: below, behavior: 'instant' });
      else if (above > 0) window.scrollBy({ top: -above, behavior: 'instant' });
    };
    document.addEventListener('focusin', onFocusIn, true);
    return () => document.removeEventListener('focusin', onFocusIn, true);
  }, []);
  return null;
}
