# Uno mark provenance — `UNO-WO-016 / R01`, revised by `S3`

**Audience:** the Owner, the Architect and any future maintainer. **Status:** records the origin,
digests and limits of the one brand asset installed by this order. It is not a trademark filing and not
an execution log.

## 1. What is installed

| Item | Value |
| --- | --- |
| Supplied artwork | `UNO_v1_25pct_fade.svg`, delivered by the Owner with the `S3` work order |
| Installed paths | Exactly three, and no other: `public/brand/uno-logo.svg`, `public/uno-logo.svg` and `src/app/icon.svg` |
| Site header emblem | `public/brand/uno-logo.svg`, painted by `next/image` with `unoptimized` in a 30 × 30 box beside the visible Site name, so the mark is decorative (`alt=""`, `aria-hidden="true"`) and the wordmark carries the name |
| Root demonstration surface | `public/uno-logo.svg`, the same bytes at the installation's own root path, where the mark is the only brand element and carries `alt="Foundation Uno"` |
| Site icon | The same bytes through the Site's declared `icon` slot, so the document links `rel="icon" href="/brand/uno-logo.svg" type="image/svg+xml"` |
| Installation icon route | `src/app/icon.svg`, served by the Next.js App Router icon route as `/icon.svg` for any surface that declares no icon of its own |
| Byte parity | Identical byte streams at all three paths: **8,189 bytes** each |
| SHA-256 | `968da2e5d9124f1b4a3dec7a2db1181676efab3ab7eec48a986005c682c46a4d` |
| Canvas | `viewBox="0 0 2048.000 2048.000"`, transparent, no raster, no font, no script |
| Opacity | The emblem group carries `opacity="0.75"` — the “25pct fade” in the supplied name |

## 2. Provenance — the Owner's own artwork, unaltered

The supplied file is installed **byte for byte**: no recolour, no redraw, no optimizer, no re-encode and
no new format. Its digest was verified against the work order (`968da2e5…`, 8,189 bytes) before the file
was copied to any path, and the same bytes are written to all three.

What the file contains, as delivered:

- the **Provelopment network emblem** — ten `<path>` definitions in one group, in its **original**
  `#C5161D`, so the network geometry and colour are the source's rather than a derivative's;
- one enlarged numeral `1` in **true black** `#000000`;
- a `<title>` naming the artwork (“Provelopment UNO emblem — v1 25pct fade”), a transparent canvas, and
  `opacity="0.75"` on the emblem group.

Every earlier mark is **superseded** and recorded once, as history, in §6. The tests refuse the
superseded colours and any 128-unit canvas, and pin the current asset by length, digest and its
supplied opacity.

## 3. Colour references

| Element | Value | Basis |
| --- | --- | --- |
| Network stroke and nodes | `#C5161D` | The supplied artwork's own colour, preserved |
| Numeral | `#000000` (true black) | The supplied artwork's own colour, preserved |
| Canvas | none | Transparent; no white plate and no background rectangle |
| Emblem group | `opacity="0.75"` | The supplied artwork's own opacity, preserved |

No CSS filter, gradient, animation or palette entry is introduced for the mark, and the stylesheet's
tokens are unchanged by this order: the header paints the artwork inside a 30 × 30 box and inherits the
document's own colour scheme around it.

## 4. Safety properties

The committed SVG contains no `<script>`, no event attribute, no `<foreignObject>`, no `<image>`, no
`href`/`xlink:href` remote reference, no embedded base64 payload, no external font and no filter URL —
and the product's own restricted-document validator (`validateUnoSvgArtwork`) admits every element and
attribute it does use. Both the readiness verifier and the brand/copy suite assert these properties and
prove their refusals against synthetic fixtures; the HTTP verifier re-checks the served bytes and their
digest, and `scripts/verify-f5-presentation.mjs` checks the real browser's icon and the served brand
bytes at both the root and a published Page.

## 5. Parity and replacement procedure

All three paths must remain **the same vector bytes**: any revision writes one file to every path in the
same change, and the tests fail if they diverge. A future authorized replacement should:

1. arrive with a new bounded work order naming `public/brand/uno-logo.svg`, `public/uno-logo.svg` and
   `src/app/icon.svg`;
2. state the intended digest and byte length, plus the licence or ownership basis;
3. update the pinned digest in `scripts/verify-vercel-readiness.mjs`,
   `scripts/verify-u01-http.mjs`, `tests/deployment/uno-brand-copy.test.mjs` and
   `tests/deployment/verify-vercel-readiness.test.mjs` in the same change;
4. keep the 30 × 30 header box, the decorative treatment beside the visible wordmark, and the
   `alt="Foundation Uno"` text where the mark is the root surface's only brand element;
5. replace §2 of this file rather than appending a second, conflicting narrative.

Until then, this file — the Owner's supplied emblem, installed unaltered — is the approved Uno mark.

## 6. Superseded artwork — history only

Nothing in this section is approved, current or installable. It is recorded once so a maintainer can
recognise a retired file, and so no future replacement can restore one of them while believing it is the
mark in force.

| Superseded item | Identity | Status |
| --- | --- | --- |
| Supplied source emblem | Provelopment `emblem.svg`, 7,938 bytes, SHA-256 `0512bfa323589990f3300203f5f1e89a6d2a9ebb2df30755fa466ad00f5ed8e0` | The Owner's original network geometry without a numeral; an input, never an installed asset |
| Green derivative | network recoloured `#1f6f6b`, 8,247 bytes, SHA-256 `bd804ce683824ad85852615b0e0a700badb80cf2cdff38dd642d9f1947d57d9c` | Withdrawn; replaced by the Owner's supplied `UNO_v1_25pct_fade.svg` |
| Interim charcoal numeral | `#36454f`, 8,250 bytes, SHA-256 `de749e41347a043691b3dd82ced90a2d53f80c240993057388cdfaee20a0a568` | Withdrawn |
| Concept mark | 128-unit canvas, `#101620` numeral | Withdrawn |

The tests refuse `#1f6f6b`, `#101620`, `#36454f` and any 128-unit canvas, so reinstating one of these
files fails the suite rather than passing quietly. Only the artwork described in §1 is served.

