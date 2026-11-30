import { headers } from "next/headers";
import Link from "next/link";

import { readUnoNotFoundPresentation } from "../config/uno-not-found-copy";

/**
 * Ordinary 404 for unknown routes.
 *
 * No implicit Site and no locale guess: an unknown path reaches this response. The link returns to the one page that actually exists.
 *
 * `F4`: the words come from the **declared** default locale of the single Site bound to this authority, and from the product's English reference set when
 * the authority names no single Site. No `Accept-Language`, cookie or path selects the language, and the document is still a genuine 404.
 *
 * `F5`: the copy carries its own `lang`. A refusal inherits the root document's language, which knows nothing about this response; wrapping the words in
 * the tag they are actually written in is what keeps the label honest when the copy is not English.
 */
export default async function NotFound() {
  const host = (await headers()).get("host") ?? "";
  const { copy, lang } = await readUnoNotFoundPresentation(host);

  return (
    <main className="uno-shell uno-narrow">
      <div lang={lang}>
        <h1>{copy["notFound.title"]}</h1>
        <p>{copy["notFound.body"]}</p>
        <p>
          <Link className="uno-link" href="/">
            {copy["notFound.home"]}
          </Link>
        </p>
      </div>
    </main>
  );
}


