/**
 * Foundation Uno — focus visibility for a document that keeps a band across it (`UX-06`, `IC6.14`).
 *
 * WHY THIS EXISTS. Native focus-triggered scrolling does not honour the room a persistent band keeps: measured at 320px, a contact field focused by `Tab`
 * settled with its bottom at 911px in a 900px viewport while the document still had 1190px of scroll to give, and an explicit `scrollIntoView` on the same
 * field placed it at 792–836px — inside the region `scroll-padding` and `scroll-margin` already describe. The stylesheet is therefore correct and the deficit is
 * in the user agent's own reveal, which is why every offset attempted at the stylesheet level only moved the failure between controls.
 *
 * BOTH BANDS COUNT. The same deficit has a second form: at wide widths the band is the sticky header rather than a fixed bar, and a *reverse* traversal — which
 * approaches controls from below — leaves them under it. So the region a reader can see is the viewport reduced by any band that is genuinely anchored and
 * overlapping at this moment, top or bottom, whatever its positioning scheme.
 *
 * WHAT IT DOES, AND WHAT IT REFUSES TO DO. On focus it compares the control's *actual rendered geometry* with that region and corrects only a control that is
 * really clipped or covered. A control that is already visible is never scrolled to, so a mouse click cannot jump the page, and the correction is
 * `behavior: "instant"`: no animation, hence nothing for `prefers-reduced-motion` to object to, and no smooth-scroll to interrupt a reader mid-gesture. Focus
 * identity is untouched — the element keeps focus and only the scroll position moves. Only the vertical axis is corrected, because only the vertical axis has
 * been measured to fail.
 *
 * IT IS AN ENHANCEMENT. Without scripting nothing here runs: document scrolling, scroll restoration, fragment navigation and the skip link keep their native
 * behaviour, and this island holds no state, reads no cookie and stores nothing.
 */
'use client';

import { useEffect } from 'react';

/** The bands that overlay the document at this width: the sticky header and, below the small band, the fixed bar. */
const BAND_SELECTORS = ['.uno-header', '.uno-nav[data-variant="bar"]'] as const;

/**
 * The region of the viewport a reader can actually see: the viewport minus every band that is anchored to an edge and overlapping right now.
 *
 * A band is only counted where the stylesheet has actually taken it out of the flow — `fixed` or `sticky` — and where its box overlaps the viewport, so the
 * same header that sits above the content at the top of the document restricts nothing while it is still in flow.
 */
function visibleRegion(target: Element): { top: number; bottom: number } {
  let top = 0;
  let bottom = window.innerHeight;
  for (const selector of BAND_SELECTORS) {
    const band = document.querySelector(selector);
    if (!(band instanceof HTMLElement)) continue;
    // A band's own children are inside it by definition; asking them to escape it would fight the reader.
    if (band === target || band.contains(target)) continue;
    const position = getComputedStyle(band).position;
    if (position !== 'fixed' && position !== 'sticky') continue;
    const rect = band.getBoundingClientRect();
    if (rect.height === 0 || rect.width === 0) continue;
    if (rect.top <= 0 && rect.bottom > 0) top = Math.max(top, rect.bottom);
    else if (rect.bottom >= window.innerHeight && rect.top < window.innerHeight) bottom = Math.min(bottom, rect.top);
  }
  return { top, bottom };
}

/** Correct only what is genuinely unreachable: outside the region, or under a band that takes part of it. */
function needsReveal(box: DOMRect, region: { top: number; bottom: number }): boolean {
  return box.top < region.top || box.bottom > region.bottom || box.left < 0 || box.right > window.innerWidth;
}

export function UnoFocusVisibility() {
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!needsReveal(target.getBoundingClientRect(), visibleRegion(target))) return;
      // The insets this has to respect are already declared once, in the stylesheet: `scroll-padding` on the scrolling box and `scroll-margin` on the control.
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      // A reveal can land an element flush with an edge of that region, where a fractional layout leaves it a fraction of a pixel outside — visible to the
      // predicate, invisible to the reader, and not something any inset can fix. The residual is corrected by the exact number of pixels the geometry reports.
      const after = target.getBoundingClientRect();
      const region = visibleRegion(target);
      const below = Math.ceil(after.bottom - region.bottom);
      const above = Math.ceil(region.top - after.top);
      if (below > 0) window.scrollBy({ top: below, behavior: 'instant' });
      else if (above > 0) window.scrollBy({ top: -above, behavior: 'instant' });
    };
    document.addEventListener('focusin', onFocusIn, true);
    return () => document.removeEventListener('focusin', onFocusIn, true);
  }, []);
  return null;
}
