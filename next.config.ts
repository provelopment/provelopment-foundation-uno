import type { NextConfig } from 'next';

/**
 * Foundation Uno — minimal U01 Next.js configuration.
 *
 * Intentionally tiny. No external loader, no environment publishing, no Connect hook,
 * no analytics and no redirect/rewrite/proxy rules: this baseline serves one non-indexable
 * technical placeholder and nothing else.
 *
 * `experimental.globalNotFound` (Next 16, supported) is the one addition of `UNO-WO-029 / R01`. The
 * App Router now has two root layouts — the `(demo)` demonstration and the `(site)` published Page —
 * so an address that matches no route needs one explicit global 404 document rather than a root
 * layout. It changes no routing: nothing is rewritten, redirected, exported or resolved from the
 * environment, and an unknown address stays a real status 404.
 *
 * `outputFileTracingIncludes` (`UNO-WO-033 / R01`) is the *bounded* half of the file-tracing fix. The
 * confined EFS reader now reads its authored content through a statically scoped prefix, so the build
 * no longer traces the whole repository into the server payload — but the two fixed declarations and the
 * authored content are then no longer discovered by static analysis either. They are therefore listed
 * here, explicitly and narrowly, for exactly the three server routes that read them at runtime. Nothing
 * else is included: no `.docs/`, no `.working-trees/`, no `.temp/`, no test harness, no parent or
 * sibling path, and no wildcard that could reach them. A build whose tracing misses this list is
 * refused rather than shipped.
 */
const UNO_DEPLOYMENT_INPUTS = [
  './deployment/efs/manifest.json',
  './deployment/uno.config.json',
  './deployment/site.config.json',
  './deployment/efs/content/**/*.md',
  './deployment/efs/content/**/*.json',
  './deployment/i18n/**/*.json',
  './deployment/actions.config.json',
];

/**
 * The four owned-media zone roots (`UNO-WO-040 / R01`). Each is a *named* root, not a wildcard over `deployment/**` or
 * `public/**`: the page route needs them to render an accepted JSON Page's media, and the media route needs them to read
 * one already-authorised occurrence. A build where this list is missing, widened or ineffective is refused,
 * so the bounded tracing stays provable rather than promised.
 */
const UNO_MEDIA_ZONE_INPUTS = [
  './deployment/efs/capsule/**/*',
  './deployment/content/assets/**/*',
  './public/platform/**/*',
  './public/_uno-generated/**/*',
];

/**
 * The verification composition inputs (`U02`, registry inversion step 3).
 *
 * These are **build** inputs, not operational controls: Next inlines the two literals into the server bundle, so a running
 * deployment cannot change which capabilities its build composes. A production build, where both variables are unset,
 * composes no extension at all — the approved twenty-two and nothing else. `scripts/verify-u04-module-extension.mjs`
 * builds a verification artifact by setting them, and proves the same production composition path serves it.
 */
const UNO_VERIFICATION_COMPOSITION = {
  UNO_BUILD_VERIFICATION_EXTENSIONS: process.env.UNO_VERIFICATION_EXTENSIONS ?? '',
  UNO_BUILD_VERIFICATION_DISABLED: process.env.UNO_VERIFICATION_DISABLED ?? '',
};

/**
 * Foundation Uno — temporary staging crawler exclusion (`UNO-HOST-01C` `C0`).
 *
 * Build-time only: the value is captured into the build output, so a runtime-set flag changes nothing. It is off unless the
 * operator states the literal `1`, so every production build, every CI build and every existing installation emits exactly
 * what it emitted before: an empty `headers()` result and an empty `headers` array in `routes-manifest.json`.
 */
const UNO_DEPLOYMENT_NOINDEX = process.env.UNO_DEPLOYMENT_NOINDEX === '1';

const nextConfig: NextConfig = {
  env: UNO_VERIFICATION_COMPOSITION,
  devIndicators: false,
  /**
   * One build-time-gated response header for the whole origin, or nothing at all.
   *
   * `UNO-HOST-01C` `C0`: a temporary staging rehearsal has no platform-level response-header control, so the exclusion an
   * operator requires must come from the build. With the flag unset this returns `[]` — an empty array, not an absent
   * function — and emits no headers entry, so routing and responses are byte-for-byte those of the unmodified configuration.
   * With it set at build time, every path carries the one crawler-guidance header below. It adds no route, redirect,
   * rewrite, trace input or metadata, and it is not access control: it tells a crawler not to index, and nothing more.
   */
  async headers() {
    if (!UNO_DEPLOYMENT_NOINDEX) return [];
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
  experimental: {
    globalNotFound: true,
  },
  /**
   * `RR3-BR1`: the whole branding namespace is mediated **before** the filesystem.
   *
   * `public/brand/` is a public directory, so Next answers an existing file there itself — a nested path, a text file, a document
   * dropped beside the artwork — with no proof of what is being delivered. A `beforeFiles` rewrite runs ahead of that filesystem
   * step, so *every* `/brand/**` request reaches the one route that validates the bytes, and it can only leave as a proved asset or a
   * bodiless 404. The route receives the whole remainder as one parameter and refuses anything that is not a single flat admitted name.
   *
   * This is the only routing rule the product declares: any other `rewrites` or `redirects` entry, or a second rule
   * inside this one, is refused.
   */
  async rewrites() {
    return {
      beforeFiles: [{ source: '/brand/:path*', destination: '/api/brand/:path*' }],
      afterFiles: [],
      fallback: [],
    };
  },
  outputFileTracingIncludes: {
    // The refusal responder (`src/proxy.ts`) makes the *same* serving decision as the Page, and on a hosting platform it is
    // bundled separately from the Page. It therefore needs the declarations itself: without them the decision cannot be made at
    // all, and every published address would answer 404 while the demonstration root still served. Both keys are declared because
    // the bundler names this bundle by its source file, and a missing key is silent.
    '/proxy': UNO_DEPLOYMENT_INPUTS,
    '/middleware': UNO_DEPLOYMENT_INPUTS,
    '/[...segments]': [...UNO_DEPLOYMENT_INPUTS, ...UNO_MEDIA_ZONE_INPUTS],
    '/sitemap.xml': UNO_DEPLOYMENT_INPUTS,
    '/robots.txt': UNO_DEPLOYMENT_INPUTS,
    '/api/uno-health': UNO_DEPLOYMENT_INPUTS,
    // `UNO-HOST-01A`: the readiness endpoint proves an eligible public Home from the declarations and the authored Home source, so its own
    // bundle must carry exactly those inputs — the same deployment-input list as the health route, and deliberately **not** the media zone,
    // because readiness resolves no media.
    '/api/uno-ready': UNO_DEPLOYMENT_INPUTS,
    '/_not-found': UNO_DEPLOYMENT_INPUTS,
    // `F5`: the one address that records an explicit language choice plans the same discovery as every other public surface, so it
    // needs the same declarations in its own bundle.
    '/uno-language/[...target]': UNO_DEPLOYMENT_INPUTS,
    '/uno-theme/[...target]': UNO_DEPLOYMENT_INPUTS,
    '/uno-layout/[...target]': UNO_DEPLOYMENT_INPUTS,
    '/uno-media/[...segments]': [...UNO_DEPLOYMENT_INPUTS, ...UNO_MEDIA_ZONE_INPUTS],
  },
};

export default nextConfig;
