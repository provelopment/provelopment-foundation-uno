#!/usr/bin/env node
/**
 * Foundation Uno — bootstrap governance validator.
 *
 * Dependency-free. `validateBootstrap(root)` is a pure function over the filesystem:
 * it reads, never writes, and returns an array of human-readable issue strings. An
 * empty array means the scaffold is correct.
 *
 * This validator verifies the `.docs/` 5-role burn-down governance scaffold, the
 * tested `docs/` product documentation entry points, licence, workspace hygiene
 * exclusions, and credential/private-path screening.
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
 */
export const REQUIRED_FILES = Object.freeze([
  'README.md',
  'AGENTS.md',
  'LICENSE',
  '.gitignore',
  '.docs/operating-procedure.md',
  '.docs/00-master-plan/master-plan.md',
  '.docs/01-architecture/architecture.md',
  '.docs/state-ledger.md',
  '.docs/templates/master-plan-template.md',
  '.docs/templates/milestone-template.md',
  '.docs/templates/work-order-template.md',
  '.docs/templates/execution-report-template.md',
  '.docs/templates/review-report-template.md',
  '.docs/templates/audit-report-template.md',
  // Product documents that gates read: the operator runbook (R2) and the two provenance ledgers.
  'docs/operations/connect-mail.md',
  'docs/provenance/source-inventory.md',
  'docs/provenance/u04-family-parity.md',
  '.github/workflows/verify-bootstrap.yml',
  'tests/bootstrap.test.mjs',
]);

/**
 * Required directories under the `.docs/` burn-down governance tree.
 */
export const REQUIRED_GOVERNANCE_DIRS = Object.freeze([
  '.docs/00-master-plan/milestones',
  '.docs/01-architecture/adrs',
  '.docs/02-work-orders/active',
  '.docs/02-work-orders/archive',
  '.docs/03-execution/reports',
  '.docs/04-reviews/reports',
  '.docs/05-audits/reports',
  '.docs/templates',
]);

/** Product documentation trees: published, and therefore credential-screened like governance documents. */
export const PRODUCT_DOCUMENTATION_DIRS = Object.freeze(['docs']);

/**
 * Root public prose that must never carry secrets or a machine-specific private path.
 */
export const PUBLIC_DOCUMENTS = Object.freeze([
  'README.md',
  'AGENTS.md',
  'OPERATIONS.md',
  'docs/provenance/source-inventory.md',
]);

/** Paths that must not exist at all: retired legacy governance, Hub/Spoke data, and copied upstream runtime. */
export const FORBIDDEN_PATHS = Object.freeze([
  {
    path: '.documents',
    issue:
      'legacy .documents/ governance tree must be retired; use .docs/ burn-down governance (found .documents)',
  },
  {
    path: 'deployment/spokes.json',
    issue:
      'Hub/Spoke deployment data must not enter Uno (found deployment/spokes.json)',
  },
  {
    path: 'deployment/spokes',
    issue:
      'the upstream Spoke deployment tree must not be copied into Uno (found deployment/spokes/)',
  },
  {
    path: '00.foundation-template',
    issue:
      'a copy of the upstream template must not exist inside the Uno root (found 00.foundation-template)',
  },
  {
    path: 'src/core/efs/publication.ts',
    issue:
      'upstream Foundation runtime source must not be copied into Uno (found src/core/efs/publication.ts)',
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
  {
    label: 'missing-governance-link',
    ok: (body) =>
      /seaop\/communication/.test(body) &&
      /\.docs\/plan\.md/.test(body) &&
      /\.docs\/execution-plan\.md/.test(body),
  },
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
]);

/**
 * Evaluate the durable README truth rules against one README body.
 *
 * The superseded-claim screen is deliberately evaluated here and nowhere in `README_TRUTH_RULES`:
 * a rule would repeat the same finding, so a README carrying one obsolete phrase would report two
 * diagnostics for one defect. Each superseded claim is named exactly once, by its own wording.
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

function isDirectory(path) {
  try {
    return statSync(path).isDirectory();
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
 * True when one `.gitignore` rule screens the whole `.docs` governance tree.
 *
 * An exact `.docs` rule is not the only shape that hides the tree: a wildcard rule such as
 * `.docs/**`, `.docs/*` or `/.docs/**` screens every document inside it just as completely, and a
 * prefix wildcard (`.docs*`) screens it too. Only the leading path segment is matched, so a rule
 * that targets one named document (`.docs/templates/*.md`) is left alone — it hides a file, it does
 * not hide the authority.
 */
function screensGovernanceTree(rule) {
  const [head, ...tail] = rule.split('/');
  const namesGovernanceTree = head === '.docs' || /^\.docs\*+$/u.test(head);
  if (!namesGovernanceTree) return false;
  const remainder = tail.join('/');
  return remainder === '' || /^\*+(?:\/\*+)*$/u.test(remainder);
}

/**
 * Validate the Foundation Uno governance and bootstrap scaffold.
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

  // --- 1. Required files and governance directories exist ---------------------
  for (const rel of REQUIRED_FILES) {
    if (!isNonEmptyFile(at(rel))) {
      issues.push(`missing, not a regular file, or empty: ${rel}`);
    }
  }
  for (const rel of REQUIRED_GOVERNANCE_DIRS) {
    if (!isDirectory(at(rel))) {
      issues.push(`missing required governance directory: ${rel}`);
    }
  }

  // --- 2. README states the durable public truth, not a frozen stage ----------
  const readme = text('README.md');
  if (readme) {
    for (const { issue } of README_TRUTH_ISSUES(readme)) issues.push(issue);
  }

  // --- 3. The licence is the real Apache-2.0 text -----------------------------
  const license = text('LICENSE');
  if (license) {
    if (!license.includes('Apache License')) {
      issues.push('LICENSE must contain the Apache License text');
    }
    if (!license.includes('Version 2.0')) {
      issues.push('LICENSE must contain "Version 2.0" (Apache License, Version 2.0)');
    }
  }

  // --- 4. Governance stays trackable; scratch and worktrees stay screened -----
  if (isNonEmptyFile(at('.gitignore'))) {
    const rules = gitignoreRules(text('.gitignore'));

    const screenings = rules.filter(screensGovernanceTree);
    if (screenings.length > 0) {
      issues.push(
        'the .docs tree must stay trackable: nothing may screen the internal governance tree wholesale ' +
          `(found ${screenings.map((rule) => `"${rule}"`).join(', ')})`,
      );
    }
    if (!rules.includes('.temp')) {
      issues.push('.gitignore must exclude .temp (agent task scratch)');
    }
    if (!rules.includes('.working-trees')) {
      issues.push('.gitignore must exclude .working-trees (Owner-authorised worktree isolation)');
    }
  }

  // --- 5. No retired .documents/, no Hub/Spoke data, no copied upstream source -
  for (const { path: rel, issue } of FORBIDDEN_PATHS) {
    if (existsSync(at(rel))) {
      issues.push(issue);
    }
  }

  // --- 6. Published and governance documents carry no secrets or private paths -
  const discovered = [];
  const walkMarkdown = (dir) => {
    for (const entry of readdirSync(at(dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walkMarkdown(rel);
      else if (entry.isFile() && /\.md$/i.test(entry.name)) discovered.push(rel);
    }
  };
  try {
    if (existsSync(at('.docs'))) walkMarkdown('.docs');
  } catch {
    issues.push('.docs is not readable');
  }
  for (const dir of PRODUCT_DOCUMENTATION_DIRS) {
    try {
      if (existsSync(at(dir))) walkMarkdown(dir);
      else issues.push(`product documentation is missing: ${dir}`);
    } catch {
      issues.push(`product documentation is not readable: ${dir}`);
    }
  }
  for (const rel of new Set([...PUBLIC_DOCUMENTS, ...discovered])) {
    if (!existsSync(at(rel))) continue;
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
        `${REQUIRED_FILES.length} required files present, ${REQUIRED_GOVERNANCE_DIRS.length} governance directories verified, ` +
        'licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, ' +
        'no credential or private-path leaks.\n',
    );
    return 0;
  }

  process.stderr.write(`verify-bootstrap: ${issues.length} issue(s) found in ${resolve(root)}\n`);
  for (const issue of issues) {
    process.stderr.write(`  - ${issue}\n`);
  }
  process.stderr.write('verify-bootstrap: FAILED - the governance scaffold is not in its intended state.\n');
  return 1;
}

const invokedPath = process.argv[1];
if (invokedPath && import.meta.url === pathToFileURL(resolve(invokedPath)).href) {
  process.exitCode = main();
}
