import { headers } from "next/headers";
import Link from "next/link";

import { readUnoNotFoundCopy } from "../config/uno-not-found-copy";

/**
 * Ordinary 404 for unknown routes.
 *
 * No implicit Site and no locale guess: `/en`, `/en-001`, `/about` and any other unknown path reach this response until a later stage supplies
 * real routing authority. The link returns to the one page that actually exists.
 *
 * `F4`: the words come from the **declared** default locale of the single Site bound to this authority, and from the product's English reference
 * set when the authority names no single Site. No `Accept-Language`, cookie or path selects the language, and the document is still a genuine 404.
 */
export default async function NotFound() {
  const host = (await headers()).get("host") ?? "";
  const copy = await readUnoNotFoundCopy(host);

  return (
    <main className="uno-shell uno-narrow">
      <h1>{copy["notFound.title"]}</h1>
      <p>{copy["notFound.body"]}</p>
      <p>
        <Link className="uno-link" href="/">
          {copy["notFound.home"]}
        </Link>
      </p>
    </main>
  );
}

