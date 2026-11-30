'use client';

/**
 * Foundation Uno — the recovery boundary of the published tree (`F5`).
 *
 * WHAT THIS IS. The one component Next requires to be a client component here: an error boundary must own `reset`, so it cannot be server-rendered. It
 * renders the product's recovery presentation — a heading, an honest sentence that nothing was changed, a retry control and a way home — and it does
 * nothing else: no fetch, no storage, no identifier, no analytics.
 *
 * WHY THE COPY IS THE REFERENCE SET, NOT THE SITE'S DICTIONARY. By the time a boundary renders, the Server Component tree that knew the Site, its locale
 * and its dictionary has already failed; the boundary receives an opaque error and a `reset` callback and nothing else. Rather than guess a locale it does
 * not know, it states the reference language explicitly (`lang="en"`) so a screen reader announces the copy in the language it is actually written in, and
 * every string comes from the product's compiled catalogue. That is the same disposition the neutral refusal document makes: a document that names no
 * Site names no Site's language.
 *
 * `F5` widened the architecture's single-client-boundary rule by exactly this one file, and `tests/architecture/u01-boundaries.test.mjs` names it. The
 * alternative — no boundary at all — would have left an unhandled error rendering Next's own shell instead of an accessible, localised-in-the-reference
 * recovery surface.
 */
import Link from "next/link";

import { UNO_DICTIONARY_REFERENCE } from "../../../core/i18n/uno-dictionary";

/** The one place the recovery copy is read, so the component holds no literals of its own. */
const copy = UNO_DICTIONARY_REFERENCE;

export default function SiteError({ reset }: { readonly error: Error & { digest?: string }; readonly reset: () => void }) {
  return (
    <main className="uno-shell uno-narrow" id="main">
      <div lang="en" role="alert">
        <h1>{copy['error.title']}</h1>
        <p>{copy['error.body']}</p>
        <p>
          <button className="uno-header__action" onClick={reset} type="button">
            {copy['error.retry']}
          </button>
        </p>
        <p>
          <Link className="uno-link" href="/">
            {copy['error.home']}
          </Link>
        </p>
      </div>
    </main>
  );
}
