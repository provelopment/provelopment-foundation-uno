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
 *
 * A RETURNED TAB IS NOT A TRAVERSAL. When a reader scrolls away from a focused control, switches to another tab or application and comes back, the browser
 * re-announces the element that already had focus — `focusin` with no related target, on a control that may now be far outside the region. Correcting that
 * would drag the document back to wherever the control happened to sit, which is the opposite of what returning to a page means: the reader left the scroll
 * where they chose it. So the island remembers that the document actually lost focus and stays its hand for the one announcement that follows, then forgets
 * it, so the very next deliberate `Tab` still reveals. A pointer is the other half of the same rule: a click puts the control where the reader aimed, so a
 * pointer-initiated focus never moves the page under their finger. Neither rule asks the document whether it currently holds focus when the island mounts,
 * because a headless or background tab begins unfocused without ever having been left.
 */
'use client';

import { useEffect } from 'react';

/** The bands that overlay the document at this width: the sticky header and, below the small band, the fixed bar. */
const BAND_SELECTORS = ['.uno-header', '.uno-nav[data-variant="bar"]'] as const;

/**
 * The small band's transient rail panel. It is a left-anchored overlay, so it restricts the region horizontally rather than vertically — and it is dismissed
 * when the reader leaves it (`dismissOnLeave`), which is the primary correction: a panel left open over the content column covers the very controls the
 * keyboard reaches next.
 */
const RAIL_DISCLOSURE_SELECTOR = 'details.uno-rail__disclosure';
const RAIL_PANEL_SELECTOR = '.uno-rail__panel';

/**
 * The region of the viewport a reader can actually see: the viewport minus every surface that is anchored to an edge and overlapping right now.
 *
 * A surface is only counted where the stylesheet has actually taken it out of the flow — `fixed` or `sticky` — and where its box overlaps the viewport, so the
 * same header that sits above the content at the top of the document restricts nothing while it is still in flow.
 */
function visibleRegion(target: Element): { top: number; bottom: number; left: number } {
  let top = 0;
  let bottom = window.innerHeight;
  let left = 0;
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
  const disclosure = document.querySelector(RAIL_DISCLOSURE_SELECTOR);
  const panel = document.querySelector(RAIL_PANEL_SELECTOR);
  if (panel instanceof HTMLElement && disclosure instanceof HTMLElement && disclosure.contains(panel) && disclosure.hasAttribute('open')) {
    if (!panel.contains(target) && getComputedStyle(panel).position === 'fixed' && getComputedStyle(panel).display !== 'none') {
      const rect = panel.getBoundingClientRect();
      if (rect.width > 0 && rect.left <= 0) left = Math.max(left, rect.right);
    }
  }
  return { top, bottom, left };
}

/** Correct only what is genuinely unreachable: outside the region, or under a surface that takes part of it. */
function needsReveal(box: DOMRect, region: { top: number; bottom: number; left: number }): boolean {
  return box.top < region.top || box.bottom > region.bottom || box.left < region.left || box.right > window.innerWidth;
}

/**
 * Transient dismissal, without modality and without stealing focus.
 *
 * The panel overlays the content column, so a reader who finishes with it and carries on tabbing reaches controls that sit behind it — measured at 390×900 in
 * the `sidebar` composition, every control reached after the panel was covered by `UL.uno-rail__panel`. Closing it when focus leaves is the smallest correction:
 * it holds no state, writes nothing, leaves the persisted desktop rail alone (that is a different control, a submission), and it never moves the focus the
 * reader already moved. `Escape` dismisses it and returns focus to its own summary, the trigger the reader came from.
 */
function dismissOnLeave(event: FocusEvent): void {
  const from = event.target;
  if (!(from instanceof Element)) return;
  const disclosure = from.closest(RAIL_DISCLOSURE_SELECTOR);
  if (!(disclosure instanceof HTMLDetailsElement) || !disclosure.open) return;
  const to = event.relatedTarget;
  if (to instanceof Node && disclosure.contains(to)) return;
  disclosure.open = false;
}

function dismissOnEscape(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return;
  const from = event.target;
  if (!(from instanceof Element)) return;
  const disclosure = from.closest(RAIL_DISCLOSURE_SELECTOR);
  if (!(disclosure instanceof HTMLDetailsElement) || !disclosure.open) return;
  disclosure.open = false;
  const summary = disclosure.querySelector('summary');
  if (summary instanceof HTMLElement) summary.focus();
}

/**
 * `OWNER-LIVE-04` AC1: a collapsed destination's label is a stylesheet-painted tooltip, and `Escape` is the one dismissal CSS cannot
 * express. The mark stays on the link until focus leaves it, so the tooltip closes without moving focus, without touching a disclosure the
 * reader did not ask to close, and without a second script or any state a render could overwrite.
 *
 * WHY A DATA ATTRIBUTE. The stylesheet already selects the collapsed tooltip on `:hover`/`:focus-visible`; one attribute on the trigger is
 * enough to exclude it. A pointer-only reader is covered too: the trigger the pointer is over is remembered when it enters one, so
 * `Escape` dismisses a tooltip that was never focused.
 */
const NAV_TOOLTIP_DISMISSED = 'data-uno-tooltip-dismissed';

function tooltipLinkOf(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const link = target.closest('a');
  if (!(link instanceof HTMLElement)) return null;
  // Only a destination whose own caption can be collapsed is a trigger; a panel, footer or brand link carries no `.uno-nav__label`.
  return link.querySelector(':scope > .uno-nav__label') === null ? null : link;
}

export function UnoFocusVisibility() {
  useEffect(() => {
    // Two facts about how the reader arrived, and nothing else. Neither is derived from asking the document whether it
    // currently holds focus: a tab that starts unfocused was never left, so it must not be treated as a return.
    let focusWasLost = false;
    let pointerInitiated = false;

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      // The browser re-announcing what already had focus is not a traversal: the reader's scroll position stands.
      if (focusWasLost) {
        focusWasLost = false;
        return;
      }
      // A control the pointer just reached is exactly where the reader aimed it; moving the page would move their target.
      if (pointerInitiated) return;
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
    // The pointer's current tooltip trigger, remembered only so `Escape` can dismiss a tooltip that is hovered but not focused.
    let hoveredTooltipLink: HTMLElement | null = null;
    const dismissTooltip = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      for (const link of [tooltipLinkOf(document.activeElement), hoveredTooltipLink]) {
        if (link !== null && link.isConnected) link.setAttribute(NAV_TOOLTIP_DISMISSED, '');
      }
    };
    const forgetTooltipDismissal = (event: FocusEvent) => {
      tooltipLinkOf(event.target)?.removeAttribute(NAV_TOOLTIP_DISMISSED);
    };
    const trackTooltipPointer = (event: PointerEvent) => {
      hoveredTooltipLink = tooltipLinkOf(event.target);
    };
    const forgetTooltipPointer = () => {
      hoveredTooltipLink = null;
    };
    // A hover-only dismissal lasts while the pointer stays on that destination: leaving it (without moving onto its own tooltip)
    // restores the tooltip, while a dismissal on a focused destination lasts until focus leaves, so `Escape` is never undone by a
    // pointer that happens to move.
    const forgetHoverDismissal = (event: PointerEvent) => {
      const link = tooltipLinkOf(event.target);
      if (link === null || link === document.activeElement) return;
      const to = event.relatedTarget;
      if (to instanceof Node && link.contains(to)) return;
      link.removeAttribute(NAV_TOOLTIP_DISMISSED);
    };
    /**
     * The document really left: the window lost focus, or the page became hidden. Both are tracked because browsers
     * disagree on which event precedes which when a reader comes back — a Chromium tab fires `visibilitychange` and
     * `window.blur`, while an OS-level switch may only fire `blur` — and either fact is enough to know a return follows.
     */
    const noteFocusLost = () => {
      focusWasLost = true;
    };
    /**
     * The reader is acting inside the page again: a key or a pointer press is a deliberate move, so a return that has
     * already happened can no longer suppress the announcement of what they do next. Clearing here, rather than on
     * `window.focus`, is what keeps a restored control silent while a `Tab` immediately after it still reveals.
     */
    const noteReaderActed = () => {
      focusWasLost = false;
    };
    const notePointerDown = () => {
      pointerInitiated = true;
      focusWasLost = false;
    };
    const notePointerUp = () => {
      pointerInitiated = false;
    };
    const noteVisibility = () => {
      if (document.visibilityState === 'hidden') focusWasLost = true;
    };
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', dismissOnLeave, true);
    document.addEventListener('focusout', forgetTooltipDismissal, true);
    document.addEventListener('keydown', dismissOnEscape, true);
    document.addEventListener('keydown', dismissTooltip, true);
    document.addEventListener('pointerover', trackTooltipPointer, true);
    document.addEventListener('pointerout', forgetHoverDismissal, true);
    document.addEventListener('pointerleave', forgetTooltipPointer, true);
    document.addEventListener('keydown', noteReaderActed, true);
    document.addEventListener('pointerdown', notePointerDown, true);
    document.addEventListener('pointerup', notePointerUp, true);
    document.addEventListener('pointercancel', notePointerUp, true);
    document.addEventListener('visibilitychange', noteVisibility);
    window.addEventListener('blur', noteFocusLost);
    return () => {
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', dismissOnLeave, true);
      document.removeEventListener('focusout', forgetTooltipDismissal, true);
      document.removeEventListener('keydown', dismissOnEscape, true);
      document.removeEventListener('keydown', dismissTooltip, true);
      document.removeEventListener('pointerover', trackTooltipPointer, true);
      document.removeEventListener('pointerout', forgetHoverDismissal, true);
      document.removeEventListener('pointerleave', forgetTooltipPointer, true);
      document.removeEventListener('keydown', noteReaderActed, true);
      document.removeEventListener('pointerdown', notePointerDown, true);
      document.removeEventListener('pointerup', notePointerUp, true);
      document.removeEventListener('pointercancel', notePointerUp, true);
      document.removeEventListener('visibilitychange', noteVisibility);
      window.removeEventListener('blur', noteFocusLost);
    };
  }, []);
  return null;
}
