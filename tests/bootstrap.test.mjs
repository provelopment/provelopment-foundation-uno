/**
 * Foundation Uno — bootstrap governance tests.
 *
 * Dependency-free: Node's built-in test runner and assertions only, no packages.
 *
 * Every fixture is created inside this repository's own ignored `.temp/` directory and
 * removed when the suite ends. Nothing is written outside the Uno root.
 */

import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { REQUIRED_GOVERNANCE_DIRS, validateBootstrap } from '../scripts/verify-bootstrap.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE_BASE = join(REPO_ROOT, '.temp', 'bootstrap-tests');

const VALID_FILES = {
  'README.md':
    '# Foundation Uno\n\n' +
    'Foundation Uno is a **technical baseline**, adapted from audited Foundation code. ' +
    'Read current `main` and the SEAOP governance on seaop/communication ' +
    '(.docs/plan.md and .docs/execution-plan.md) ' +
    'for progress; the repository is https://github.com/provelopment/provelopment-foundation-uno. ' +
    'A technical baseline or passing test does not establish a published website and does not ' +
    'authorize release or deployment without separate Owner authorization.\n',
  'AGENTS.md': '# Local work\n',
  LICENSE:
    '\n                                 Apache License\n' +
    '                           Version 2.0, January 2004\n',
  '.gitignore': '/.temp/\n/.working-trees/\n',
  '.docs/operating-procedure.md': '# Operating Procedure\n\nFixture procedure.\n',
  '.docs/00-master-plan/master-plan.md': '# Master Plan\n\nFixture milestones.\n',
  '.docs/01-architecture/architecture.md': '# Architecture\n\nFixture contract.\n',
  '.docs/state-ledger.md': '# State Ledger\n\nFixture queue.\n',
  '.docs/templates/master-plan-template.md': '# Master Plan Template\n',
  '.docs/templates/milestone-template.md': '# Milestone Template\n',
  '.docs/templates/work-order-template.md': '# Work Order Template\n',
  '.docs/templates/execution-report-template.md': '# Execution Report Template\n',
  '.docs/templates/review-report-template.md': '# Review Report Template\n',
  '.docs/templates/audit-report-template.md': '# Audit Report Template\n',
  'docs/operations/connect-mail.md': '# Private delivery\n\nFixture runbook.\n',
  'docs/provenance/source-inventory.md': '# Source inventory\n\nFixture ledger.\n',
  'docs/provenance/u04-family-parity.md': '# Family parity\n\nFixture ledger.\n',
  '.github/workflows/verify-bootstrap.yml':
    'name: Uno Bootstrap Verify\non:\n  push:\n    branches: [main]\npermissions:\n  contents: read\n',
  'tests/bootstrap.test.mjs': '// fixture placeholder for the bootstrap test file\n',
};

function makeFixture(name, plan = {}) {
  const { omit = [], omitDirs = [], override = {}, extra = {} } = plan;
  const root = join(FIXTURE_BASE, name);

  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });

  for (const dir of REQUIRED_GOVERNANCE_DIRS) {
    if (omitDirs.includes(dir)) continue;
    mkdirSync(join(root, dir), { recursive: true });
  }
  for (const [rel, content] of Object.entries(VALID_FILES)) {
    if (omit.includes(rel)) continue;
    const body = Object.hasOwn(override, rel) ? override[rel] : content;
    write(join(root, rel), body);
  }
  for (const [rel, content] of Object.entries(extra)) {
    write(join(root, rel), content);
  }
  return root;
}

function write(fullPath, body) {
  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, body, 'utf8');
}

after(() => {
  rmSync(FIXTURE_BASE, { recursive: true, force: true });
});

test('a complete minimal scaffold is accepted with zero issues', () => {
  const root = makeFixture('valid');
  assert.deepEqual(validateBootstrap(root), []);
});

test('the real Uno root passes the same validation', () => {
  assert.deepEqual(validateBootstrap(REPO_ROOT), []);
});

test('a missing LICENSE is refused', () => {
  const root = makeFixture('no-license', { omit: ['LICENSE'] });
  const issues = validateBootstrap(root);
  assert.ok(issues.length > 0, 'expected at least one issue');
  assert.ok(
    issues.some((i) => i.includes('LICENSE')),
    `expected a LICENSE diagnostic, got: ${JSON.stringify(issues)}`,
  );
});

test('a LICENSE that is not Apache-2.0 is refused', () => {
  const root = makeFixture('wrong-license', {
    override: { LICENSE: 'MIT License\n\nPermission is hereby granted...\n' },
  });
  const issues = validateBootstrap(root);
  assert.ok(issues.some((i) => i.includes('Apache License')), JSON.stringify(issues));
});

test('missing .temp or .working-trees ignore patterns are refused', () => {
  const root = makeFixture('no-temp-ignore', {
    override: { '.gitignore': '# nothing is screened\n' },
  });
  const issues = validateBootstrap(root);
  assert.ok(issues.some((i) => i.includes('.temp')), JSON.stringify(issues));
  assert.ok(issues.some((i) => i.includes('.working-trees')), JSON.stringify(issues));
});

test('a stray Hub/Spoke deployment file is refused', () => {
  const root = makeFixture('stray-spokes', {
    extra: { 'deployment/spokes.json': '{"spokes":[]}\n' },
  });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.some((i) => i.includes('deployment/spokes.json')),
    `expected a Hub/Spoke diagnostic, got: ${JSON.stringify(issues)}`,
  );
});

test('reintroducing legacy .documents/ governance directory is refused', () => {
  const root = makeFixture('legacy-documents', {
    extra: { '.documents/mca-sop.md': '# Legacy\n' },
  });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.some((i) => i.includes('legacy .documents/')),
    `expected a legacy .documents/ refusal, got: ${JSON.stringify(issues)}`,
  );
});

test('a missing README is refused', () => {
  const root = makeFixture('no-readme', { omit: ['README.md'] });
  const issues = validateBootstrap(root);
  assert.ok(issues.some((i) => i.includes('README.md')), JSON.stringify(issues));
});

const VALID_README = VALID_FILES['README.md'];

test('a README that claims a working website is refused', () => {
  const root = makeFixture('dishonest-readme', {
    override: { 'README.md': '# Foundation Uno\n\nA production-ready Next.js website.\n' },
  });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.length > 0 && issues.every((i) => i.startsWith('README.md')),
    JSON.stringify(issues),
  );
});

test('a README without the baseline, progress authority or disclaimer is refused rule by rule', () => {
  const cases = [
    ['missing-baseline', VALID_README.replaceAll(/technical baseline/giu, 'repository')],
    [
      'missing-progress-authority',
      VALID_README.replace('https://github.com/provelopment/provelopment-foundation-uno', 'the repository'),
    ],
    ['missing-current-main', VALID_README.replace('current `main`', 'the default branch')],
    [
      'missing-governance-link',
      VALID_README.replace('seaop/communication', 'the communication branch'),
    ],
    [
      'missing-governance-link',
      VALID_README.replace(
        'seaop/communication (.docs/plan.md and .docs/execution-plan.md)',
        'the retired [state ledger](.docs/state-ledger.md)',
      ),
    ],
    [
      'missing-publication-disclaimer',
      VALID_README.replace('does not establish a published website', 'is not finished'),
    ],
    [
      'missing-release-disclaimer',
      VALID_README.replace('does not authorize release or deployment', 'is not released'),
    ],
  ];
  for (const [label, body] of cases) {
    assert.notEqual(body, VALID_README, `${label} must actually change the README`);
    const root = makeFixture(`readme-${label}`, { override: { 'README.md': body } });
    const issues = validateBootstrap(root);
    assert.ok(
      issues.some((i) => i.includes(label)),
      `${label}: ${JSON.stringify(issues)}`,
    );
  }
});

test('a README that reintroduces a superseded stage claim, published-website claim or pinned commit is refused', () => {
  const cases = [
    ['not implemented yet', `${VALID_README}\nThe Uno runtime is not implemented yet.\n`],
    ['projected Page header', `${VALID_README}\nThe projected Page header is authoritative.\n`],
    ['exactly one public Site', `${VALID_README}\nA1 permits exactly one public Site.\n`],
    ['U01 remains open', `${VALID_README}\nU01 remains open\n`],
    ['published website', `${VALID_README}\nThis is a published website.\n`],
    ['pinned commit', `${VALID_README}\nStart at 2a815c2.\n`],
  ];
  for (const [label, body] of cases) {
    const root = makeFixture(`readme-stale-${label.replace(/[^a-z0-9]+/gi, '-')}`, {
      override: { 'README.md': body },
    });
    const issues = validateBootstrap(root);
    assert.ok(
      issues.length > 0 && issues.some((i) => i.startsWith('README.md')),
      `${label}: ${JSON.stringify(issues)}`,
    );
  }
});

test('an obsolete README claim emits exactly one diagnostic, not a duplicate pair', () => {
  for (const claim of ['not implemented yet', 'U03 is open', 'Node.js 24']) {
    const name = claim.replace(/[^a-z0-9]+/gi, '-');
    const root = makeFixture(`readme-single-diagnostic-${name}`, {
      override: { 'README.md': `${VALID_README}\n${claim}\n` },
    });
    const issues = validateBootstrap(root);
    const matching = issues.filter((i) => i.includes(claim));
    assert.equal(
      matching.length,
      1,
      `${claim}: expected exactly one diagnostic, got: ${JSON.stringify(issues)}`,
    );
  }
});

test('a missing AGENTS.md is refused', () => {
  const root = makeFixture('no-agents', { omit: ['AGENTS.md'] });
  const issues = validateBootstrap(root);
  assert.ok(issues.some((i) => i.includes('AGENTS.md')), JSON.stringify(issues));
});

test('an empty required file is refused', () => {
  const root = makeFixture('empty-inventory', {
    override: { 'docs/provenance/source-inventory.md': '' },
  });
  const issues = validateBootstrap(root);
  assert.ok(issues.some((i) => i.includes('source-inventory.md')), JSON.stringify(issues));
});

test('a credential in a published document is refused', () => {
  const sampleToken = ['ghp', '0123456789abcdefghijABCDEFGHIJ012345'].join('_');
  const root = makeFixture('secret-leak', {
    override: {
      'README.md': `${VALID_README}\nExample token: ${sampleToken}\n`,
    },
  });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.some((i) => i.includes('credential')),
    `expected a credential diagnostic, got: ${JSON.stringify(issues)}`,
  );
});

test('a machine-specific private path in a published document is refused', () => {
  const separator = String.fromCharCode(92);
  const privatePath = 'C:' + separator + 'Users' + separator + 'someone' + separator + 'repo';
  const root = makeFixture('private-path-leak', {
    override: {
      'README.md': `${VALID_README}\nLocal path: ${privatePath}\n`,
    },
  });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.some((i) => i.includes('private path')),
    `expected a private-path diagnostic, got: ${JSON.stringify(issues)}`,
  );
});

test('a non-existent root is reported rather than thrown', () => {
  const issues = validateBootstrap(join(FIXTURE_BASE, 'does-not-exist'));
  assert.equal(issues.length, 1);
  assert.ok(issues[0].includes('does not exist'), issues[0]);
});

test('a missing state ledger or template is refused', () => {
  const root = makeFixture('no-ledger', { omit: ['.docs/state-ledger.md'] });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.some((i) => i.includes('state-ledger.md')),
    `expected a missing state-ledger diagnostic, got: ${JSON.stringify(issues)}`,
  );
});

test('a missing governance template is refused by its own path', () => {
  for (const rel of [
    '.docs/templates/execution-report-template.md',
    '.docs/templates/review-report-template.md',
    '.docs/templates/audit-report-template.md',
  ]) {
    const name = rel.replace(/[^a-z0-9]+/gi, '-');
    const root = makeFixture(`no-template-${name}`, { omit: [rel] });
    const issues = validateBootstrap(root);
    assert.ok(
      issues.some((i) => i.includes(rel)),
      `${rel}: expected a missing-template diagnostic, got: ${JSON.stringify(issues)}`,
    );
  }
});

test('an over-broad .gitignore that screens the .docs governance tree is refused', () => {
  const root = makeFixture('docs-ignored', {
    override: {
      '.gitignore': '/.docs/\n/.temp/\n/.working-trees/\n',
    },
  });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.some((i) => i.includes('.docs tree must stay trackable')),
    `expected a whole-tree ignore refusal, got: ${JSON.stringify(issues)}`,
  );
});

test('a wildcard .gitignore rule that screens the .docs governance tree is refused', () => {
  for (const rule of ['/.docs/**', '/.docs/*', '/.docs*']) {
    const name = rule.replace(/[^a-z0-9]+/gi, '-');
    const root = makeFixture(`docs-wildcard-${name}`, {
      override: {
        '.gitignore': `${rule}\n/.temp/\n/.working-trees/\n`,
      },
    });
    const issues = validateBootstrap(root);
    assert.ok(
      issues.some((i) => i.includes('.docs tree must stay trackable')),
      `${rule}: expected a whole-tree ignore refusal, got: ${JSON.stringify(issues)}`,
    );
  }
});

test('a missing required governance directory is refused', () => {
  const root = makeFixture('no-audits-dir', { omitDirs: ['.docs/05-audits/reports'] });
  const issues = validateBootstrap(root);
  assert.ok(
    issues.some((i) => i.includes('.docs/05-audits/reports')),
    `expected missing governance directory diagnostic, got: ${JSON.stringify(issues)}`,
  );
});

test('a credential or a private path in product or governance documentation is refused', () => {
  const sampleToken = ['ghp', '0123456789abcdefghijABCDEFGHIJ012345'].join('_');
  const root = makeFixture('product-doc-secret', {
    override: { 'docs/provenance/u04-family-parity.md': `# Family parity\n\nExample token: ${sampleToken}\n` },
  });
  assert.ok(
    validateBootstrap(root).some((issue) => issue.includes('credential')),
    'a token in a provenance ledger must be refused',
  );

  const separator = String.fromCharCode(92);
  const privatePath = 'C:' + separator + 'Users' + separator + 'someone' + separator + 'repo';
  write(join(root, '.docs/05-audits/reports/AUD-test.md'), `# Audit\n\nLocal path: ${privatePath}\n`);
  assert.ok(
    validateBootstrap(root).some((issue) => issue.includes('private path')),
    'a machine-specific path in a governance document must be refused',
  );
});
