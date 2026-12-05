/**
 * Foundation Uno — the reviewed runtime attribution the distribution states (`R2`).
 *
 * WHY THIS FILE EXISTS. The notice used to take each package's version from the committed lockfile and its licence from whatever string
 * `node_modules/<name>/package.json` happened to carry once the version agreed. That made the shipped attribution a fact about the *folder*, not about
 * the candidate: an absent licence became `UNSPECIFIED`, and a changed one was published as if it were verified. The notice may state no right nobody
 * reviewed, so the facts a release publishes live here — committed, versioned and reviewed with the candidate — and the packager must agree with them
 * exactly.
 *
 * HOW THESE FACTS WERE ESTABLISHED. Each row names the exact locked version and the **lockfile's own integrity digest** for that release, and the licence
 * that release's own `package.json` states. The candidate's committed `package.json` names the same four direct runtime packages; a change to that set,
 * to a version, or to a lockfile integrity requires an explicit, reviewed edit here — the packager refuses rather than trusting an installed string.
 *
 * WHAT THIS IS NOT. It is not a licence scanner, not a legal opinion and not a substitute for the dependency licences themselves. It is the reviewed set
 * of facts the generated `NOTICE.md` may repeat, with the provenance of each fact. Connect's own provenance is settled elsewhere
 * (`src/connect/PROVENANCE.md`) and is not part of this map.
 */

/** The record version the packager reads. A different record is refused rather than interpreted. */
export const RUNTIME_ATTRIBUTION_RECORD = 1;

/**
 * The reviewed attribution of every direct runtime dependency.
 *
 * Keyed by the package name exactly as the committed manifest declares it. `integrity` is the lockfile's digest for that exact release, so a row cannot
 * describe one version's licence while the lockfile resolves another's bytes.
 */
export const REVIEWED_RUNTIME_ATTRIBUTION = Object.freeze({
  "@vercel/analytics": Object.freeze({
    name: "@vercel/analytics",
    version: "2.0.1",
    integrity: "sha512-MTQG6V9qQrt1tsDeF+2Uoo5aPjqbVPys1xvnIftXSJYG2SrwXRHnqEvVoYID7BTruDz4lCd2Z7rM1BdkUehk2g==",
    license: "MIT",
    provenance: "Exact release package.json `license`, read from the pnpm-store install whose content digest is the lockfile integrity above.",
  }),
  next: Object.freeze({
    name: "next",
    version: "16.4.6",
    integrity: "sha512-QZJiYhaZLJMo2KpkQGQIwvmd79WVsAWeYIU554a8d7zArS3si/IRy3lBNV/rtYhE70oLwdLYhPAXLPx8HwcwtA==",
    license: "MIT",
    provenance: "Exact release package.json `license`, read from the pnpm-store install whose content digest is the lockfile integrity above.",
  }),
  react: Object.freeze({
    name: "react",
    version: "19.2.9",
    integrity: "sha512-RuLdAokXv3sRmZa2/N8QH0KmTBIgDKC+buRUikGqow31+mGSGidLCX2o4XFq8OV+xBFWfhM9DVgTq1PPHADH4w==",
    license: "MIT",
    provenance: "Exact release package.json `license`, read from the pnpm-store install whose content digest is the lockfile integrity above.",
  }),
  "react-dom": Object.freeze({
    name: "react-dom",
    version: "19.2.9",
    integrity: "sha512-YceU74W21fXEHszKBLj16MY0CmvpFKOs60iVrIyW/cCgOPsZJNaB6GVJEtIUqt6AG6EjzKLui5lPRrxAeS328Q==",
    license: "MIT",
    provenance: "Exact release package.json `license`, read from the pnpm-store install whose content digest is the lockfile integrity above.",
  }),
});

/** When and against what the map above was last reviewed. A release states this so an adopter can see the review, not just the result. */
export const RUNTIME_ATTRIBUTION_REVIEW = Object.freeze({
  reviewed: "2026-12-04",
  scope: "the four direct runtime dependencies of provelopment-foundation-uno 0.1.0",
});
