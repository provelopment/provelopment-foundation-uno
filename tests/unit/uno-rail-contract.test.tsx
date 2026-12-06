/**
 * `UX-02`, `UX-05` — what a Site must have offered before a preference address may record it, and how the compact rail behaves when its labels collide.
 *
 * The enablement half is the contract the routes obey: an address exists because a control exists. The rendering half is the property the compact rail needs
 * to be usable at all — distinguishable marks, and an accessible name that is still the label the Site authored.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { UnoSiteNavigationEntry } from '../../src/application/plan-uno-site-navigation';
import { UnoSiteRail } from '../../src/components/uno-site-shell';
import type { UnoNavigationIcon } from '../../src/core/efs/uno-navigation-icon';
import {
  unoCompositionChoiceOffered,
  unoRailChoiceOffered,
} from '../../src/core/efs/uno-presentation-shell';
import type { UnoDictionary } from '../../src/core/i18n/uno-dictionary';

const copy = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../deployment/i18n/en-001.json'), 'utf8'),
) as unknown as UnoDictionary;

const entry = (pageId: string, label: string, icon: UnoNavigationIcon | null, current = false): UnoSiteNavigationEntry => ({
  href: `/${pageId}`,
  label,
  pageId,
  current,
  icon,
});

const render = (entries: readonly UnoSiteNavigationEntry[], state: 'compact' | 'expanded' = 'compact') =>
  renderToStaticMarkup(
    <UnoSiteRail
      copy={copy}
      entries={entries}
      railHrefOf={(next) => `/uno-rail/${next}/en-001`}
      state={state}
    />,
  );

describe('a preference address is only open where a control was offered', () => {
  it('records a composition only where the Site enabled the chooser', () => {
    expect(unoCompositionChoiceOffered({ navigationChooser: true })).toBe(true);
    expect(unoCompositionChoiceOffered({ navigationChooser: false })).toBe(false);
  });

  it('records a rail state only where a rail can appear', () => {
    expect(unoRailChoiceOffered({ mode: 'sidebar', navigationChooser: false })).toBe(true);
    expect(unoRailChoiceOffered({ mode: 'bar', navigationChooser: true })).toBe(true);
    expect(unoRailChoiceOffered({ mode: 'bar', navigationChooser: false })).toBe(false);
    expect(unoRailChoiceOffered({ mode: null, navigationChooser: false })).toBe(false);
  });
});

describe('the compact rail under long and duplicate labels', () => {
  const colliding = [
    entry('home', 'Homepage of the Foundation Uno starter', 'home'),
    entry('how', 'How the Foundation Uno starter works', 'about', true),
    entry('houses', 'House style of the Foundation Uno starter', 'documents'),
  ];

  it('draws a different destination for each of them, even when the labels share a long opening', () => {
    const html = render(colliding);
    const glyphs = [...html.matchAll(/class="uno-nav__mark"><svg[^>]*>(.*?)<\/svg><\/span>/gu)].map((match) => match[1]);
    // The strip and the transient panel are the same list twice, so each destination is drawn once per list.
    expect(glyphs).toHaveLength(6);
    expect(new Set(glyphs).size).toBe(3);
  });

  it('keeps the whole authored label as the accessible name, with every drawing hidden from it', () => {
    const html = render(colliding);
    for (const candidate of colliding) {
      expect(html).toContain(`aria-label="${candidate.label}"`);
    }
    // Two `aria-hidden` drawings per destination would mean a drawing leaked into the name; one is the visible destination.
    // The disclosure's summary also carries the current destination's drawing, so the total is the six links plus that one.
    expect((html.match(/aria-hidden="true" class="uno-nav__icon"/gu) ?? []).length).toBe(7);
  });

  it('marks exactly one destination as the current Page', () => {
    const html = render(colliding);
    // One per list: the strip marks the current Page, and so does the panel it replaces while it is open.
    expect((html.match(/aria-current="page"/gu) ?? []).length).toBe(2);
  });

  it('offers the disclosure as a native summary whose own drawing is not part of its name', () => {
    const html = render(colliding);
    expect(html).toContain('<summary class="uno-rail__summary"');
    expect(html).toMatch(/aria-hidden="true" class="uno-rail__summary-mark"><svg/u);
    expect(html).toContain(`<span class="uno-rail__summary-text">${copy['nav.rail.label']}</span>`);
  });

  it('submits the state it is not in, so the control always does something', () => {
    expect(render(colliding, 'compact')).toContain('action="/uno-rail/expanded/en-001"');
    expect(render(colliding, 'expanded')).toContain('action="/uno-rail/compact/en-001"');
  });

  it('offers no rail control at all when the Site offers no rail', () => {
    const html = renderToStaticMarkup(
      <UnoSiteRail copy={copy} entries={colliding} railHrefOf={null} state="compact" />,
    );
    expect(html).not.toContain('/uno-rail/');
  });
});
