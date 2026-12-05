#!/usr/bin/env node
/**
 * Foundation Uno — U00 bootstrap validator.
 *
 * Dependency-free. `validateBootstrap(root)` is a pure function over the filesystem:
 * it reads, never writes, and returns an array of human-readable issue strings. An
 * empty array means the scaffold is correct.
 *
 * This validator answers one question only: "is this repository still the intended
 * U00 project scaffold, and has nothing private or out-of-scope slipped in?"
 *
 * It does NOT build, test or evaluate a Next.js application. There is no application
 * at U00. It proves a governance scaffold, nothing about runtime behaviour.
 *
 * Usage:
 *   node scripts/verify-bootstrap.mjs          # validates this checkout
 *   import { validateBootstrap } from './scripts/verify-bootstrap.mjs'
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Files that must exist, be ordinary files, and be non-empty.
 *
 * `MCA-IA`: the required set is the canonical documentation entry points — the agent entry point, the durable architecture, the
 * current assignment and the MCA procedure — not the retired U00 SOP and plan slots. A validator that insisted on a retired path
 * would have to be satisfied by a compatibility stub, which turns a check into an obstacle.
 */
export const REQUIRED_FILES = Object.freeze([
  'README.md',
  'AGENTS.md',
  'LICENSE',
  '.gitignore',
  '.documents/architecture.md',
  '.documents/mca-sop.md',
  '.documents/plan/wip-plan.md',
  // `MCA-IA`: the product documents a *gate* reads. The operator runbook is asserted by the R2 test, the two provenance ledgers by
  // the family-consent gate and its unit test, so a release or a checkout that dropped them would fail verification rather than
  // quietly lose the record of what was adopted and on what terms.
  'docs/operations/connect-mail.md',
  'docs/provenance/source-inventory.md',
  'docs/provenance/u04-family-parity.md',
  '.github/workflows/verify-bootstrap.yml',
  'tests/bootstrap.test.mjs',
]);

/**
 * The operating documentation, exactly.
 *
 * `AGENTS.md` states the model: `.documents/` holds these eight files and nothing else, while product design, operator and
 * provenance documents live under `docs/`. The rule is checked in both directions — a missing entry is refused, and so is any
 * additional file, because a legacy subtree (a retired plan slot, an SOP stub, a report/evidence folder) is exactly how the
 * structure decays back into an archive nobody reads.
 */
export const CANONICAL_DOCUMENTS = Object.freeze([
  '.documents/architecture.md',
  '.documents/mca-sop.md',
  '.documents/execution-report.md',
  '.documents/plan/master-plan.md',
  '.documents/plan/delivery-plan.md',
  '.documents/plan/wip-plan.md',
  '.documents/plan/future-plan.md',
  '.documents/plan/history/accepted.md',
]);

/** Product documentation trees: published, and therefore credential-screened like the operating documents. */
export const PRODUCT_DOCUMENTATION_DIRS = Object.freeze(['docs']);

/**
 * Public prose that must never carry secrets or a machine-specific private path.
 * Scoped to published documents, where a leak would realistically occur.
 */
export const PUBLIC_DOCUMENTS = Object.freeze([
  'README.md',
  'AGENTS.md',
  'OPERATIONS.md',
  '.documents/architecture.md',
  '.documents/mca-sop.md',
  '.documents/execution-report.md',
  'docs/provenance/source-inventory.md',
]);

/** Paths that must not exist at all: Hub/Spoke data and copied upstream runtime. */
export const FORBIDDEN_PATHS = Object.freeze([
  {
    path: 'deployment/spokes.json',
    issue:
      'Hub/Spoke deployment data must not enter the U00 scaffold (found deployment/spokes.json)',
  },
  {
    path: 'deployment/spokes',
    issue:
      'the upstream Spoke deployment tree must not be copied into U00 (found deployment/spokes/)',
  },
  {
    path: '00.foundation-template',
    issue:
      'a copy of the upstream template must not exist inside the Uno root (found 00.foundation-template)',
  },
  {
    path: 'src/core/efs/publication.ts',
    issue:
      'upstream Foundation runtime source must not be copied at U00 (found src/core/efs/publication.ts)',
  },
]);

/**
 * Shapes that indicate a real credential leak, and machine-specific private paths.
 * Assembled from fragments so this file can never match itself.
 */
const CREDENTIAL_PATTERNS = Object.freeze([
  { label: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'GitHub token', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  {
    label: 'GitHub fine-grained token',
    // Assembled at runtime so no token-shaped literal appears in this file.
    re: new RegExp(['github', 'pat'].join('_') + '_[A-Za-z0-9_]{20,}'),
  },
  { label: 'Slack token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { label: 'OpenAI-style secret key', re: /\bsk-[A-Za-z0-9]{32,}\b/ },
  {
    label: 'PEM private key block',
    re: new RegExp(['BEGIN', 'PRIVATE KEY'].join('[ -]')),
  },
  { label: 'JSON Web Token', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./ },
]);

const PRIVATE_PATH_PATTERNS = Object.freeze([
  { label: 'Windows user-profile path', re: /[A-Za-z]:[\\/]{1,2}Users[\\/]{1,2}/ },
  { label: 'WSL Windows-mount path', re: /[\\/]mnt[\\/][a-z][\\/]/ },
]);

/** Read a file with line endings normalised, so assertions are platform-independent. */
function readText(path) {
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

/**
 * Durable public truth rules for `README.md`.
 *
 * The README is not a status log: progress authority is current `main` plus the single execution
 * report, the repository is a technical baseline, and no declaration or passing test may be read as
 * a published website, release or deployment. Both this validator and the architecture gate consume
 * this list, so the two gates cannot drift apart. Superseded stage wording is refused so an old
 * claim cannot come back and quietly contradict the current governance contract.
 */
export const OBSOLETE_README_CLAIMS = Object.freeze([
  'not implemented yet',
  'projected Page header',
  'exactly one public Site',
  'one selected public Site',
  'U01 remains open',
  'U03 is open',
  'Node.js 24',
]);

export const README_TRUTH_RULES = Object.freeze([
  { label: 'missing-baseline', ok: (body) => /technical baseline/i.test(body) },
  {
    label: 'missing-progress-authority',
    ok: (body) => body.includes('provelopment/provelopment-foundation-uno'),
  },
  { label: 'missing-current-main', ok: (body) => /current\s+`?main\b/i.test(body) },
  { label: 'missing-report-link', ok: (body) => /execution-report\.md/.test(body) },
  {
    label: 'missing-publication-disclaimer',
    ok: (body) => /does not establish a published website/i.test(body),
  },
  {
    label: 'missing-release-disclaimer',
    ok: (body) => /does not authorize (a )?release or deployment/i.test(body),
  },
  { label: 'published-website-claim', ok: (body) => !/is a published (Uno )?website/i.test(body) },
  {
    label: 'pinned-commit',
    ok: (body) => !/(?=[0-9a-f]*[0-9])[0-9a-f]{7,40}/.test(body),
  },
  {
    label: 'obsolete-claim',
    ok: (body) =>
      !OBSOLETE_README_CLAIMS.some((claim) => body.toLowerCase().includes(claim.toLowerCase())),
  },
]);

/**
 * Evaluate the durable README truth rules against one README body.
 *
 * @param {string} body normalised README text
 * @returns {Array<{ label: string, issue: string }>} violations; empty when the README is truthful
 */
export function README_TRUTH_ISSUES(body) {
  const issues = [];
  for (const { label, ok } of README_TRUTH_RULES) {
    if (!ok(body)) {
      issues.push({ label, issue: `README.md violates the durable truth rule (${label})` });
    }
  }
  for (const claim of OBSOLETE_README_CLAIMS) {
    if (body.toLowerCase().includes(claim.toLowerCase())) {
      issues.push({
        label: 'obsolete-claim',
        issue: `README.md must not reintroduce the superseded claim (${claim})`,
      });
    }
  }
  return issues;
}

function isNonEmptyFile(path) {
  try {
    return statSync(path).isFile() && readFileSync(path).length > 0;
  } catch {
    return false;
  }
}

/** Return the ignore rules of a .gitignore as bare, slash-trimmed values. */
function gitignoreRules(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => line.replace(/^\/+/, '').replace(/\/+$/, ''));
}

/**
 * Validate the Foundation Uno U00 bootstrap scaffold.
 *
 * @param {string} root absolute path to the Uno project root
 * @returns {string[]} descriptive issues; empty when the scaffold is correct
 */
export function validateBootstrap(root) {
  const issues = [];

  if (typeof root !== 'string' || root.trim() === '') {
    return ['root must be a non-empty path string'];
  }

  const base = resolve(root);
  if (!existsSync(base)) {
    return [`root does not exist: ${base}`];
  }
  try {
    if (!statSync(base).isDirectory()) {
      return [`root is not a directory: ${base}`];
    }
  } catch {
    return [`root is not readable: ${base}`];
  }

  const at = (rel) => resolve(base, rel);
  const text = (rel) => {
    try {
      return readText(at(rel));
    } catch {
      return '';
    }
  };

  // --- 1. Required files exist, are ordinary files, and are non-empty ----------
  for (const rel of REQUIRED_FILES) {
    if (!isNonEmptyFile(at(rel))) {
      issues.push(`missing, not a regular file, or empty: ${rel}`);
    }
  }

  // --- 2. README states the durable public truth, not a frozen stage ----------
  const readme = text('README.md');
  if (readme) {
    for (const { issue } of README_TRUTH_ISSUES(readme)) issues.push(issue);
  }

  // --- 4. The licence is the real Apache-2.0 text -----------------------------
  const license = text('LICENSE');
  if (license) {
    if (!license.includes('Apache License')) {
      issues.push('LICENSE must contain the Apache License text');
    }
    if (!license.includes('Version 2.0')) {
      issues.push('LICENSE must contain "Version 2.0" (Apache License, Version 2.0)');
    }
  }

  // --- 5. Documentation stays trackable, and task scratch stays screened ---------
  if (isNonEmptyFile(at('.gitignore'))) {
    const rules = gitignoreRules(text('.gitignore'));

    // `MCA-IA`: the documentation *is* the repository's published authority, so a rule that screened the
    // whole tree would hide exactly what the entry point tells a reader to fetch. Scratch keeps its own
    // bounded exclusion instead, and it is the only permanent local exclusion the model needs.
    if (rules.includes('.documents')) {
      issues.push(
        'the .documents tree must stay trackable: nothing may screen the published documentation wholesale',
      );
    }
    if (!rules.includes('.temp')) {
      issues.push('.gitignore must exclude .temp (agent task scratch)');
    }
  }

  // --- 5b. The operating documentation is exactly the canonical eight files ---
  for (const rel of CANONICAL_DOCUMENTS) {
    if (!isNonEmptyFile(at(rel))) {
      issues.push(`missing, not a regular file, or empty: ${rel}`);
    }
  }
  // The converse rule: nothing else may live under `.documents/`. A retired subtree is refused by name so the diagnostic says what
  // to remove instead of leaving a reader to guess which of several historical folders is the offending one.
  const documented = new Set(CANONICAL_DOCUMENTS);
  const strayDocuments = [];
  const walkDocuments = (dir) => {
    for (const entry of readdirSync(at(dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walkDocuments(rel);
      else if (!documented.has(rel)) strayDocuments.push(rel);
    }
  };
  try {
    if (existsSync(at('.documents'))) walkDocuments('.documents');
  } catch {
    issues.push('.documents is not readable');
  }
  for (const rel of strayDocuments) {
    issues.push(
      `.documents must hold exactly the ${CANONICAL_DOCUMENTS.length} canonical files; product documentation belongs under docs/: ${rel}`,
    );
  }

  // --- 6. No Hub/Spoke data and no copied upstream source ---------------------
  for (const { path: rel, issue } of FORBIDDEN_PATHS) {
    if (existsSync(at(rel))) {
      issues.push(issue);
    }
  }

  // --- 7. Published documents carry no secrets or private machine paths -------
  const published = [];
  const walkMarkdown = (dir) => {
    for (const entry of readdirSync(at(dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walkMarkdown(rel);
      else if (entry.isFile() && /\.md$/i.test(entry.name)) published.push(rel);
    }
  };
  try {
    if (existsSync(at('.documents/plan'))) walkMarkdown('.documents/plan');
  } catch {
    issues.push('.documents/plan is not readable');
  }
  // `MCA-IA`: product documentation is published with the repository exactly as the operating documents are, so it is screened by the
  // same rules. A provenance ledger is prose too, and prose is where a copied token or a local path survives review.
  for (const dir of PRODUCT_DOCUMENTATION_DIRS) {
    try {
      if (existsSync(at(dir))) walkMarkdown(dir);
      else issues.push(`product documentation is missing: ${dir}`);
    } catch {
      issues.push(`product documentation is not readable: ${dir}`);
    }
  }
  for (const rel of [...PUBLIC_DOCUMENTS, ...published]) {
    if (!existsSync(at(rel))) continue; // optional documents are skipped when absent
    const body = text(rel);
    for (const { label, re } of CREDENTIAL_PATTERNS) {
      if (re.test(body)) {
        issues.push(`public document may contain a credential (${label}): ${rel}`);
      }
    }
    for (const { label, re } of PRIVATE_PATH_PATTERNS) {
      if (re.test(body)) {
        issues.push(
          `public document must not contain a machine-specific private path (${label}): ${rel}`,
        );
      }
    }
  }

  return issues;
}

/** Run the validator against a checkout and print a diagnostic summary. */
export function main(root = process.cwd()) {
  const issues = validateBootstrap(root);
  if (issues.length === 0) {
    process.stdout.write(
      'verify-bootstrap: OK - ' +
        `${REQUIRED_FILES.length} required files present, ${CANONICAL_DOCUMENTS.length} canonical operating documents, ` +
        'licence verified, private files screened, no Hub/Spoke data, ' +
        'no credential or private-path leaks.\n',
    );
    return 0;
  }

  process.stderr.write(`verify-bootstrap: ${issues.length} issue(s) found in ${resolve(root)}\n`);
  for (const issue of issues) {
    process.stderr.write(`  - ${issue}\n`);
  }
  process.stderr.write('verify-bootstrap: FAILED - the U00 scaffold is not in its intended state.\n');
  return 1;
}

// CLI entry point only when executed directly: importing this module (as the tests do)
// must never validate the current working directory as a side effect.
const invokedPath = process.argv[1];
if (invokedPath && import.meta.url === pathToFileURL(resolve(invokedPath)).href) {
  process.exitCode = main();
}
