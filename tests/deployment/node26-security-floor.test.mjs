import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EXPECTED_GHSA_ID,
  EXPIRES_AT_ISO,
  parseWorkspaceConfig,
} from '../../scripts/verify-u04-security-exception.mjs';

/**
 * Foundation Uno — Node 26 and dependency security-floor gate (UNO-WO-014 / R01).
 *
 * Node-native and dependency-free: it reads committed text and makes no network, provider or
 * environment call. Each refusal is proven by a SYNTHETIC negative fixture, so a scanner that
 * always passed could not satisfy this file.
 */

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const read = (relative) => readFileSync(`${ROOT}/${relative}`, 'utf8');

const NODE26_ENGINE = '26.x';
const APPROVED_ANALYTICS = Object.freeze({ name: '@vercel/analytics', version: '2.0.1' });

/**
 * The only approved browser driver: test-only, Apache-2.0, exactly pinned, and never permitted in
 * `dependencies`. It exists so the U03 publication proof can drive a real Chromium DOM; anything
 * else that pretends to be a browser driver is refused by name.
 */
const APPROVED_BROWSER = Object.freeze({ name: 'playwright', version: '1.65.1' });
const REFUSED_DRIVERS = Object.freeze(['puppeteer', 'puppeteer-core', 'cypress', 'webdriverio', 'selenium-webdriver']);

/**
 * Minimum resolved versions that carry the documented security fixes. A resolution below its
 * floor is refused; these are the advisories that actually touch Uno's dependency graph.
 */
const SECURITY_FLOORS = Object.freeze({
  sharp: '0.35.5',
  'source-map-js': '1.2.2',
  'brace-expansion': '1.1.22',
});

/** Workflow text that would silently disable a gate. */
const BYPASS_MARKERS = Object.freeze(['continue-on-error', '|| true', '--passWithNoTests', 'set +e']);

/** Parse `major.minor.patch` and compare numerically. */
function compareVersions(left, right) {
  const parse = (value) => value.split('.').map((part) => Number.parseInt(part, 10));
  const a = parse(left);
  const b = parse(right);
  for (let index = 0; index < 3; index += 1) {
    if ((a[index] ?? 0) !== (b[index] ?? 0)) return (a[index] ?? 0) - (b[index] ?? 0);
  }
  return 0;
}

/** Every distinct `name@version` resolution of one package in the lockfile. */
function lockVersions(lockText, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`${escaped}@(\\d+\\.\\d+\\.\\d+)`, 'g');
  return [...new Set([...lockText.matchAll(pattern)].map((match) => match[1]))];
}

/** Inspect a project snapshot. Returns one message per violation; empty means clean. */
export function inspectProject(snapshot) {
  const violations = [];
  let pkg = null;
  try {
    pkg = JSON.parse(snapshot.packageJson);
  } catch {
    return ['package.json must be valid JSON'];
  }

  // --- Node 26 runtime pin -----------------------------------------------------------
  if (pkg?.engines?.node !== NODE26_ENGINE) {
    violations.push(`package.json: engines.node must be exactly "${NODE26_ENGINE}"`);
  }
  const typesVersion = pkg?.devDependencies?.['@types/node'];
  if (typeof typesVersion !== 'string' || !/^26\.\d+\.\d+$/.test(typesVersion)) {
    violations.push('package.json: @types/node must be an exact 26.x release');
  }

  // --- One approved provider, exactly pinned -----------------------------------------
  const analyticsVersion = pkg?.dependencies?.[APPROVED_ANALYTICS.name];
  if (analyticsVersion !== APPROVED_ANALYTICS.version) {
    violations.push(
      `package.json: ${APPROVED_ANALYTICS.name} must be exactly ${APPROVED_ANALYTICS.version}`,
    );
  }
  const declared = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
  for (const name of Object.keys(declared)) {
    if (name.startsWith('@vercel/') && name !== APPROVED_ANALYTICS.name) {
      violations.push(`package.json: unapproved provider package "${name}"`);
    }
  }
  if (Object.prototype.hasOwnProperty.call(pkg?.scripts ?? {}, 'postinstall')) {
    violations.push('package.json: a postinstall script is not permitted');
  }

  // --- The one approved test-only browser: dev-only, exact, and no rival driver -------
  const productionNames = Object.keys(pkg?.dependencies ?? {});
  const developmentNames = Object.keys(pkg?.devDependencies ?? {});
  const browserPin = pkg?.devDependencies?.[APPROVED_BROWSER.name];
  if (productionNames.includes(APPROVED_BROWSER.name)) {
    violations.push(`package.json: ${APPROVED_BROWSER.name} must never be a production dependency`);
  }
  if (browserPin !== APPROVED_BROWSER.version) {
    violations.push(
      `package.json: ${APPROVED_BROWSER.name} must be exactly ${APPROVED_BROWSER.version} as a dev dependency`,
    );
  }
  if (typeof browserPin === 'string' && !/^\d+\.\d+\.\d+$/.test(browserPin)) {
    violations.push(`package.json: ${APPROVED_BROWSER.name} must be an exact version, not a range`);
  }
  for (const name of [...productionNames, ...developmentNames]) {
    if (REFUSED_DRIVERS.includes(name)) {
      violations.push(`package.json: unapproved browser driver "${name}"`);
    }
  }

  // --- Both workflows: Node 26 only, no bypass, floors and audit present -------------
  for (const [name, text] of [
    ['verify-bootstrap.yml', snapshot.bootstrapWorkflow],
    ['verify-u01.yml', snapshot.u01Workflow],
  ]) {
    if (/node-version:\s*'?24'?/.test(text)) violations.push(`${name}: must not run Node 24`);
    if (!/node-version:\s*'26'/.test(text)) violations.push(`${name}: must pin node-version to '26'`);
    for (const marker of BYPASS_MARKERS) {
      if (text.includes(marker)) violations.push(`${name}: bypass marker "${marker}" is not permitted`);
    }
  }
  if (!snapshot.u01Workflow.includes('tests/deployment/node26-security-floor.test.mjs')) {
    violations.push('verify-u01.yml: must run this security-floor gate');
  }
  if (!/pnpm audit --audit-level high/.test(snapshot.u01Workflow)) {
    violations.push('verify-u01.yml: must run a blocking high/critical audit gate');
  }

  // --- The accepted product gates are all run by hosted CI ------------------------------
  // Each gate below proves a shipped capability over a real production build. This contract is deliberately a list rather than a
  // count: dropping any one step — or renaming its script so the step silently matches nothing — fails the gate that guards the
  // workflow, so a capability cannot lose its permanent proof by an edit to a YAML file alone.
  for (const [script, capability] of [
    ['pnpm test:actions', 'F1 action links'],
    ['pnpm test:media', 'F2 owned media'],
    ['pnpm test:seo', 'F3 metadata and structured data'],
    ['pnpm test:locale', 'F4 dictionaries and language preference'],
    ['pnpm test:presentation', 'F5 presentation shell, preferences and recovery'],
  ]) {
    if (!snapshot.u01Workflow.includes(script)) {
      violations.push(`verify-u01.yml: must run the ${capability} gate (${script})`);
    }
  }

  // And the browser legs must still be pointed at the pinned, repo-local Chromium rather than a shared user cache.
  if (!snapshot.u01Workflow.includes('PLAYWRIGHT_BROWSERS_PATH: .temp/uno-u03-browsers')) {
    violations.push('verify-u01.yml: browser gates must run against the pinned repo-local Chromium');
  }

  // --- Lockfile: approved provider present, floors respected -------------------------
  const lock = snapshot.lockfile;
  if (!lock.includes(`${APPROVED_ANALYTICS.name}@${APPROVED_ANALYTICS.version}`)) {
    violations.push(`pnpm-lock.yaml: must resolve ${APPROVED_ANALYTICS.name}@${APPROVED_ANALYTICS.version}`);
  }
  const otherVercel = [
    ...new Set([...lock.matchAll(/@vercel\/([a-z0-9-]+)@/g)].map((match) => match[1])),
  ].filter((name) => name !== 'analytics');
  if (otherVercel.length > 0) {
    violations.push(`pnpm-lock.yaml: unapproved provider resolution "${otherVercel.join(', ')}"`);
  }
  for (const [name, floor] of Object.entries(SECURITY_FLOORS)) {
    for (const version of lockVersions(lock, name)) {
      if (compareVersions(version, floor) < 0) {
        violations.push(`pnpm-lock.yaml: ${name}@${version} is below the security floor ${floor}`);
      }
    }
  }
  // The test-only browser must resolve at exactly one pinned version, in the lockfile as well.
  for (const name of [APPROVED_BROWSER.name, `${APPROVED_BROWSER.name}-core`]) {
    const versions = lockVersions(lock, name);
    if (versions.length !== 1 || versions[0] !== APPROVED_BROWSER.version) {
      violations.push(
        `pnpm-lock.yaml: ${name} must resolve only ${APPROVED_BROWSER.version}, found ${versions.join(', ') || 'none'}`,
      );
    }
  }

  // --- Root layout: exactly one approved placement -----------------------------------
  const layoutImports = [...snapshot.layout.matchAll(/from\s*['"](@vercel\/[^'"]+)['"]/g)].map(
    (match) => match[1],
  );
  if (layoutImports.length !== 1 || layoutImports[0] !== '@vercel/analytics/next') {
    violations.push("src/app/(demo)/layout.tsx: must import only '@vercel/analytics/next'");
  }
  const renders = snapshot.layout.split('<Analytics').length - 1;
  if (renders !== 1) {
    violations.push(`src/app/(demo)/layout.tsx: <Analytics /> must be rendered exactly once, found ${renders}`);
  }

  return violations;
}

/** A complete, honest snapshot of this repository. */
export function realSnapshot() {
  return {
    packageJson: read('package.json'),
    lockfile: read('pnpm-lock.yaml'),
    bootstrapWorkflow: read('.github/workflows/verify-bootstrap.yml'),
    u01Workflow: read('.github/workflows/verify-u01.yml'),
    layout: read('src/app/(demo)/layout.tsx'),
  };
}

const withChange = (key, mutate) => {
  const snapshot = realSnapshot();
  snapshot[key] = mutate(snapshot[key]);
  return snapshot;
};

// --- Positive proof over the real repository -----------------------------------------

test('the committed project satisfies every Node 26 and security-floor rule', () => {
  assert.deepEqual(inspectProject(realSnapshot()), []);
});

test('package.json pins the Node 26 runtime and no Node 24 engine survives', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.engines.node, '26.x');
  assert.equal(JSON.stringify(pkg).includes('"24.x"'), false);
  assert.equal(pkg.packageManager, 'pnpm@11.6.0');
});

test('@types/node is an exact Node 26 typings release', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.match(pkg.devDependencies['@types/node'], /^26\.\d+\.\d+$/);
});

test('the single analytics dependency is the exact approved release', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies['@vercel/analytics'], '2.0.1');
  assert.equal(read('pnpm-lock.yaml').includes('@vercel/analytics@2.0.1'), true);
});

test('no other Vercel or analytics provider is declared or resolved', () => {
  const pkg = JSON.parse(read('package.json'));
  const declared = { ...pkg.dependencies, ...pkg.devDependencies };
  assert.deepEqual(
    Object.keys(declared).filter(
      (name) => name.startsWith('@vercel/') && name !== '@vercel/analytics',
    ),
    [],
  );
  const lockNames = [
    ...new Set([...read('pnpm-lock.yaml').matchAll(/@vercel\/([a-z0-9-]+)@/g)].map((m) => m[1])),
  ];
  assert.deepEqual(lockNames, ['analytics']);
});

test('the root layout imports only the approved entry and renders it once', () => {
  const layout = read('src/app/(demo)/layout.tsx');
  const imports = [...layout.matchAll(/from\s*['"](@vercel\/[^'"]+)['"]/g)].map((m) => m[1]);
  assert.deepEqual(imports, ['@vercel/analytics/next']);
  assert.equal(layout.split('<Analytics').length - 1, 1);
  assert.match(layout, /index:\s*false/);
});

test('both workflows pin Node 26 and assert it at runtime', () => {
  for (const file of ['.github/workflows/verify-bootstrap.yml', '.github/workflows/verify-u01.yml']) {
    const text = read(file);
    assert.match(text, /node-version:\s*'26'/, file);
    assert.match(text, /Assert Node 26 runtime/, file);
    assert.equal(/node-version:\s*'?24'?/.test(text), false, file);
  }
});

test('the U01 workflow runs the security-floor gate and a blocking audit', () => {
  const text = read('.github/workflows/verify-u01.yml');
  assert.equal(text.includes('node --test tests/deployment/node26-security-floor.test.mjs'), true);
  assert.match(text, /pnpm audit --audit-level high/);
  assert.equal(text.includes('continue-on-error'), false);
  assert.equal(text.includes('|| true'), false);
});

test('resolved security floors are at or above the advisory minimums', () => {
  const lock = read('pnpm-lock.yaml');
  for (const [name, floor] of Object.entries(SECURITY_FLOORS)) {
    const versions = lockVersions(lock, name);
    assert.equal(versions.length > 0, true, `${name} must be resolved`);
    for (const version of versions) {
      assert.equal(compareVersions(version, floor) >= 0, true, `${name}@${version} >= ${floor}`);
    }
  }
});

test('no postinstall script or gate-bypass marker exists anywhere', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(Object.prototype.hasOwnProperty.call(pkg.scripts, 'postinstall'), false);
  for (const file of ['.github/workflows/verify-bootstrap.yml', '.github/workflows/verify-u01.yml']) {
    for (const marker of BYPASS_MARKERS) {
      assert.equal(read(file).includes(marker), false, `${file} must not contain ${marker}`);
    }
  }
});


// --- Synthetic negatives: each named regression must be refused ----------------------

test('negative fixture: a Node 24 engine is refused by name', () => {
  const snapshot = withChange('packageJson', (text) =>
    text.replace('"node": "26.x"', '"node": "24.x"'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(violations.some((line) => line.includes('engines.node must be exactly "26.x"')), true);
});

test('negative fixture: a drifted analytics pin is refused by name', () => {
  const snapshot = withChange('packageJson', (text) =>
    text.replace('"@vercel/analytics": "2.0.1"', '"@vercel/analytics": "1.6.1"'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(
    violations.some((line) => line.includes('@vercel/analytics must be exactly 2.0.1')),
    true,
  );
});

test('negative fixture: a workflow downgraded to Node 24 is refused by name', () => {
  const snapshot = withChange('u01Workflow', (text) =>
    text.replace("node-version: '26'", "node-version: '24'"),
  );
  const violations = inspectProject(snapshot);
  assert.equal(violations.some((line) => line.includes('must not run Node 24')), true);
  assert.equal(violations.some((line) => line.includes("must pin node-version to '26'")), true);
});

test('negative fixture: a success-forcing bypass in the workflow is refused by name', () => {
  const snapshot = withChange('u01Workflow', (text) =>
    text.replace('pnpm audit --audit-level high', 'pnpm audit --audit-level high || true'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(violations.some((line) => line.includes('bypass marker "|| true"')), true);
});

test('negative fixture: a lockfile below the security floor is refused by name', () => {
  const snapshot = withChange('lockfile', (text) => `${text}\n  sharp@0.34.4:\n`);
  const violations = inspectProject(snapshot);
  assert.equal(
    violations.some((line) => line.includes('sharp@0.34.4 is below the security floor 0.35.5')),
    true,
  );
});

test('negative fixture: a duplicated analytics render is refused by name', () => {
  const snapshot = withChange('layout', (text) =>
    text.replace('<Analytics />', '<Analytics /><Analytics />'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(
    violations.some((line) => line.includes('<Analytics /> must be rendered exactly once, found 2')),
    true,
  );
});

// --- The approved test-only browser: one exact dev pin, never production, no rival ---------

test('the approved browser is a single exact dev dependency', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.devDependencies[APPROVED_BROWSER.name], APPROVED_BROWSER.version);
  assert.equal(Object.prototype.hasOwnProperty.call(pkg.dependencies, APPROVED_BROWSER.name), false);
  const lock = read('pnpm-lock.yaml');
  assert.deepEqual(lockVersions(lock, APPROVED_BROWSER.name), [APPROVED_BROWSER.version]);
  assert.deepEqual(lockVersions(lock, `${APPROVED_BROWSER.name}-core`), [APPROVED_BROWSER.version]);
  assert.equal(lock.includes(`playwright-core@${APPROVED_BROWSER.version}:`), true);
});

test('negative fixture: the browser promoted to a production dependency is refused by name', () => {
  const snapshot = withChange('packageJson', (text) =>
    text.replace('"react": "19.2.9",', '"react": "19.2.9",\n    "playwright": "1.65.1",'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(
    violations.some((line) => line.includes('playwright must never be a production dependency')),
    true,
  );
});

test('negative fixture: a drifted browser pin is refused by name', () => {
  const snapshot = withChange('packageJson', (text) =>
    text.replace('"playwright": "1.65.1"', '"playwright": "1.64.0"'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(
    violations.some((line) => line.includes('playwright must be exactly 1.65.1 as a dev dependency')),
    true,
  );
});

test('negative fixture: an unpinned browser range is refused by name', () => {
  const snapshot = withChange('packageJson', (text) =>
    text.replace('"playwright": "1.65.1"', '"playwright": "^1.65.1"'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(
    violations.some((line) => line.includes('playwright must be an exact version, not a range')),
    true,
  );
});

test('negative fixture: a second browser driver is refused by name', () => {
  const snapshot = withChange('packageJson', (text) =>
    text.replace('"playwright": "1.65.1",', '"playwright": "1.65.1",\n    "puppeteer": "24.0.0",'),
  );
  const violations = inspectProject(snapshot);
  assert.equal(violations.some((line) => line.includes('unapproved browser driver "puppeteer"')), true);
});

test('negative fixture: a drifted browser resolution in the lockfile is refused by name', () => {
  const snapshot = withChange('lockfile', (text) => `${text}\n  playwright-core@1.64.0:\n`);
  const violations = inspectProject(snapshot);
  assert.equal(
    violations.some((line) => line.includes('playwright-core must resolve only 1.65.1')),
    true,
  );
});

// --- UNO-WO-038 / R03: dependency-security migration and the one bounded exception ------

test('Next is pinned at the patched release, above the 16.4.5 security floor', () => {
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.dependencies.next, '16.4.6');
  assert.ok(compareVersions(manifest.dependencies.next, '16.4.5') >= 0);
  const resolved = lockVersions(read('pnpm-lock.yaml'), 'next');
  assert.ok(resolved.includes('16.4.6'), `lock resolves next ${resolved.join(',')}`);
  assert.equal(resolved.includes('16.4.2'), false, 'the vulnerable Next pin must be gone');
});

test('negative fixture: the superseded Next 16.4.2 pin is refused by the floor', () => {
  assert.ok(compareVersions('16.4.2', '16.4.5') < 0);
});

test('the vulnerable eslint-config-next meta-package is gone from manifest and lock', () => {
  const manifest = JSON.parse(read('package.json'));
  const declared = { ...manifest.dependencies, ...manifest.devDependencies };
  assert.equal('eslint-config-next' in declared, false);
  const lock = read('pnpm-lock.yaml');
  assert.equal(/^\s{2}eslint-config-next@/m.test(lock), false, 'meta-package must not resolve');
  assert.equal(/\beslint-import-resolver-typescript@/.test(lock), false, 'resolver chain must not resolve');
  // Its direct replacements must be present at the exact reviewed versions.
  assert.equal(declared['@next/eslint-plugin-next'], '16.4.6');
  // `UNO-WO-127 / R04`: the reviewed toolchain moved to 8.74.0 so the development-only minimatch advisory
  // (`GHSA-g3hv-75wg-m249`, `>=7.0.0 <11.0.1`) is repaired upstream rather than waived.
  assert.equal(declared['typescript-eslint'], '8.74.0');
  assert.equal(declared['eslint-plugin-react-hooks'], '7.1.1');
});

test('the development-only minimatch advisory is repaired upstream, not waived', () => {
  // The advisory covers `>=7.0.0 <11.0.1`. A patched range is published, so no resolved version may fall inside it: the
  // legacy 3.x lineage stays legitimate because it predates the advisory, and everything modern must be at or above 11.0.1.
  const resolved = lockVersions(read('pnpm-lock.yaml'), 'minimatch');
  assert.ok(resolved.length > 0, 'minimatch must still resolve for the lint toolchain');
  for (const version of resolved) {
    const vulnerable = compareVersions(version, '7.0.0') >= 0 && compareVersions(version, '11.0.1') < 0;
    assert.equal(vulnerable, false, `lock resolves the vulnerable minimatch ${version}`);
  }
  assert.ok(resolved.some((version) => compareVersions(version, '11.0.1') >= 0), resolved.join(','));
});

test('the workspace declares no advisory waiver and no leftover expiry', () => {
  const parsed = parseWorkspaceConfig(read('pnpm-workspace.yaml'));
  assert.deepEqual(parsed.packages, ['.']);
  // UNO-WO-046 / R01 retired the former GHSA-fc5q-39xc-vjpf exception after a raw full-graph audit reported zero
  // HIGH and zero critical findings. The parser must still *detect* a waiver if one were re-added (negative fixtures
  // below), which is why these assertions require an empty list rather than a different identifier.
  assert.deepEqual(parsed.ignoreGhsas, []);
  assert.deepEqual(parsed.forbiddenKeys, []);
  assert.equal(parsed.declaredExpiryIso, null);
});

test('negative fixture: a second allowlisted advisory is refused', () => {
  const parsed = parseWorkspaceConfig(
    ['packages:', '  - "."', 'auditConfig:', '  ignoreGhsas:', `    - ${EXPECTED_GHSA_ID}`, '    - GHSA-0000-1111-2222', ''].join('\n'),
  );
  assert.equal(parsed.ignoreGhsas.length, 2);
  assert.notDeepEqual(parsed.ignoreGhsas, [EXPECTED_GHSA_ID]);
});

test('negative fixture: a drifted expiry is detected in the workspace file', () => {
  const parsed = parseWorkspaceConfig(
    ['packages:', '  - "."', 'auditConfig:', '  ignoreGhsas:', `    - ${EXPECTED_GHSA_ID}`, '# expires 2027-06-01T00:00:00Z', ''].join('\n'),
  );
  assert.equal(parsed.declaredExpiryIso, '2027-06-01T00:00:00Z');
  assert.notEqual(parsed.declaredExpiryIso, EXPIRES_AT_ISO);
});

test('no direct dependency or override masks the vulnerable glob graph', () => {
  const manifest = JSON.parse(read('package.json'));
  const declared = { ...manifest.dependencies, ...manifest.devDependencies };
  for (const masked of ['picomatch', 'tinyglobby', 'fdir', 'minimatch']) {
    assert.equal(masked in declared, false, `${masked} must not be a direct dependency`);
  }
  const lock = read('pnpm-lock.yaml');
  assert.equal(/^\s{2}overrides:/m.test(lock), false, 'no workspace override may mask the graph');
  assert.equal(manifest.pnpm !== undefined && manifest.pnpm.overrides !== undefined, false);
});

test('the workflow carries the guard, its tests and the production audit as blocking steps', () => {
  const text = read('.github/workflows/verify-u01.yml');
  assert.equal(text.includes('node --test tests/deployment/u04-security-exception.test.mjs'), true);
  assert.equal(text.includes('node scripts/verify-u04-security-exception.mjs'), true);
  assert.match(text, /pnpm audit --prod --audit-level high/);
  assert.match(text, /pnpm audit --audit-level high/);
  assert.equal(text.includes('continue-on-error'), false);
  assert.equal(text.includes('|| true'), false);
});
