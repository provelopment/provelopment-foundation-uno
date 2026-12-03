# Media: external providers and owned playback

## What this is

`F2` reconciles Uno's media capability against the pinned Foundation reference, corrects what was wrong, and proves both halves through the
served Page: the **consent-gated external embed** and the **owned native player** with its poster, caption track, image, gallery and
carousel.

## Reconciliation, by evidence

The reference was read where it is held locally (`provelopment/00.foundation-template`, `src/core/video*`, `modules/…`, the provider
adapters and the site video component). Uno's implementation was then read and exercised. Three different dispositions came out of that,
and they are recorded as three different things rather than as one claim of parity.

| Finding | Disposition |
| --- | --- |
| Four providers with exact identifier grammars, fixed HTTPS endpoints and one refusal vocabulary | **Already present, preserved.** `src/core/video/uno-video-embeds.ts` validates the provider literal exactly, then the identifier against that provider's own grammar, and constructs the endpoint itself. Nothing is trimmed, decoded or repaired. |
| Keyless, privacy-preserving endpoints (`youtube-nocookie`, Vimeo `dnt=1`) | **Already present, preserved.** Both are in the constructed URL, not a query an author can edit. |
| Consent before any provider connection | **Present in the island, unverified end to end.** The island mounts the frame only inside the activation handler, but no gate had ever watched the *network*. `F2` adds that gate. |
| Vimeo privacy hash for an unlisted video | **Present at both layers** — the policy's `vimeoHash` and the module's authored `privacyHash` — and now proved with a hash in the served Page. |
| Caption track language | **Defect, corrected.** The renderer emitted `srclang="en"` for every track in every locale. That is a false statement about the cues to a screen reader. A native video now requires `captionsLang` (a closed BCP-47 shape) and may carry `captionsLabel`; the document refuses a missing or malformed tag. |
| Focus after "Unload video" | **Defect, corrected.** The handler called `activateRef.current?.focus()` while the activation control was unmounted, so focus fell to the document root. The return is now committed in an effect, and the gate proves it. |
| Owned purposes (`image`, `video`, `poster`, `captions`), zones, signature checks, byte caps, owner-qualified capsule | **Already present, preserved.** `uno-owned-media.ts` and the confined reader own this; `F2` changes none of it. |
| Media locator authority (`/uno-media/<pagePath>/<occurrence>`) | **Already present, preserved**, and now proved to refuse an occurrence the Page never declared. |
| Carousel and gallery semantics (list, figures, live counter, real buttons) | **Already present, preserved**; keyboard operation is now proved in a browser rather than asserted in markup. |
| Reference `business-info`-style address/structured-data surfaces, provider SDKs, an embedded map or player chrome | **Outside this migration.** Presentation shell, SEO and structured data are separate migrations; none of them was started here. |
| Localised media-control copy ("Previous image", "Image 1 of 2") | **Known deficiency, not fixed.** The platform's localisation contract currently covers contact copy only; extending it to media controls is its own change and would have widened this migration into the presentation shell. Recorded, not hidden. |

## Migrating a declaration that predates `captionsLang`

`F2` made `captionsLang` required, which was correct and which broke documents authored before it. `F3` adds the documented way out:

```
node scripts/migrate-f3-captions-language.mjs                      # list the debt, write nothing
node scripts/migrate-f3-captions-language.mjs --set home#clip=en  # one section, one language
node scripts/migrate-f3-captions-language.mjs --default de        # every listed section, one stated language
```

The list form exits non-zero while any native video is unlabelled, so a pipeline sees the debt instead of a passing build. The tool never
guesses: there is no inference from the locale directory, the Page or a default, because each of those derives a claim about the cues from a
name that does not describe them. Both writing forms validate the tag with the same pattern the document validator applies, so a value the
tool writes can never be one the product refuses. `--default` exists because an installation whose content really is all in one language can
say so once — explicitly, and in its own commit.

## The consent contract, precisely

Before the visitor decides:

- the Page contains no `<iframe>`, and no `src`, `poster`, `srcset`, `<link rel=preconnect|dns-prefetch|prefetch|preload>` or `<script>`
  pointing at a provider;
- the provider's URL may still appear as an ordinary `<a href>` fallback — a link is a promise the visitor has not made, and naming a
  destination is not contacting it;
- no provider request is made. The gate proves this by intercepting every off-loopback request and recording it, so "no request" is an
  observation rather than a reading of markup.

After activation, exactly one request is attempted — the fixed embed URL of the control that was used — and the frame is mounted with
`sandbox="allow-scripts allow-same-origin allow-presentation"`, `allow="fullscreen; encrypted-media; picture-in-picture"`,
`referrerPolicy="strict-origin-when-cross-origin"` and `loading="lazy"`. Unloading removes the frame, returns focus, and fetches nothing
further. Consent is never persisted: no cookie, no storage, no analytics event.

## Verification

`pnpm test:media` — **65 checks** over a real production build, a real HTTP server and Chromium:

- four provider destinations, each behind one activation control, each with its own fixed endpoint as the fallback;
- no frame, no provider resource, no third-party resource hint before the decision, and no request attempted;
- keyboard activation of a control (Tab, then Enter) mounting exactly that provider's URL, sandboxed;
- unload removing the frame, returning focus, and attempting nothing further;
- an unknown provider refusing the document rather than repairing an embed;
- the native player with `controls`, `playsinline`, `preload="metadata"`, an authored `aria-label`, an owned poster and a single
  `<track kind="captions" default srclang="de" label="Untertitel">`;
- the poster and the caption track fetched from the real media route, proved to be a real PNG and real WebVTT;
- two undeclared media occurrences refused with `404`;
- an image with an authored alternative, a gallery as a real list, and a carousel advanced from the keyboard with its live position;
- the committed Home document restored byte-for-byte and every fixture asset removed.

Nothing in this gate reaches a provider: off-loopback requests are aborted at the interception layer, so the gate reports what the browser
*would* request. No hostname is resolved, and no provider is a dependency of CI.
