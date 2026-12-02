/**
 * Foundation Uno — the branding delivery route (`F6.13`).
 *
 * WHY THIS EXISTS. `public/brand/` is a public directory, and the static pipeline serves whatever is in it: any name, any bytes, a content type
 * guessed from the extension, and no inspection at all. That is fine for a file an operator authored and terrible for one they did not — an SVG
 * carrying a script, a PNG that is really a page, a symlink placed there by an archive extraction. This route is the *only* way a brand file
 * leaves the product: `src/proxy.ts` rewrites `/brand/<file>` here, so the same proof a Page's reference passes is applied to the bytes a caller
 * receives.
 *
 * THE PROOF IS THE READER'S. Name, zone confinement (`lstat` + `realpath`), regular non-empty file, byte ceiling, signature match, and — for an
 * SVG — no script, no event handler, no nested document, no external reference, no entity declaration. A file that fails any of them is a 404
 * with no body, so a hostile file is neither delivered nor distinguishable from one that is not there.
 *
 * THE HEADERS ARE THE OTHER HALF. A visitor can navigate to this URL, so the response carries a policy that makes the document inert even if a
 * browser were to interpret it: `default-src 'none'` (no fetch, no frame, no script), `sandbox` (no origin, no navigation, no form), `nosniff` (the
 * declared type is the only type), and an inline disposition (it is displayed, never downloaded under a name the caller chose).
 *
 * WHAT IT IS NOT. It does not publish anything, does not consult a Site, does not accept a path, and does not read outside `public/brand/`. A Site
 * still publishes a mark by *declaring* it; this route only decides whether the file a declaration names may be handed over.
 */
import { isUnoBrandFileName, readUnoBrandAsset } from "../../../../adapters/brand/uno-brand-asset";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** One refusal: no body, no detail, nothing cached. */
function absent(): Response {
  return new Response(null, {
    status: 404,
    headers: {
      "cache-control": "no-store",
      "content-security-policy": "default-src 'none'; sandbox",
      "x-content-type-options": "nosniff",
    },
  });
}

/**
 * Every branding byte a caller may receive.
 *
 * `IC3.1`: the first decision is the **public admission policy**, asked here exactly as the responder asks it. A filename the
 * public branding policy declares invalid — a nested path, a traversal, an upper-case or over-long name, an extension this
 * product does not serve — is refused at this boundary. The reader then proves the bytes. This route therefore cannot admit a
 * name the public policy refuses, whatever a caller reaches it through: the rewrite from `/brand/**`, or the direct address.
 */export async function GET(
  _request: Request,
  context: { readonly params: Promise<{ readonly file: string }> },
): Promise<Response> {
  const { file } = await context.params;
  if (!isUnoBrandFileName(file)) return absent();
  const asset = readUnoBrandAsset(process.cwd(), file);
  if (asset === null) return absent();
  return new Response(new Uint8Array(asset.bytes), {
    status: 200,
    headers: {
      "content-type": asset.type,
      // The bytes are proved inert by the reader; these headers bound what a browser may do with them anyway.
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      "content-disposition": "inline",
      "cross-origin-resource-policy": "same-site",
      "cache-control": "public, max-age=300",
      "x-content-type-options": "nosniff",
    },
  });
}

/** A `HEAD` asks the same question and receives the same answer, without a body. */
export async function HEAD(
  request: Request,
  context: { readonly params: Promise<{ readonly file: string }> },
): Promise<Response> {
  const response = await GET(request, context);
  return new Response(null, { status: response.status, headers: response.headers });
}

/** Every other method is refused by name. */
function refuseMethod(): Response {
  return new Response(null, {
    status: 405,
    headers: { allow: "GET, HEAD", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}

export function POST(): Response {
  return refuseMethod();
}

export function PUT(): Response {
  return refuseMethod();
}

export function PATCH(): Response {
  return refuseMethod();
}

export function DELETE(): Response {
  return refuseMethod();
}
