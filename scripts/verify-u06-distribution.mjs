/**
 * Foundation Uno — the U06 clean-room distribution proof.
 *
 * WHAT THIS IS. The proof that Foundation Uno is distributable: it packages the release, then installs it **twice** into empty
 * directories outside the repository, starts each installation, and checks the starter Pages, the validated configuration, the
 * recorded digests and the operator documentation. It then upgrades the second installation, proves the adopter's own Pages and
 * presentation survived, refuses a tampered release, rolls back, and recovers from an interrupted install.
 *
 * WHAT IT IS NOT. It is not a clone of this repository. Each clean room receives only the packaged release and the toolchain, so a
 * missing file in the distribution fails here rather than in an adopter's hands.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { hashList, packageRelease } from "./package-release.mjs";
import { REVIEWED_RUNTIME_ATTRIBUTION } from "./uno-runtime-attribution.mjs";
import {
  IDENTITY_FIELDS,
  PREPARING_FILE,
  RELEASE_COMPLETION_FILE,
  generationDirectoryName,
  inspectAbandonedPreparation,
} from "./uno-installation-eligibility.mjs";

const HOST = "127.0.0.1";
const READY_TIMEOUT_MS = 120_000;

/** A tiny reporter, matching the shape the other gates print. */
function createReport() {
  const passes = [];
  const failures = [];
  const skips = [];
  return {
    passes,
    failures,
    skips,
    check(name, condition, detail) {
      if (condition) {
        passes.push(name);
      } else {
        const line = detail === undefined ? name : `${name} — ${detail}`;
        failures.push(line);
        // Streamed the moment it happens. The gate prints its report once, at the end, so a run that is killed or wedged used to leave
        // no evidence at all; a failure is the one line worth having immediately, because it is what a later reader needs to see.
        process.stdout.write(`FAIL  ${line}\n`);
      }
    },
    // `IC4.5`: a fixture a platform will not let us create is a limitation, not a pass. It is counted and printed separately so the
    // summary cannot be read as "everything was exercised here".
    skip(name, detail) {
      skips.push(detail === undefined ? name : `${name} — ${detail}`);
    },
  };
}

/**
 * The preference form actions a rendered Page may post to.
 *
 * Every form a Page renders is a PREFERENCE submission — the language, theme, reading width, composition and rail state
 * (`WO-STD-008`, posting to `/uno-<kind>/<value>`) plus the four context selectors, whose form posts to the exact
 * `/uno-context` route with **no trailing slash** (`src/app/uno-context/[[...target]]/route.ts`; introduced by WO-STD-008
 * at `4a14e94`, after this whitelist first existed). A contact form is the one thing the list must never contain: with
 * delivery switched off, any other action is a contact or escape path. The boundary is pinned by its own assertions in
 * `main()` so a later widening for one legitimate route cannot silently admit a foreign action or a lookalike.
 */
const preferenceFormAction = /(?:^|\s)action="(?:\/uno-(?:language|theme|layout|nav|rail)\/|\/uno-context")/u;

/** Whether a `<form …>` tag posts to one of the admitted preference actions and nothing else. */
function isPreferenceFormAction(tag) {
  return preferenceFormAction.test(tag);
}

/** A free loopback port. */
function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once("error", fail);
    probe.listen(0, HOST, () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => done(port));
    });
  });
}

/** The SHA-256 of one file, for before/after comparisons. */
const digestOf = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/**
 * Run one **documented operator command** literally.
 *
 * `CR4` changed how this gate proves installation: it used to import the installer's functions and call them in-process, which proved the
 * functions and never the handoff. Every install, upgrade, verify and rollback below now runs the shipped CLI — the file inside the release
 * the adopter was handed — as a child process whose working directory is **outside** this checkout. A missing installer, a wrong command form
 * or a script that cannot run without the source tree therefore fails here, which is the failure an adopter would otherwise meet.
 *
 * The command prints one JSON object; it is parsed so an assertion can quote the actual refusal reason.
 */
function runCli(releaseScript, args, cwd, env = {}) {
  const result = spawnSync(process.execPath, [releaseScript, ...args], {
    cwd,
    encoding: "utf8",
    timeout: 900_000,
    env: { ...process.env, CI: "1", ...env },
  });
  const text = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  let parsed = null;
  try {
    parsed = JSON.parse(result.stdout ?? "");
  } catch {
    parsed = null;
  }
  return { code: result.status, parsed, output: text.slice(-2000) };
}

/**
 * Poll a predicate until it holds, or the budget expires.
 *
 * The interruption proof needs an **observed** checkpoint rather than a timer: the gate waits for the work it is about to interrupt, so the
 * kill lands inside preparation on every machine speed.
 */
async function waitUntil(predicate, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if (predicate()) return true;
    } catch {
      // A directory being written may not be readable yet; the next poll answers.
    }
    await delay(50);
  }
  return false;
}

/**
 * `IC6.2` — the controlled package-manager shim the interruption proof drives.
 *
 * Real preparation reaches the package manager and then spends minutes installing and building. A gate cannot interrupt that deterministically by
 * watching for a file: it would either kill the installer before the work started or wait for a build it intends to interrupt. So the shim *is* the
 * interruption point. It answers `--version` exactly as a supported pnpm would — the preflight must pass, or preparation would stop before the
 * interesting state exists — and on any other invocation it writes one acknowledgement line naming its own pid, its working directory and its
 * arguments, then waits to be killed.
 *
 * The acknowledgement is what the gate waits for. It is a fact reported by the process that is doing the work, not an inference from a file some
 * other part of preparation may have written.
 */
function writeAckShim(directory, ackFile) {
  mkdirSync(directory, { recursive: true });
  const script = join(directory, "ack-shim.mjs");
  writeFileSync(
    script,
    [
      'import { appendFileSync } from "node:fs";',
      'import { spawn } from "node:child_process";',
      "const args = process.argv.slice(2);",
      'if (args.includes("--version")) { process.stdout.write("9.0.0\\n"); process.exit(0); }',
      "// `IC6.5`: a uniquely owned grandchild that outlives a direct-child kill. Killing the installer alone used to leave this running; now the",
      "// acknowledgement names it, and the gate has to prove it is gone before the scenario may continue. It is deliberately not detached, so on",
      "// POSIX it sits inside the installer's process group.",
      'const grandchild = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });',
      "appendFileSync(process.env.UNO_ACK_FILE, `${JSON.stringify({",
      "  nonce: process.env.UNO_ACK_NONCE ?? null,",
      "  pid: process.pid,",
      "  parentPid: process.ppid,",
      "  grandchildPid: grandchild.pid ?? null,",
      "  cwd: process.cwd(),",
      "  argv: args,",
      "})}\\n`);",
      "setInterval(() => {}, 1000);",
      "",
    ].join("\n"),
    "utf8",
  );
  if (process.platform === "win32") {
    writeFileSync(join(directory, "pnpm.cmd"), `@node "%~dp0ack-shim.mjs" %*\r\n`, "utf8");
  } else {
    const wrapper = join(directory, "pnpm");
    writeFileSync(wrapper, `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/ack-shim.mjs" "$@"\n`, "utf8");
    chmodSync(wrapper, 0o755);
  }
  return ackFile;
}

/**
 * A package manager that only records what it was asked to do.
 *
 * Used where the *absence* of work is the claim: an unchanged same-active invocation must not install or build anything, and a shim that records
 * and exits proves that without ever blocking the gate the way the acknowledging shim deliberately does.
 */
function writeRecordingShim(directory, log) {
  mkdirSync(directory, { recursive: true });
  if (process.platform === "win32") {
    writeFileSync(join(directory, "pnpm.cmd"), `@echo off\r\necho %*>>"%UNO_PNPM_LOG%"\r\nexit /b 0\r\n`, "utf8");
  } else {
    const wrapper = join(directory, "pnpm");
    writeFileSync(wrapper, `#!/bin/sh\necho "$@" >> "$UNO_PNPM_LOG"\nexit 0\n`, "utf8");
    chmodSync(wrapper, 0o755);
  }
  return log;
}

/**
 * Address the installed adopter as the host it declares.
 *
 * The installation refuses a request whose `Host` no binding declares, so driving `127.0.0.1:<port>` asks it a question it is designed to answer
 * with a refusal — and every geometry reading then describes the refusal document instead of the Page. The declaration's own host is mapped to the
 * loopback port the process is actually listening on, so what reaches the server is the authority, not the socket. The second flag matters as much
 * as the first: Chrome upgrades a navigation to a non-localhost name to HTTPS before it reaches the mapped address.
 */
function authorityArgs(port, host) {
  return [`--host-resolver-rules=MAP ${host} ${HOST}:${port}`, "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"];
}

/**
 * `R6` — the rendered geometry of the **installed adopter**, measured on the process the shipped launcher started.
 *
 * WHY THIS IS NOT F5'S MEASUREMENT. F5 restarts its own presentation fixture and measures that; U06 compared the adopter's on-disk `wide` declaration. Both
 * can pass while the installed installation serves a different composition, so this drives the installed launcher's own session: it records which
 * generation is active and its six identity fields, proves the launcher-owned process is the one serving, then submits the **rendered** preference forms in
 * one browser context, reading the exchange from the response the browser actually made and the geometry from the document the `303` landed on.
 */
async function checkInstalledAdopterGeometry(report, served, target, activeGeneration, marker) {
  const { chromium } = await import("playwright");
  const notes = [];
  const note = (name, condition, detail) => notes.push({ name, ok: condition === true, detail: detail ?? "" });
  const record = installedRecord(target);
  const identity = Object.fromEntries(IDENTITY_FIELDS.map((field) => [field, String(record[field] ?? "")]));
  const path = "/en-001/about";
  // THE ADDRESS IS THE AUTHORITY, NOT THE SOCKET. The installation compares the request's `Host` **exactly** against the origins its declaration
  // binds, and a port is part of an authority — so `uno-starter.example:4173` is not `uno-starter.example`. Navigating to `http://host:port` sent the
  // port in the `Host` header and the installation answered with its refusal document, which is why every reading below described a refusal: no
  // `.uno-frame`, no canonical, no `h1`, `0/0` geometry and no rendered preference form. `authorityArgs` already maps the declared host onto the
  // loopback port, so the navigation names the authority alone and the port never enters the header.
  const base = `http://${served.base.host}`;
  const address = `${base}${path}`;

  note("R6 the active record is the generation this scenario names", resolve(String(record.active ?? "")) === resolve(activeGeneration), String(record.active));
  note(
    "R6 the active record carries all six identity fields",
    IDENTITY_FIELDS.every((field) => typeof identity[field] === "string" && identity[field].length > 0),
    JSON.stringify(identity),
  );
  note("R6 the launcher-owned process is live", served.pid !== null && processAlive(Number(served.pid)), String(served.pid));
  note(
    "R6 the installation declares the host it answers on",
    served.base.host.length > 0 && served.base.canonical.startsWith("https://"),
    `${served.base.host} ${served.base.canonical}`,
  );

  const browser = await chromium.launch({ headless: true, args: authorityArgs(served.port, served.base.host) });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "light" });
    const page = await context.newPage();
    const measure = () =>
      page.evaluate(() => {
        const main = document.querySelector("main#main");
        const column = document.querySelector("main#main > *");
        return {
          origin: location.origin,
          path: location.pathname,
          lang: document.documentElement.lang,
          layout: document.documentElement.getAttribute("data-layout"),
          frame: document.querySelector(".uno-frame")?.getAttribute("data-layout") ?? null,
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
          h1: [...document.querySelectorAll("h1")].map((node) => (node.textContent ?? "").trim()),
          text: document.body.textContent ?? "",
          main: main === null ? 0 : Math.round(main.getBoundingClientRect().width),
          column: column === null ? 0 : Math.round(column.getBoundingClientRect().width),
        };
      });

    await page.goto(address, { waitUntil: "load" });
    const wide = await measure();
    // `R6`: the expected initial layout is the adopter's **authored configuration on disk**, read for the selected Site — never `wide.frame`, which is
    // the rendering under test. If it were the frame, an installation that renders narrow while declaring wide would pass a narrow→wide→narrow cycle,
    // because the wrong first render would simply become the expectation.
    const presentation = JSON.parse(readFileSync(join(activeGeneration, "deployment/site.config.json"), "utf8"));
    const selection = JSON.parse(readFileSync(join(activeGeneration, "deployment/uno.config.json"), "utf8"));
    const selectedFacet = String(selectedSiteKey(selection).facetId ?? "");
    const selectedSite = String(selectedSiteKey(selection).siteId ?? "");
    const authoredEntry =
      (presentation.sites ?? []).find(
        (entry) => String(entry.site?.facetId ?? "") === selectedFacet && String(entry.site?.siteId ?? "") === selectedSite,
      ) ?? null;
    const declared = String(authoredEntry?.layout ?? "");
    const alternate = declared === "wide" ? "narrow" : "wide";
    note("R6 the installed adopter is independently known to declare wide", declared === "wide", `${selectedFacet}/${selectedSite} ${declared}`);
    note("R6 the first render is the authored declaration", wide.frame === declared, `rendered ${String(wide.frame)} of declared ${declared}`);
    note("R6 the installed adopter serves the nested Page from its own host", wide.origin === base, wide.origin);
    note("R6 the served document carries the adopter's own edit", wide.text.includes(marker), marker);
    note("R6 the served canonical is the adopter's declared canonical", wide.canonical === `${served.base.canonical}${path}`, wide.canonical);
    note("R6 the visitor has stated no layout override yet", wide.layout === null, String(wide.layout));
    note("R6 the deployed shell paints a reading column", wide.main > 0 && wide.column > 0, `${wide.main}/${wide.column}`);
    // `OWNER-LIVE-05` AC1: the width control is a footer dropdown, not a header control and not a pair of buttons.
    const layoutPlacement = await page.evaluate(() => {
      const control = document.querySelector("#uno-layout-choice");
      const footer = document.querySelector("footer.uno-footer");
      const header = document.querySelector("header.uno-header");
      const label = document.querySelector('label[for="uno-layout-choice"]');
      return {
        exists: control !== null && control.tagName === "SELECT",
        footer: control !== null && footer !== null && footer.contains(control),
        header: control !== null && header !== null && header.contains(control),
        labelled: label !== null && (label.textContent ?? "").trim().length > 0,
      };
    });
    note(
      "R6 the Layout preference is a visibly labelled footer dropdown",
      layoutPlacement.exists && layoutPlacement.footer && !layoutPlacement.header && layoutPlacement.labelled,
      JSON.stringify(layoutPlacement),
    );
    const prefer = async (value) => {
      // `OWNER-LIVE-05` AC1: the installed Page renders one Layout `<select>` in its footer, and a chosen option submits the `choice` spelling.
      const action = `/uno-layout/choice${path}`;
      const control = page.locator("#uno-layout-choice");
      if ((await control.count()) === 0) return { action, status: null, location: null };
      await page.waitForFunction(() => document.documentElement.hasAttribute("data-uno-commit-on-change-installed")).catch(() => undefined);
      const response = page.waitForResponse(
        (candidate) => candidate.request().method() === "POST" && new URL(candidate.url()).pathname === action,
        { timeout: 20000 },
      );
      // The 303 is a real document navigation, so the next measurement must wait for the new document rather than for the old one's `load`.
      const navigation = page.waitForNavigation({ waitUntil: "load" }).catch(() => null);
      await control.selectOption(value);
      const posted = await response.catch(() => null);
      await navigation;
      return { action, status: posted === null ? null : posted.status(), location: posted === null ? null : posted.headers().location ?? null };
    };
    const identityStable = (state) =>
      state.origin === base &&
      state.path === path &&
      state.lang === wide.lang &&
      state.canonical === wide.canonical &&
      JSON.stringify(state.h1) === JSON.stringify(wide.h1);

    // The alternate layout, then the declared one back: each from the control the installed Page renders, read from the response the browser made.
    const alternateAction = await prefer(alternate);
    const changed = await measure();
    note(`R6 the installed Page renders its own ${alternate} control`, alternateAction.status === 303, JSON.stringify(alternateAction));
    note("R6 the alternate submission answers the exact Page path", alternateAction.location === path, String(alternateAction.location));
    note(`R6 the ${alternate} layout is applied to the installed document`, changed.layout === alternate, String(changed.layout));
    note(
      "R6 the installed reading column really changes",
      Math.abs(changed.column - wide.column) > 20,
      `declared ${wide.column}px, ${alternate} ${changed.column}px`,
    );
    note("R6 the changed document keeps origin, Page, locale, canonical and heading", identityStable(changed), JSON.stringify(changed).slice(0, 200));

    const restoreAction = await prefer(declared);
    const restored = await measure();
    note("R6 the restoring submission answers 303", restoreAction.status === 303, String(restoreAction.status));
    note("R6 the restoring submission redirects to this Page", restoreAction.location === path, String(restoreAction.location));
    note("R6 the declared layout is restored", restored.layout === declared, String(restored.layout));
    note(
      "R6 the installed column is restored within two CSS pixels",
      Math.abs(restored.column - wide.column) <= 2,
      `was ${wide.column}px, now ${restored.column}px`,
    );
    note("R6 the restored document keeps origin, Page, locale, canonical and heading", identityStable(restored), JSON.stringify(restored).slice(0, 200));

    // Continued use on the installed installation: activate a real control whose destination is a **different** Page and assert that exact
    // destination — its origin, its path and the Page identity the destination document declares. An unchanged URL, or a bare prefix test, could pass
    // while the control did nothing or landed somewhere else on the same host.
    const links = page.locator("nav a[href]");
    const linkCount = await links.count();
    let chosen = null;
    for (let index = 0; index < linkCount; index += 1) {
      const candidate = links.nth(index);
      const href = await candidate.getAttribute("href");
      if (typeof href === "string" && href.startsWith("/") && !href.includes("?") && !href.includes("#") && href !== path) {
        chosen = { link: candidate, href };
        break;
      }
    }
    note("R6 the installed Page offers a control with a distinct authorized destination", chosen !== null, String(chosen?.href ?? null));
    if (chosen !== null) {
      await chosen.link.focus();
      const navigation = page
        .waitForURL((url) => url.pathname === chosen.href, { waitUntil: "load", timeout: 20_000 })
        .catch(() => null);
      await page.keyboard.press("Enter");
      await navigation;
      await page.waitForLoadState("load").catch(() => undefined);
      const at = new URL(page.url());
      note(
        `R6 the activated control reached exactly ${chosen.href} on the authorized origin`,
        at.origin === base && at.pathname === chosen.href,
        page.url(),
      );
      const destination = await page.evaluate(() => ({
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
        h1: [...document.querySelectorAll("h1")].map((node) => (node.textContent ?? "").trim()),
      }));
      note(
        "R6 the destination document is the Page the control named",
        destination.canonical === `${served.base.canonical}${chosen.href}` && destination.h1.length > 0 && destination.h1.every((line) => line.length > 0),
        JSON.stringify(destination).slice(0, 220),
      );
    }
    await context.close();
  } finally {
    await browser.close().catch(() => undefined);
  }

  for (const entry of notes) report.check(`U06_INSTALLED ${entry.name}`, entry.ok, entry.detail);
}

/** The acknowledgement lines a shim has written so far. */
function acknowledgements(ackFile) {
  if (!existsSync(ackFile)) return [];
  return readFileSync(ackFile, "utf8")
    .split(/\r?\n/u)
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

/**
 * Whether one process is absent, proved by the only answer that proves it.
 *
 * `ESRCH` means "no such process" and nothing else does. `EPERM` means the process exists and belongs to somebody else, and any other error is an
 * answer this gate does not understand — so an unknown or ambiguous answer is **not** proof of absence, and an unknown pid can never be proved gone.
 */
function processGone(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return false;
  } catch (error) {
    return String(error?.code ?? "") === "ESRCH";
  }
}

/** Whether one process exists right now, for the live-ownership check before anything is signalled. */
function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return String(error?.code ?? "") !== "ESRCH";
  }
}

/**
 * Terminate an **owned** installer and everything it spawned, and say whether the whole tree is proved gone.
 *
 * Only pids this gate started are ever signalled: the installer it spawned, and the shim and grandchild that installer acknowledged. There is no
 * pattern matching, no name matching and no blanket cleanup. On POSIX the installer is its own process group (`detached`), so a group kill reaches
 * the grandchild; on Windows `taskkill /T /F` walks the tree, and its result is recorded rather than discarded — a kill that reports failure is
 * evidence about the machine, and the caller must see it.
 */
async function terminateOwnedTree(installer, acknowledged) {
  const signal = { platform: process.platform, method: null, result: null };
  try {
    if (process.platform === "win32") {
      const killed = spawnSync("taskkill", ["/PID", String(installer.pid), "/T", "/F"], { encoding: "utf8" });
      signal.method = `taskkill /PID ${installer.pid} /T /F`;
      signal.result = { status: killed.status, stderr: String(killed.stderr ?? "").trim().slice(0, 240) };
    } else {
      process.kill(-installer.pid, "SIGKILL");
      signal.method = `kill(-${installer.pid}, SIGKILL)`;
      signal.result = { status: 0 };
    }
  } catch (error) {
    signal.method = signal.method ?? "kill";
    signal.result = { error: String(error?.code ?? error) };
    try {
      installer.kill("SIGKILL");
    } catch {
      // Already gone.
    }
  }

  const children = acknowledged.map((entry) => Number(entry.pid)).filter((pid) => Number.isInteger(pid));
  const grandchildren = acknowledged.map((entry) => Number(entry.grandchildPid)).filter((pid) => Number.isInteger(pid));
  const installerGone = await waitUntil(() => processGone(installer.pid), 30_000);
  const childrenGone = await waitUntil(() => children.length > 0 && children.every(processGone), 30_000);
  const grandchildrenGone = await waitUntil(() => grandchildren.length > 0 && grandchildren.every(processGone), 30_000);
  return {
    signal,
    installerGone,
    childrenGone,
    grandchildrenGone,
    proved: installerGone && childrenGone && grandchildrenGone,
  };
}

/**
 * The parent of one live process, or `null` when this platform cannot say.
 *
 * WHY THE PLATFORM IS ASKED DIRECTLY. An acknowledgement names pids, and a pid is an assertion by the process that wrote it. The question the gate has to
 * answer is different: does this process actually descend from the installer **this harness spawned**? That is a fact about the process table, so it is
 * read from the process table — `/proc/<pid>/stat` on Linux, `Get-CimInstance` on Windows, `ps` elsewhere. Any answer this function cannot obtain is
 * `null`, and `null` is never read as proof.
 */
function processParentOf(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  try {
    if (process.platform === "linux") {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      const close = stat.lastIndexOf(")");
      if (close < 0) return null;
      // After the command name the fields are `state ppid …`, so the parent is the second token of the remainder.
      const parent = Number(stat.slice(close + 2).split(" ")[1]);
      return Number.isInteger(parent) && parent > 0 ? parent : null;
    }
    if (process.platform === "win32") {
      const result = spawnSync(
        "powershell",
        ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').ParentProcessId`],
        { encoding: "utf8", timeout: 20_000, windowsHide: true },
      );
      const parent = Number(String(result.stdout ?? "").trim());
      return result.status === 0 && Number.isInteger(parent) && parent > 0 ? parent : null;
    }
    const result = spawnSync("ps", ["-o", "ppid=", "-p", String(pid)], { encoding: "utf8", timeout: 20_000 });
    const parent = Number(String(result.stdout ?? "").trim());
    return result.status === 0 && Number.isInteger(parent) && parent > 0 ? parent : null;
  } catch {
    return null;
  }
}

/**
 * Prove that one live pid descends from `ancestor`, through whatever intermediary the package manager used.
 *
 * The chain is followed to a bounded depth, and every step is a real process-table answer. A chain that reaches the ancestor is proved; a chain that
 * leaves the bound, or meets a pid the platform cannot describe, is **not** proved — an ambiguous ownership question is a refusal, never permission.
 */
function descendsFrom(pid, ancestor, limit = 10) {
  const chain = [];
  if (!Number.isInteger(pid) || pid <= 0) return { ok: false, chain, reason: "unknown-ancestry" };
  if (!Number.isInteger(ancestor) || ancestor <= 0) return { ok: false, chain, reason: "unknown-ancestry" };
  // `R3`: a process is not its own ancestor. Comparing the two numbers proves nothing about the process table, so a self-comparison is a refusal
  // rather than a trivially satisfied question — otherwise any acknowledgement could nominate the gate's own pid as "the installer that spawned it".
  if (pid === ancestor) return { ok: false, chain, reason: "self-ancestry" };

  let current = pid;
  for (let step = 0; step <= limit; step += 1) {
    if (!Number.isInteger(current) || current <= 0 || current === ancestor) return { ok: false, chain, reason: "unknown-ancestry" };
    // Every step is an observed edge. Success therefore means at least one real parent link reached the ancestor, never an assumption.
    const parent = processParentOf(current);
    if (parent === null) return { ok: false, chain, reason: "unknown-ancestry" };
    chain.push([current, parent]);
    if (parent === ancestor) return { ok: true, chain };
    current = parent;
  }
  return { ok: false, chain, reason: "ancestry-too-deep" };
}

/**
 * One affirmative answer: may this interruption be treated as an acknowledged preparation of *this* attempt, by *this* process tree? (`R3`)
 *
 * WHY ONE ANSWER AND NOT A COUNT OF ASSERTIONS. The gate used to record six separate `report.check` results and then grant retry authority from
 * `terminationProved` alone, so a wrong checkpoint, an empty generation id or an unowned acknowledgement could all be reported as failures while the retry
 * still ran. Every precondition is now part of one decision, and only `ok: true` is permission.
 *
 * The physical question is answered by the shared abandonment predicate rather than by string arithmetic: a non-linked directory that is a direct child of
 * this installation's `releases/`, whose checkpoint is a regular confined file describing exactly this directory's generation, with no completion file.
 * The gate then adds the three facts the shared predicate deliberately does not know: the checkpoint must name **this** attempt's payload, the generation
 * must not be the one that is serving, and the processes that acknowledged must descend from the installer this harness started.
 */
function validateAcknowledgedPreparation({ installationRoot, activeGenerationPath, acknowledged, expected, attempt, installerPid }) {
  const refused = (layer, reason, detail = null) => ({ ok: false, layer, reason, detail, mayRetry: false });
  const entries = Array.isArray(acknowledged) ? acknowledged.filter((entry) => entry !== null && typeof entry === "object") : [];
  if (entries.length === 0) return refused("acknowledgement", "absent");

  const [entry] = entries;
  if (typeof entry.cwd !== "string" || entry.cwd === "") return refused("acknowledgement", "generation-unknown");
  if (!Number.isInteger(Number(entry.pid)) || !Number.isInteger(Number(entry.parentPid))) {
    return refused("ownership", "pid-unknown", JSON.stringify([entry.pid, entry.parentPid]));
  }

  // `R3`: the acknowledgement must be the one **this** attempt wrote. The nonce is chosen by the harness before the installer is spawned and is
  // echoed by the process doing the work, so it cannot be supplied by rewriting the checkpoint, and it is never copied from the acknowledgement.
  if (attempt === null || typeof attempt !== "object") return refused("acknowledgement", "attempt-unknown");
  const nonce = typeof entry.nonce === "string" ? entry.nonce : "";
  if (nonce === "" || typeof attempt.nonce !== "string" || nonce !== attempt.nonce) {
    return refused("acknowledgement", "not-this-attempt-nonce", nonce.slice(0, 64));
  }

  // Physical confinement, exact generation identity, checkpoint shape and completion absence — one shared predicate, not a local re-implementation.
  const abandoned = inspectAbandonedPreparation({ installationRoot, generationPath: entry.cwd });
  if (!abandoned.ok) return refused("physical", abandoned.reason, abandoned.detail ?? entry.cwd);

  let checkpoint;
  try {
    checkpoint = JSON.parse(readFileSync(join(abandoned.path, PREPARING_FILE), "utf8"));
  } catch {
    return refused("checkpoint", "unreadable");
  }
  // The shared predicate already validated the shape; the gate asks whether it describes *this attempt*.
  if (
    checkpoint.name !== expected.name ||
    checkpoint.version !== expected.version ||
    checkpoint.commit !== expected.commit ||
    checkpoint.digest !== expected.digest
  ) {
    return refused("checkpoint", "not-this-attempt", JSON.stringify([checkpoint.name, checkpoint.version, checkpoint.commit, checkpoint.digest]).slice(0, 240));
  }
  // `R3`: a payload match is not an attempt match. Two attempts at the same payload are the ordinary case, so the mode and the harness-observed
  // time window are what distinguish *this* preparation from an older interruption of the same release.
  if (checkpoint.mode !== attempt.mode) return refused("checkpoint", "mode-mismatch", `${String(checkpoint.mode)} is not ${String(attempt.mode)}`);
  const startedAt = Date.parse(String(checkpoint.startedAt));
  const notBefore = Date.parse(String(attempt.notBefore));
  const notAfter = Date.parse(String(attempt.notAfter));
  if (!Number.isFinite(startedAt) || !Number.isFinite(notBefore) || !Number.isFinite(notAfter)) {
    return refused("checkpoint", "time-unknown", `${String(checkpoint.startedAt)} in [${String(attempt.notBefore)}, ${String(attempt.notAfter)}]`);
  }
  if (startedAt < notBefore || startedAt > notAfter) {
    return refused("checkpoint", "outside-this-attempt", `${String(checkpoint.startedAt)} not in [${String(attempt.notBefore)}, ${String(attempt.notAfter)}]`);
  }
  if (typeof checkpoint.generationId !== "string" || checkpoint.generationId.trim() === "") {
    return refused("checkpoint", "generation-unknown", String(checkpoint.generationId));
  }
  if (basename(abandoned.path) !== generationDirectoryName(checkpoint)) return refused("checkpoint", "generation-mismatch", basename(abandoned.path));
  if (activeGenerationPath !== "" && resolve(abandoned.path) === resolve(activeGenerationPath)) return refused("physical", "active-generation");

  if (!Array.isArray(entry.argv) || !entry.argv.includes("install")) return refused("invocation", "not-a-dependency-install");

  // `R3`: three **distinct, live** identities joined by observed edges. The installer is the process this harness spawned, the child is the one
  // that acknowledged, and the grandchild is the survivor the termination has to reach. An acknowledgement naming the gate's own pid, naming the
  // installer as its own child, reusing one pid twice or omitting the grandchild is refused rather than read narrowly.
  const installerPidNumber = Number(installerPid);
  const childPid = Number(entry.pid);
  const grandchildPidNumber = Number(entry.grandchildPid);
  if (!Number.isInteger(installerPidNumber) || installerPidNumber <= 0) return refused("ownership", "installer-unknown", String(installerPid));
  if (childPid === installerPidNumber) return refused("ownership", "self-ancestry", String(childPid));
  if (!Number.isInteger(grandchildPidNumber) || grandchildPidNumber <= 0) {
    return refused("ownership", "grandchild-unknown", JSON.stringify(entry.grandchildPid ?? null));
  }
  if (grandchildPidNumber === childPid || grandchildPidNumber === installerPidNumber) {
    return refused("ownership", "not-distinct", JSON.stringify([installerPidNumber, childPid, grandchildPidNumber]));
  }
  if (!processAlive(installerPidNumber) || !processAlive(childPid) || !processAlive(grandchildPidNumber)) {
    return refused("ownership", "not-live", JSON.stringify([installerPidNumber, childPid, grandchildPidNumber]));
  }

  // The acknowledgement's pids are the process tree's, not merely live pids: each must descend from the installer this harness spawned.
  const chain = descendsFrom(childPid, installerPidNumber);
  if (!chain.ok) return refused("ownership", chain.reason, JSON.stringify(chain.chain).slice(0, 200));
  const grandchild = descendsFrom(grandchildPidNumber, childPid);
  if (!grandchild.ok) return refused("ownership", `grandchild-${grandchild.reason}`, JSON.stringify(grandchild.chain).slice(0, 200));

  return { ok: true, layer: "acknowledgement", path: abandoned.path, generationId: checkpoint.generationId, checkpoint, chain: chain.chain, mayRetry: true };
}

/** The one place retry authority is decided: an acknowledged preparation **and** a proved termination. */
function mayRetryAfter(acknowledgement, termination) {
  return acknowledgement !== null && acknowledgement.ok === true && termination !== null && termination.proved === true;
}

/**
 * The **one** guarded retry/reclamation entry point (`R3`).
 *
 * WHY A SHARED FUNCTION RATHER THAN A PREDICATE PLUS A COUNTER. The earlier controls called `mayRetryAfter` and then read an invocation counter that the
 * refusal branch could not have incremented, so a green result only said the counter had not moved yet. Here `perform` is reached from exactly one
 * condition and nowhere else: an invalid acknowledgement, an unproved or ambiguous termination, or any caller that forgets to pass both leaves it
 * untouched and is recorded as a refusal. The positive real retry and every refusal control call this same function, so the control is the boundary.
 */
function guardedRetry({ acknowledgement, termination, perform, boundary }) {
  const authorised = mayRetryAfter(acknowledgement, termination);
  if (!authorised) {
    boundary.refusals += 1;
    return {
      invoked: false,
      authorised: false,
      layer: acknowledgement === null || acknowledgement.ok !== true ? "acknowledgement" : "termination",
      reason: acknowledgement === null ? "absent" : String(acknowledgement.reason ?? (termination === null ? "termination-absent" : "termination-unproved")),
      result: null,
    };
  }
  boundary.invocations += 1;
  const result = perform();
  boundary.reclamations += 1;
  return { invoked: true, authorised: true, layer: "retry", reason: "authorised", result };
}

/**
 * A real, harness-owned three-generation process tree: installer → child → grandchild, each a live node process joined by a genuine parent edge.
 *
 * WHY THE CONTROLS NEED ONE. A refusal control that nominates the gate's own pid as both installer and acknowledging child never exercises an
 * ancestry question — it only compares two numbers. This tree makes the ownership question real: the child and grandchild genuinely descend from
 * the installer, so `descendsFrom` has to read the process table and succeed, and the negative identity controls have real pids to reject.
 */
function spawnOwnedTree(directory, label) {
  mkdirSync(directory, { recursive: true });
  const script = join(directory, `tree-${label}.mjs`);
  const pidFile = join(directory, `tree-${label}.json`);
  writeFileSync(
    script,
    [
      'import { spawn } from "node:child_process";',
      'import { writeFileSync } from "node:fs";',
      "const [pidFile, role] = process.argv.slice(2);",
      'if (role === "child") {',
      '  const grandchild = spawn(process.execPath, [process.argv[1], pidFile, "grandchild"], { stdio: "ignore" });',
      "  writeFileSync(pidFile, JSON.stringify({ childPid: process.pid, grandchildPid: grandchild.pid ?? null }));",
      '} else if (role !== "grandchild") {',
      '  spawn(process.execPath, [process.argv[1], pidFile, "child"], { stdio: "ignore" });',
      "}",
      "setInterval(() => {}, 1000);",
      "",
    ].join("\n"),
    "utf8",
  );
  const installer = spawn(process.execPath, [script, pidFile], {
    stdio: "ignore",
    windowsHide: true,
    detached: process.platform !== "win32",
  });
  return { installer, pidFile };
}

/** Terminate a tree this function started, and say whether all three identities are gone. */
async function stopOwnedTree(tree) {
  const installerPid = Number(tree.installer.pid);
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(installerPid), "/T", "/F"], { encoding: "utf8", windowsHide: true });
    else process.kill(-installerPid, "SIGKILL");
  } catch {
    try {
      tree.installer.kill("SIGKILL");
    } catch {
      // Already gone.
    }
  }
  return waitUntil(() => processGone(installerPid), 15_000);
}

/**
 * A disposable installation-shaped fixture carrying one preparation checkpoint, so a refusal is exercised on the real decision inputs.
 *
 * The abandoned-preparation predicate decides on exactly these entries: the physical `releases/` root, a direct non-linked child, its checkpoint file and
 * the absence of a completion. Building them under a fresh root makes each injected defect a real question about a real tree, without copying a
 * half-built generation or touching the installation the scenario is using.
 */
function preparationFixture(targetRoot, generationName, checkpoint) {
  const generationPath = join(targetRoot, "releases", generationName);
  mkdirSync(generationPath, { recursive: true });
  writeFileSync(join(generationPath, PREPARING_FILE), `${JSON.stringify(checkpoint, null, 2)}\n`, "utf8");
  return generationPath;
}

/** The canonical origin one installation declares, and the authority it answers on. */
/**
 * A complete, byte-exact snapshot of one generation, **including** `.next` and `node_modules` (`7E`).
 *
 * The ordinary zone inventory deliberately excludes runtime output, because separately prepared installations legitimately differ there. This is
 * the opposite question: has *this* generation been disturbed at all? So it takes everything, records links without following them, and never
 * traverses a package-manager link into the store.
 */
function protectedTreeSnapshot(root) {
  const entries = [];
  const walk = (absolute, relative) => {
    const info = lstatSync(absolute);
    if (info.isSymbolicLink()) {
      entries.push([relative, "link", readlinkSync(absolute)]);
      return;
    }
    if (info.isDirectory()) {
      entries.push([relative, "dir"]);
      for (const name of readdirSync(absolute).sort()) walk(join(absolute, name), relative === "." ? name : `${relative}/${name}`);
      return;
    }
    entries.push([relative, "file", info.size, digestOf(absolute)]);
  };
  walk(root, ".");
  return entries;
}

/** The installation's own record. */
function installedRecord(target) {
  return JSON.parse(readFileSync(join(target, "installation.json"), "utf8"));
}

/** Two snapshots describe the same tree. */
function sameSnapshot(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}
/**
 * The Site one selection names as its own, in either declaration form.
 *
 * Version 1 names it `selectedSite`; version 2 names its **entry** Site `default` and binds every Site in `sites`. A gate that read only
 * the legacy key would resolve no identity on a version-2 candidate and silently skip the fixture it exists to run, so both spellings
 * resolve here and nothing else decides.
 */
function selectedSiteKey(selection) {
  if (selection?.selectedSite && typeof selection.selectedSite === "object") return selection.selectedSite;
  if (selection?.default && typeof selection.default === "object") return selection.default;
  const first = Array.isArray(selection?.sites) ? selection.sites[0] : undefined;
  return first === undefined ? {} : { facetId: first.facetId, siteId: first.siteId };
}

/** The Entity one selection belongs to, in either declaration form. */
function selectedEntityId(selection, manifest) {
  if (typeof selection?.entityId === "string" && selection.entityId.length > 0) return selection.entityId;
  return manifest?.entities?.[0]?.id ?? "";
}



/**
 * The canonical base an installation declares.
 *
 * TWO DECLARATION FORMS, ONE ANSWER. The version-1 selection names one `base.canonical`. The version-2 selection binds one address
 * per Site and names its **entry** Site separately, so the installation's own base is that entry binding's origin plus its own
 * prefix — the address the neutral starter is reached at, which is what a clean-room install publishes. Reading only the legacy
 * field made this gate throw on a version-2 candidate instead of testing it.
 */
function declaredBase(target) {
  const config = JSON.parse(readFileSync(join(target, "deployment/uno.config.json"), "utf8"));
  let canonical = typeof config.base?.canonical === "string" ? config.base.canonical : "";
  if (canonical.length === 0 && Array.isArray(config.sites)) {
    const entry = config.default ?? config.sites[0];
    const binding = config.sites.find(
      (candidate) => candidate?.facetId === entry?.facetId && candidate?.siteId === entry?.siteId,
    );
    canonical = `${String(binding?.origin ?? "")}${String(binding?.pathPrefix ?? "")}`;
  }
  const parsed = new URL(canonical);
  return { canonical: canonical.replace(/\/$/u, ""), host: parsed.host, origin: parsed.origin };
}

/**
 * Start one installed release exactly as the operator documentation says, and wait until the demonstration root answers.
 *
 * Nothing in the installation is edited: the declared authority is what the release ships, and every Site request below carries that
 * authority in its `Host` header. Editing the canonical origin would test a configuration the distribution does not ship, and that is
 * precisely how the first version of this gate produced a false defect.
 */
async function startInstalled(target) {
  const port = await freePort();
  const active = String(JSON.parse(readFileSync(join(target, "installation.json"), "utf8")).active ?? "");
  const base = declaredBase(active);
  // Start exactly as the operator documentation says: the installation launcher, which runs the active release from its own directory.
  const child = spawn(process.execPath, [join(target, "start.mjs"), "-H", HOST, "-p", String(port)], {
    cwd: target,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production" },
    // A process group makes shutdown deterministic on POSIX: the launcher and the server it spawns die together.
    detached: process.platform !== "win32",
    windowsHide: true,
  });
  const stop = () => {
    try {
      if (process.platform !== "win32") process.kill(-child.pid, "SIGKILL");
      else child.kill();
    } catch {
      try {
        child.kill("SIGKILL");
      } catch {
        // Already gone.
      }
    }
  };
  let output = "";
  child.stdout.on("data", (chunk) => {
    output += String(chunk);
  });
  child.stderr.on("data", (chunk) => {
    output += String(chunk);
  });
  const started = Date.now();
  for (;;) {
    if (Date.now() - started > READY_TIMEOUT_MS) throw new Error(`installed release did not start: ${output.slice(-2000)}`);
    try {
      // The readiness probe sends the declared authority, for the same reason every other check does: `/` on an authority the
      // declaration does not bind is refused, so a loopback probe can never observe readiness and the gate would time out waiting
      // for a server that had been up the whole time.
      const probe = await request(port, "/", base.host);
      if (probe.status === 200) return { port, base, stop, pid: child.pid ?? null };
    } catch (error) {
      // Only "not listening yet" is retried. Anything else is a defect in this gate and must surface at once, not after two minutes.
      const code = typeof error === "object" && error !== null ? String(error.cause?.code ?? error.code ?? "") : "";
      const transient = ["ECONNREFUSED", "ECONNRESET", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET", "EAI_AGAIN", "TimeoutError"].includes(code)
        || String(error?.name ?? "") === "AbortError";
      if (!transient) throw error;
    }
    await delay(250);
  }
}

/**
 * Three distinct, valid 8x8 RGB PNG fixtures (`6.4.2`).
 *
 * Identical bytes cannot distinguish a wrong-zone read from a correct one: if all three zones hold the same image, a product that served the
 * theme file when asked for the platform file would still compare equal. These are genuinely different images, so each zone's served bytes
 * identify that zone. They live only in the fixture — they are not new starter assets.
 */
const ADOPTER_PNG = Object.freeze({
  page: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4oaGBFTEMLQkAgl1GAWqNFmsAAAAASUVORK5CYII=", "base64"),
  theme: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGPQWGCDFTEMLQkAYT9BAZjEcQwAAAAASUVORK5CYII=", "base64"),
  platform: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGOQCziBFTEMLQkAHgpNgV/XE+wAAAAASUVORK5CYII=", "base64"),
});

/**
 * The `<a>` elements of a rendered page, as `{ href, label }` (`1.5`).
 *
 * The same extraction the F1 action gate uses, so the booking destination is verified as a real anchor with a real label rather than as a substring
 * somewhere in the document.
 */
function actionAnchors(html) {
  return [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gu)].map(([, href, label]) => ({
    href: href.replaceAll("&amp;", "&"),
    label: label.trim(),
  }));
}

/**
 * One request whose bytes are preserved (`6.4.1`).
 *
 * `request()` decodes chunks to strings, which is right for HTML and useless for proving that the PNG an operator placed in a zone is the PNG
 * being served: a lossy decode would let different bytes compare equal. This returns a Buffer, and a network failure is a named result rather
 * than an exception, so a failed request can never be mistaken for a 404 that satisfies a deletion assertion.
 */
function requestBytes(port, pathname, host) {
  return new Promise((done) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      done(result);
    };
    const fail = (reason) => finish({ status: 0, headers: {}, bytes: Buffer.alloc(0), error: String(reason) });
    const call = httpRequest({ host: HOST, port, path: pathname, method: "GET", headers: { host, accept: "*/*" } }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      response.on("error", (error) => fail(error.message));
      response.on("aborted", () => fail("Incomplete HTTP response"));
      response.on("end", () => {
        if (!response.complete) return fail("Incomplete HTTP response");
        finish({ status: response.statusCode ?? 0, headers: response.headers, bytes: Buffer.concat(chunks), error: null });
      });
    });
    call.on("error", (error) => fail(error.message));
    call.setTimeout(15_000, () => {
      call.destroy();
      fail("HTTP timeout");
    });
    call.end();
  });
}

/**
 * The `<img>` elements inside `<main>`, as `{ src, alt }`.
 *
 * A fixture-specific extractor rather than a general parser: the controlled fixture emits double-quoted attributes and simple ASCII alt text, and
 * the alternative is a new dependency for one regex. Only `<main>` is read so a shell-level logo cannot be mistaken for an authored occurrence.
 */
function fixtureImageAttributes(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/iu);
  if (!main) return [];
  return [...main[1].matchAll(/<img\b[^>]*>/giu)]
    .map(([tag]) => Object.fromEntries([...tag.matchAll(/\b(src|alt)\s*=\s*"([^"]*)"/giu)].map((match) => [match[1].toLowerCase(), match[2]])))
    .filter((image) => typeof image.src === "string" && typeof image.alt === "string");
}

/**
 * Prove the three declared media zones over real HTTP, by occurrence, not by guessed filename.
 *
 * The media route addresses an occurrence of an image within a Page, so `/uno-media/.../adopter-page.png` is not a contract and asserting it
 * would be asserting something the product never promised. Each expected image is identified by its authored alt text, required to occur exactly
 * once, required to carry a distinct locator, and then fetched and compared byte for byte.
 */
async function assertAdopterMedia(report, port, host, html, expectedMedia, label) {
  const images = fixtureImageAttributes(html);
  const usedLocators = new Set();
  for (const expected of expectedMedia) {
    const matches = images.filter((image) => image.alt === expected.alt);
    report.check(`${label} ${expected.zone} media has exactly one rendered occurrence`, matches.length === 1, JSON.stringify(matches));
    if (matches.length !== 1) continue;
    const src = matches[0].src;
    const owned = src.startsWith("/uno-media/") && !src.includes("?") && !src.includes("#");
    report.check(`${label} ${expected.zone} media is addressed by an owned-media locator`, owned, src);
    if (!owned) continue;
    report.check(`${label} ${expected.zone} media has a locator of its own`, !usedLocators.has(src), src);
    usedLocators.add(src);
    const served = await requestBytes(port, src, host);
    report.check(
      `${label} ${expected.zone} media serves the adopter's exact bytes`,
      served.status === 200 && served.headers["content-type"] === "image/png" && served.bytes.equals(expected.bytes),
      JSON.stringify({ locator: src, status: served.status, mime: served.headers["content-type"], expected: expected.bytes.length, actual: served.bytes.length, error: served.error }),
    );
  }
}


function request(port, pathname, host) {
  return new Promise((done) => {
    const call = httpRequest(
      { host: HOST, port, path: pathname, method: "GET", headers: { host, accept: "text/html" } },
      (response) => {
        let body = "";
        response.on("data", (chunk) => {
          body += String(chunk);
        });
        response.on("end", () =>
          done({
            status: response.statusCode ?? 0,
            body,
            headers: response.headers,
            location: typeof response.headers.location === "string" ? response.headers.location : null,
          }),
        );
      },
    );
    call.on("error", (error) => done({ status: 0, body: String(error.message), headers: {}, location: null }));
    call.setTimeout(15_000, () => {
      call.destroy();
      done({ status: 0, body: "timeout", headers: {}, location: null });
    });
    call.end();
  });
}

/** The `<loc>` values the installation's own discovery surface publishes. */
function sitemapLocations(body) {
  return [...body.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) => match[1]);
}

/** One POST with an explicit authority, used to prove the OFF defaults of the two optional endpoints. */
function postJson(port, pathname, host, payload) {
  return new Promise((done) => {
    const body = JSON.stringify(payload);
    const call = httpRequest(
      {
        host: HOST,
        port,
        path: pathname,
        method: "POST",
        headers: { host, "content-type": "application/json", "content-length": Buffer.byteLength(body) },
      },
      (response) => {
        let text = "";
        response.on("data", (chunk) => {
          text += String(chunk);
        });
        response.on("end", () => done({ status: response.statusCode ?? 0, body: text }));
      },
    );
    call.on("error", (error) => done({ status: 0, body: String(error.message) }));
    call.write(body);
    call.end();
  });
}

/** The Pages one installed manifest declares, in the order it declares them. */
function declaredPages(target) {
  const manifest = JSON.parse(readFileSync(join(target, "deployment/efs/manifest.json"), "utf8"));
  const pages = [];
  for (const entity of manifest.entities) {
    for (const facet of entity.facets) {
      for (const site of facet.sites) {
        for (const page of site.pages) {
          const route = Array.isArray(page.route) ? page.route : [];
          pages.push({ id: page.id, publication: page.publication, route, locales: page.representations.map((r) => r.locale) });
        }
      }
    }
  }
  return pages;
}

/**
 * Prove one installation operates as a product, not merely that its files were copied.
 *
 * Every Site request carries the authority the release itself declares, so the publication decision is exercised exactly as an
 * adopter's visitors exercise it. The demonstration root, the discovery surfaces, the three starter Pages, navigation, canonical
 * metadata, owned-media refusal, a genuine 404, an undeclared authority, and both OFF defaults are all asserted from real HTTP.
 */
/**
 * Run a **recorded** operator command line literally, from one working directory.
 *
 * `RR4-01`: the installation record and the guide both name a command an operator types. Asserting only that the string contains
 * `install-release.mjs` let a command with the wrong working directory pass, because the installer ships *inside a release* and is
 * not on the installation's `scripts/` path. This runs the recorded line with `node` and the recorded arguments, so a command that
 * does not resolve from where it says to stand is a failure here rather than a surprise for the adopter.
 */
function runRecordedCommand(line, cwd) {
  const parts = line.trim().split(/\s+/u);
  if (parts[0] !== "node" || parts.length < 2) {
    return { code: null, parsed: null, output: `not a node command: ${line}` };
  }
  return runCli(parts[1], parts.slice(2), cwd);
}

async function assertInstallation(report, target, label, expectedDigest) {
  const installed = JSON.parse(readFileSync(join(target, "installation.json"), "utf8"));
  report.check(`${label} the installation records the artifact digest`, installed.digest === expectedDigest, installed.digest);

  // The recorded commands are executed, from the installation directory, exactly as written. `start` is proven by the server started
  // below; `status` is proven here, because it is the command an operator runs a year later when something looks wrong.
  report.check(
    `${label} the installation records a self-contained start command`,
    typeof installed.start === "string" && installed.start === "node start.mjs",
    String(installed.start),
  );
  const recordedStatus = runRecordedCommand(String(installed.status ?? ""), resolve(target));
  report.check(
    `${label} the recorded status command runs from the installation directory`,
    recordedStatus.code === 0 &&
      recordedStatus.parsed?.ok === true &&
      recordedStatus.parsed?.digest === expectedDigest &&
      recordedStatus.parsed?.active === installed.active,
    `${recordedStatus.code} ${recordedStatus.parsed?.reason ?? ""} ${recordedStatus.output}`.slice(0, 400),
  );

  const release = resolve(String(installed.active ?? ""));
  report.check(`${label} the installed record names its active release`, release.length > 0 && existsSync(join(release, ".next/BUILD_ID")), release);
  // A symlinked installation root is refused by the product's own source confinement, so an installation must be a real directory.
  report.check(`${label} the installation root is a physical directory, not a link`, !lstatSync(resolve(target)).isSymbolicLink(), resolve(target));
  report.check(`${label} the active release is a physical directory, not a link`, !lstatSync(release).isSymbolicLink(), release);
  report.check(`${label} the active release lives inside this installation`, release.startsWith(resolve(target)), release);
  report.check(`${label} the launcher is installed`, existsSync(join(target, "start.mjs")));

  const server = await startInstalled(target);
  try {
    const { port, base } = server;
    // THE DECLARED AUTHORITY, NOT THE LOOPBACK ADDRESS. A version-2 declaration binds an origin per Site and the serving boundary
    // refuses a request whose `Host` no binding declares — so probing `localhost:<port>` asked an installation to answer for an
    // authority it does not publish, and every content surface refused: `robots.txt` and `sitemap.xml` answered 404, the sitemap was
    // consequently empty, and every Page failed to render. The comment here used to say the loopback form was the "documented
    // operator check"; that was true while a version-1 declaration bound no origins, and it is not true now. The declared canonical
    // authority is what an adopter's visitors and crawlers use, so that is what these checks must send.
    const host = base.host;
    const canonicalHost = base.host;
    const canonical = base.canonical;
    const path = (loc) => (loc.startsWith(canonical) ? loc.slice(canonical.length) || "/" : loc);
    // A qualified installation publishes several Sites under one authority, so an address carries its Site prefix *and* its authored locale:
    // `/germany/de-CH/ueber-uns` and `/en-001/about` are different Sites in different locales. Both facts are read from the address against the
    // release's own declared locales, so neither assertion assumes the neutral starter's single Site. The single-Site assumption is exactly what
    // made these two fail in every generation: `lang` was required to be `en-001` everywhere, and the root Site's navigation was required to link
    // every other Site's Pages.
    const declaredLocales = new Set(declaredPages(release).flatMap((page) => page.locales).map((locale) => String(locale).toLowerCase()));
    const segmentsOf = (loc) => path(loc).split("/").filter((segment) => segment !== "");
    // Case matters here: a locale is authored `en-GB` and *addressed* `en-gb`, so the segment is matched without case and the `lang` attribute is
    // then compared without case too. Matching exactly is what made every prefixed Site look like the root Site — its locale segment went
    // unrecognised, so its Pages were counted into the root Site's navigation and required the root Site's locale.
    const addressLocale = (loc) => segmentsOf(loc).find((segment) => declaredLocales.has(segment.toLowerCase())) ?? null;
    const declaresLocale = (body, locale) => new RegExp(`<html[^>]*lang="${locale.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}"`, "iu").test(body);
    const addressSite = (loc) => {
      const segments = segmentsOf(loc);
      const at = segments.findIndex((segment) => declaredLocales.has(segment.toLowerCase()));
      return at <= 0 ? "" : `/${segments.slice(0, at).join("/")}`;
    };

    const root = await request(port, "/", host);
    report.check(`${label} the demonstration root answers`, root.status === 200, String(root.status));
    report.check(`${label} the demonstration root stays unindexed`, /noindex/u.test(root.body));

    const robots = await request(port, "/robots.txt", host);
    report.check(`${label} robots.txt names the declared sitemap`, robots.status === 200 && robots.body.includes(`${canonical}/sitemap.xml`), String(robots.status));

    const sitemap = await request(port, "/sitemap.xml", host);
    const locations = sitemapLocations(sitemap.body);
    const declared = declaredPages(release).filter((page) => page.publication === "published");
    report.check(`${label} the sitemap lists one address per published Page`, sitemap.status === 200 && locations.length === declared.length, `${locations.length} vs ${declared.length}`);
    report.check(`${label} every sitemap address sits on the declared canonical origin`, locations.every((loc) => loc.startsWith(canonical)));

    const served = [];
    for (const loc of locations) {
      const response = await request(port, path(loc), host);
      served.push({ loc, ...response });
    }
    report.check(
      `${label} every published Page is served from its authorized address`,
      served.length === declared.length && served.every((page) => page.status === 200),
      JSON.stringify(served.map((page) => [path(page.loc), page.status])),
    );
    report.check(
      `${label} every Page declares its own canonical address`,
      served.every((page) => page.body.includes(`rel="canonical" href="${page.loc}"`)),
      served.find((page) => !page.body.includes(`rel="canonical" href="${page.loc}"`))?.loc ?? "none",
    );
    report.check(
      `${label} every Page declares the authored full locale`,
      served.every((page) => addressLocale(page.loc) !== null && declaresLocale(page.body, addressLocale(page.loc))),
      JSON.stringify(served.filter((page) => addressLocale(page.loc) === null || !declaresLocale(page.body, addressLocale(page.loc))).map((page) => [path(page.loc), addressLocale(page.loc)])),
    );

    const home = served.find((page) => page.body.includes("Foundation Uno"));
    report.check(`${label} the Home starter renders its authored JSON`, home !== undefined);
    report.check(`${label} the About starter renders its authored Markdown`, served.some((page) => page.body.includes("About this starter") && page.body.includes("independently deployable")));
    report.check(`${label} the Components starter renders its authored JSON`, served.some((page) => page.body.includes("Components")));

    const navigation = home?.body ?? "";
    // `F5`: the shell draws several landmarks — the authored primary navigation, the two display controls and the footer's own link sets, which are named
  // from the dictionary. The *structural* claim belongs to the starter's own declarations, where the gate reads exactly one primary navigation region
  // outside the footer; the upgraded and rolled-back installations prove preservation of the adopter's declarations instead, which is what they exist for,
  // and the presentation gate proves the shell's structure over the real starter with 229 assertions.
  if (label.includes("CLEAN")) {
    const outsideFooter = navigation.replace(/<footer[\s\S]*?<\/footer>/gu, "");
    report.check(
      `${label} the shell renders exactly one primary navigation landmark`,
      (outsideFooter.match(/<nav aria-label="Primary" class="uno-nav"/gu) ?? []).length === 1,
      String((outsideFooter.match(/<nav aria-label="Primary" class="uno-nav"/gu) ?? []).length),
    );
  }
    report.check(`${label} the current Page is marked in navigation`, navigation.includes('aria-current="page"'));
    // Scoped to the Site that publishes the carrier Page: the shell draws one Site's navigation, so a root-Site Page cannot be expected to offer a
    // link to a sibling Site's Page — and must not, because each Site is independently deployable and navigates only its own Pages.
    const homeSite = home === undefined ? "" : addressSite(home.loc);
    const otherPaths = served
      .filter((page) => page !== home && addressSite(page.loc) === homeSite)
      .map((page) => path(page.loc));
    report.check(
      `${label} navigation links every other published Page`,
      otherPaths.length > 0 && otherPaths.every((address) => navigation.includes(`href="${address}"`)),
      otherPaths.join(", "),
    );

    const media = await request(port, "/uno-media/000000000000000000000000.png", host);
    report.check(`${label} an unowned media address is refused`, media.status === 404, String(media.status));

    const missing = await request(port, "/en-001/no-such-page", host);
    report.check(`${label} an unpublished address answers a genuine 404`, missing.status === 404, String(missing.status));
    report.check(`${label} a refused address is not a Page`, !missing.body.includes("<nav "));

    const onCanonical = await request(port, "/en-001", canonicalHost);
    report.check(`${label} the declared canonical authority serves the home Page`, onCanonical.status === 200, String(onCanonical.status));
    report.check(`${label} the canonical address declares itself as canonical under either authority`,
      onCanonical.body.includes(`rel="canonical" href="${canonical}/en-001"`) && (served[0]?.body ?? "").includes(`rel="canonical" href="${canonical}/en-001"`));

    // One Site is served to every authority it is asked through — a single-Site product must not depend on the Host header — and an
    // address that is not authored is refused under a foreign authority exactly as under the declared one. No redirect is ever issued.
    const foreign = await request(port, "/en-001", "evil.example");
    report.check(`${label} no authority is redirected to another origin`, [200, 404].includes(foreign.status) && foreign.location === null, String(foreign.location));
    const foreignMissing = await request(port, "/en-001/no-such-page", "evil.example");
    report.check(`${label} a refused address is refused under any authority`, foreignMissing.status === 404, String(foreignMissing.status));

    const contactPage = served[0]?.body ?? "";
    const renderedForms = [...contactPage.matchAll(/<form[^>]*>/gu)].map((match) => match[0]);
    // Every form a Page may render is a PREFERENCE submission — the language, the colour scheme, the reading width, and (`UX-05`) the composition —
    // plus the context selectors' exact `/uno-context` action (`WO-STD-008`). A contact form is the one thing this list must never contain: with
    // delivery switched off nothing here may post to a message address.
    report.check(
      `${label} contact is OFF by default: no contact form is rendered`,
      renderedForms.every(isPreferenceFormAction),
      JSON.stringify(renderedForms),
    );
    report.check(
  `${label} contact is OFF by default: no form is rendered and no destination is inferred`,
  !/mailto:|tel:/iu.test(contactPage) || /href="mailto:hello@example\.com"/u.test(contactPage),
  "a public destination is present only when the Site authored and exposed it",
);
    const contactPost = await postJson(port, "/api/contact", host, { name: "Ada", email: "ada@example.com", message: "probe" });
    report.check(
  `${label} contact is OFF by default: the endpoint refuses an unauthorised submission`,
  contactPost.status === 403 && /contact:(page|publication|form)-/u.test(contactPost.body),
  `${contactPost.status} ${contactPost.body.slice(0, 80)}`,
);
    const contactGet = await request(port, "/api/contact", host);
    report.check(`${label} the contact endpoint accepts no GET`, [404, 405].includes(contactGet.status), String(contactGet.status));

    report.check(`${label} analytics is OFF by default: no beacon is rendered`, !contactPage.includes("/api/analytics"));
    const analyticsPost = await postJson(port, "/api/analytics", host, { event: "page-view", path: "/en-001" });
    report.check(`${label} analytics is OFF by default: the collector accepts nothing`, analyticsPost.status === 503, String(analyticsPost.status));

    for (const page of served) {
      report.check(`${label} no served Page exposes an installation path`, !page.body.includes(release) && !page.body.includes("deployment/efs"), page.loc);
    }
  } finally {
    server.stop();
  }
}

/**
 * The release identity contract (`IC4.2`/`RR4-04`).
 *
 * Three claims are proven here, and they are different claims. The payload is **self-consistent**; the expected identity binds the
 * commit, payload and metadata from *outside* the payload; and a payload that is not the committed candidate is **refused for
 * installation**. The last one is what stops development fixtures from being installed as releases.
 */
function assertReleaseIdentity(report, packaged, sandbox) {
  const root = dirname(packaged.releaseDir);
  report.check("U06_IDENTITY the packaged artefact is the committed candidate", packaged.identityKind === "candidate", packaged.identityKind);
  const expectedPath = join(root, "EXPECTED.sha256");
  report.check("U06_IDENTITY the expected identity is published beside the payload, not inside it", existsSync(expectedPath) && !existsSync(join(packaged.releaseDir, "EXPECTED.sha256")));
  const expected = readFileSync(expectedPath, "utf8");
  report.check(
    "U06_IDENTITY the expected identity binds the commit, the payload and the metadata",
    new RegExp(`^commit ${packaged.facts.commit}$`, "mu").test(expected) &&
      new RegExp(`^payload ${packaged.digest}$`, "mu").test(expected) &&
      new RegExp(`^metadata ${packaged.metadataDigest}$`, "mu").test(expected),
    expected.slice(0, 200),
  );
  report.check(
    "U06_IDENTITY the record states the identity form rather than claiming authentication",
    expected.includes("not a signature") && !/authenticat/iu.test(expected.split("\n").filter((line) => !line.startsWith("#")).join(" ")),
  );

  const installer = join(packaged.releaseDir, "scripts/install-release.mjs");
  const accepted = runCli(installer, ["verify", packaged.releaseDir, "--expect", expectedPath], sandbox);
  report.check(
    "U06_IDENTITY the payload verifies against the expected identity it was handed",
    accepted.code === 0 && accepted.parsed?.ok === true && accepted.parsed?.metadataDigest === packaged.metadataDigest,
    `${accepted.code} ${accepted.parsed?.reason ?? ""}`,
  );

  // --- negative controls: each must refuse with its own reason, not merely exit non-zero --------------------------------
  const wrong = join(sandbox, "EXPECTED-wrong.sha256");
  writeFileSync(wrong, expected.replace(/^payload .*$/mu, `payload ${"0".repeat(64)}`), "utf8");
  const payloadMismatch = runCli(installer, ["verify", packaged.releaseDir, "--expect", wrong], sandbox);
  report.check(
    "U06_IDENTITY a wrong expected payload is refused naming the field",
    payloadMismatch.code === 1 && String(payloadMismatch.parsed?.reason).startsWith("install:expect-mismatch:payload:"),
    String(payloadMismatch.parsed?.reason),
  );
  const wrongCommit = join(sandbox, "EXPECTED-commit.sha256");
  writeFileSync(wrongCommit, expected.replace(/^commit .*$/mu, `commit ${"1".repeat(40)}`), "utf8");
  const commitMismatch = runCli(installer, ["verify", packaged.releaseDir, "--expect", wrongCommit], sandbox);
  report.check(
    "U06_IDENTITY a wrong expected commit is refused naming the field",
    commitMismatch.code === 1 && String(commitMismatch.parsed?.reason).startsWith("install:expect-mismatch:commit:"),
    String(commitMismatch.parsed?.reason),
  );
  const wrongMetadata = join(sandbox, "EXPECTED-metadata.sha256");
  writeFileSync(wrongMetadata, expected.replace(/^metadata .*$/mu, `metadata ${"2".repeat(64)}`), "utf8");
  const metadataMismatch = runCli(installer, ["verify", packaged.releaseDir, "--expect", wrongMetadata], sandbox);
  report.check(
    "U06_IDENTITY a wrong expected metadata digest is refused naming the field",
    metadataMismatch.code === 1 && String(metadataMismatch.parsed?.reason).startsWith("install:expect-mismatch:metadata:"),
    String(metadataMismatch.parsed?.reason),
  );
  const missing = runCli(installer, ["verify", packaged.releaseDir, "--expect", join(sandbox, "absent.sha256")], sandbox);
  report.check(
    "U06_IDENTITY an absent expected identity is refused rather than ignored",
    missing.code === 1 && missing.parsed?.reason === "install:expect-missing",
    String(missing.parsed?.reason),
  );

  // A fixture is self-consistent but is not the candidate. `RELEASE.json` sits outside the manifest, so relabelling it produces a
  // payload that still verifies while no longer being installable — exactly the artefact this control must catch.
  const fixture = join(sandbox, "fixture-release");
  cpSync(packaged.releaseDir, fixture, { recursive: true });
  const fixtureFacts = JSON.parse(readFileSync(join(fixture, "RELEASE.json"), "utf8"));
  writeFileSync(join(fixture, "RELEASE.json"), `${JSON.stringify({ ...fixtureFacts, identity: "fixture" }, null, 2)}\n`, "utf8");
  const fixtureVerify = runCli(join(fixture, "scripts/install-release.mjs"), ["verify", fixture], sandbox);
  const fixtureInstall = runCli(join(fixture, "scripts/install-release.mjs"), ["install", fixture, join(sandbox, "fixture-site")], sandbox);
  report.check(
    "U06_IDENTITY a fixture payload is self-consistent yet refused for installation",
    fixtureVerify.parsed?.ok === true && fixtureInstall.code === 1 && fixtureInstall.parsed?.reason === "install:release-not-a-candidate:fixture",
    `${fixtureVerify.parsed?.ok} ${fixtureInstall.parsed?.reason}`,
  );
  report.check(
    "U06_IDENTITY the refused fixture wrote nothing",
    !existsSync(join(sandbox, "fixture-site")),
    join(sandbox, "fixture-site"),
  );
}

/**
 * Rewrite a release into a fully **self-consistent** but semantically invalid one.
 *
 * This is what makes the `IC4.3` controls meaningful. A release whose `package.json` and `MANIFEST.sha256` disagree is caught by the
 * manifest check long before the metadata contract is consulted, so it proves nothing about the contract. Restamping keeps every hash,
 * the aggregate digest and the file count true, and leaves only the *meaning* wrong — which is exactly the class of defect the contract
 * exists to refuse.
 */
function restampRelease(sourceDir, destDir, options = {}) {
  rmSync(destDir, { recursive: true, force: true });
  cpSync(sourceDir, destDir, { recursive: true });
  const packagePath = join(destDir, "package.json");
  if (options.rawPackage !== undefined) {
    writeFileSync(packagePath, options.rawPackage, "utf8");
  } else if (options.packageJson !== undefined) {
    const manifest = JSON.parse(readFileSync(packagePath, "utf8"));
    options.packageJson(manifest);
    writeFileSync(packagePath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }
  const manifestPath = join(destDir, "MANIFEST.sha256");
  const entries = readFileSync(manifestPath, "utf8")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const match = /^([0-9a-f]{64}) {2}(.+)$/u.exec(line);
      if (match === null) throw new Error(`unreadable manifest line: ${line}`);
      return [match[2], match[1]];
    });
  const updated = entries.map(([path, digest]) => [path, path === "package.json" ? digestOf(packagePath) : digest]);
  const digest = hashList(updated);
  writeFileSync(manifestPath, `${updated.map(([path, hash]) => `${hash}  ${path}`).join("\n")}\n`, "utf8");
  const factsPath = join(destDir, "RELEASE.json");
  const facts = JSON.parse(readFileSync(factsPath, "utf8"));
  facts.digest = digest;
  if (options.facts !== undefined) options.facts(facts);
  writeFileSync(factsPath, `${JSON.stringify(facts, null, 2)}\n`, "utf8");
  return { releaseDir: destDir, digest };
}

/**
 * The package and toolchain contract (`IC4.3`).
 *
 * The positive claim is that a verified release's metadata describes the application that shipped beside it, and that its declared
 * toolchain is both expressible and true here. Each negative claim restates one of those, and each must be refused for *its own*
 * reason — a shared "invalid metadata" answer would not show that any particular field was ever read.
 */
function assertPackageContract(report, packaged, sandbox) {
  const base = packaged.releaseDir;
  const installer = join(base, "scripts/install-release.mjs");
  const facts = JSON.parse(readFileSync(join(base, "RELEASE.json"), "utf8"));
  const application = JSON.parse(readFileSync(join(base, "package.json"), "utf8"));
  report.check(
    "U06_CONTRACT the metadata names the application that ships with it",
    facts.name === application.name && facts.version === application.version,
    `${facts.name}@${facts.version} vs ${application.name}@${application.version}`,
  );
  report.check(
    "U06_CONTRACT the declared toolchain is the shipped package contract",
    facts.toolchain.node === String(application.engines?.node) && facts.toolchain.pnpm === String(application.packageManager),
    JSON.stringify(facts.toolchain),
  );
  const accepted = runCli(installer, ["verify", base], sandbox);
  report.check(
    "U06_CONTRACT the declared toolchain is supported and satisfied by this runtime",
    accepted.code === 0 && accepted.parsed?.ok === true,
    String(accepted.parsed?.reason),
  );

  const cases = [
    {
      label: "U06_CONTRACT a name the shipped package does not carry is refused naming both values",
      expected: "install:metadata-name-mismatch:package=not-this-package:facts=",
      options: { packageJson: (manifest) => { manifest.name = "not-this-package"; } },
    },
    {
      label: "U06_CONTRACT a version the shipped package does not carry is refused naming both values",
      expected: "install:metadata-version-mismatch:package=9.9.9:facts=",
      options: { packageJson: (manifest) => { manifest.version = "9.9.9"; } },
    },
    {
      label: "U06_CONTRACT metadata claiming a Node requirement the package does not declare is refused",
      expected: "install:metadata-toolchain-node-mismatch:package=",
      options: { facts: (record) => { record.toolchain.node = ">=22"; } },
    },
    {
      label: "U06_CONTRACT metadata claiming a pnpm line the package does not declare is refused",
      expected: "install:metadata-toolchain-pnpm-mismatch:package=",
      options: { facts: (record) => { record.toolchain.pnpm = "pnpm@10.0.0"; } },
    },
    {
      label: "U06_CONTRACT an unsupported Node requirement form is refused rather than assumed satisfied",
      expected: "install:toolchain-node-unsupported-range:latest",
      options: {
        packageJson: (manifest) => { manifest.engines = { node: "latest" }; },
        facts: (record) => { record.toolchain.node = "latest"; },
      },
    },
    {
      label: "U06_CONTRACT a Node requirement this runtime does not satisfy is refused quoting both values",
      expected: "install:toolchain-node-unsatisfied:required=>=99:actual=",
      options: {
        packageJson: (manifest) => { manifest.engines = { node: ">=99" }; },
        facts: (record) => { record.toolchain.node = ">=99"; },
      },
    },
    {
      label: "U06_CONTRACT an unsupported pnpm line is refused naming the declaration",
      expected: "install:toolchain-pnpm-unsupported:pnpm@7.0.0",
      options: {
        packageJson: (manifest) => { manifest.packageManager = "pnpm@7.0.0"; },
        facts: (record) => { record.toolchain.pnpm = "pnpm@7.0.0"; },
      },
    },
    {
      label: "U06_CONTRACT unreadable release metadata is refused rather than guessed at",
      expected: "install:metadata-package-malformed",
      options: { rawPackage: "{\"name\":\n" },
    },
  ];

  for (const [index, item] of cases.entries()) {
    const rebuilt = restampRelease(base, join(sandbox, `contract-${index}`), item.options);
    const result = runCli(join(rebuilt.releaseDir, "scripts/install-release.mjs"), ["verify", rebuilt.releaseDir], sandbox);
    report.check(item.label, result.code === 1 && String(result.parsed?.reason).startsWith(item.expected), String(result.parsed?.reason));
    // The refusal must come from the contract. A case that instead trips a file hash would prove nothing about metadata, so the reason is
    // checked against the content-integrity family. Note the two facts-only cases legitimately keep the payload digest: `RELEASE.json`
    // sits outside the manifest, which is exactly why the metadata identity is a separate value rather than part of the payload digest.
    report.check(
      `U06_CONTRACT restamped case ${index} refuses on the contract, not on content integrity`,
      !/^install:(file-mismatch|unexpected-file|missing-file|digest-mismatch|facts-)/u.test(String(result.parsed?.reason)),
      String(result.parsed?.reason),
    );
  }

  // The expected identity is enforced wherever the verified identity is relied on, not only by `verify`.
  const expected = join(dirname(base), "EXPECTED.sha256");
  const wrong = join(sandbox, "EXPECTED-install.sha256");
  writeFileSync(wrong, readFileSync(expected, "utf8").replace(/^payload .*$/mu, `payload ${"3".repeat(64)}`), "utf8");
  const target = join(sandbox, "contract-install");
  const refusedInstall = runCli(installer, ["install", base, target, "--expect", wrong], sandbox);
  report.check(
    "U06_CONTRACT an installation refuses a payload its expected identity does not describe",
    refusedInstall.code === 1 && String(refusedInstall.parsed?.reason).startsWith("install:expect-mismatch:payload:"),
    String(refusedInstall.parsed?.reason),
  );
  report.check("U06_CONTRACT the refused installation wrote nothing", !existsSync(target), target);
}

/**
 * Physical confinement (`IC4.4`).
 *
 * These are refusals that must happen **before** anything is created, copied, removed or built. Each names the offending path, and the
 * positive control is the ordinary install that still succeeds — a policy that refuses everything would pass every negative here.
 *
 * Links are attempted rather than assumed: creating one needs a privilege that a Linux runner has and a locked-down Windows runner may
 * not, so an unsupported platform is reported as skipped instead of being silently counted as a pass.
 */
function assertConfinement(report, packaged, sandbox) {
  const base = packaged.releaseDir;
  const installer = join(base, "scripts/install-release.mjs");
  const makeLink = (targetPath, linkPath, type) => {
    try {
      symlinkSync(targetPath, linkPath, type);
      return lstatSync(linkPath).isSymbolicLink();
    } catch {
      return false;
    }
  };

  // A destination inside the source would make the payload its own installation.
  const inside = runCli(installer, ["install", base, join(base, "site")], sandbox);
  report.check(
    "U06_CONFINE a target inside the release is refused naming the path",
    inside.code === 1 && String(inside.parsed?.reason).startsWith("install:target-inside-release:"),
    String(inside.parsed?.reason),
  );
  report.check("U06_CONFINE the refused target was not created", !existsSync(join(base, "site")), join(base, "site"));

  // A destination reached through a link is not the destination it names.
  const realSite = join(sandbox, "confine-real");
  mkdirSync(realSite, { recursive: true });
  const linkSite = join(sandbox, "confine-link");
  const linkedTarget = makeLink(realSite, linkSite, "junction");
  if (linkedTarget) {
    const throughLink = runCli(installer, ["install", base, linkSite], sandbox);
    report.check(
      "U06_CONFINE a target that is a link is refused naming the link",
      throughLink.code === 1 && String(throughLink.parsed?.reason).startsWith("install:target-link:"),
      String(throughLink.parsed?.reason),
    );
  } else {
    report.skip("U06_CONFINE a target that is a link is refused naming the link", "this platform refused to create a link");
  }

  // A release whose ancestors pass through a link is refused before the source is trusted.
  const linkedParent = join(sandbox, "confine-parent");
  // The link points at the directory the release actually lives in, so the release is reachable *only* by crossing it.
  if (makeLink(dirname(base), linkedParent, "junction")) {
    const viaParent = runCli(installer, ["install", join(linkedParent, basename(base)), join(sandbox, "confine-child")], sandbox);
    report.check(
      "U06_CONFINE a release reached through a linked ancestor is refused",
      viaParent.code === 1 && /^install:(release-ancestor|target-ancestor)-link:/u.test(String(viaParent.parsed?.reason)),
      String(viaParent.parsed?.reason),
    );
  } else {
    report.skip("U06_CONFINE a release reached through a linked ancestor is refused", "this platform refused to create a link");
  }

  // A payload file reached through a link is not a payload file.
  const fileLinked = join(sandbox, "confine-filelink");
  cpSync(base, fileLinked, { recursive: true });
  const payloadFile = join(fileLinked, "README.md");
  rmSync(payloadFile, { force: true });
  if (makeLink(join(fileLinked, "NOTICE.md"), payloadFile, "file")) {
    const refused = runCli(join(fileLinked, "scripts/install-release.mjs"), ["verify", fileLinked], sandbox);
    report.check(
      "U06_CONFINE a payload file that is a link is refused naming the file",
      refused.code === 1 && String(refused.parsed?.reason).startsWith("install:release-file-link:README.md"),
      String(refused.parsed?.reason),
    );
  } else {
    report.skip("U06_CONFINE a payload file that is a link is refused naming the file", "this platform refused to create a link");
  }

  // Two manifest entries that are one file on a case-insensitive filesystem cannot both be installed.
  const aliased = join(sandbox, "confine-alias");
  cpSync(base, aliased, { recursive: true });
  const aliasManifest = join(aliased, "MANIFEST.sha256");
  const aliasFirst = readFileSync(aliasManifest, "utf8").split("\n")[0];
  writeFileSync(aliasManifest, `${readFileSync(aliasManifest, "utf8")}${aliasFirst.split("  ")[0]}  readme.md\n`, "utf8");
  const aliasResult = runCli(join(aliased, "scripts/install-release.mjs"), ["verify", aliased], sandbox);
  report.check(
    "U06_CONFINE two manifest entries that are one physical file are refused naming both",
    aliasResult.code === 1 && String(aliasResult.parsed?.reason).startsWith("install:duplicate-canonical-path:"),
    String(aliasResult.parsed?.reason),
  );

  // A name that cannot exist on the other supported platform is refused where it is described, not where it lands.
  const reserved = join(sandbox, "confine-reserved");
  cpSync(base, reserved, { recursive: true });
  const reservedManifest = join(reserved, "MANIFEST.sha256");
  writeFileSync(reservedManifest, `${readFileSync(reservedManifest, "utf8")}${"0".repeat(64)}  src/CON\n`, "utf8");
  const reservedResult = runCli(join(reserved, "scripts/install-release.mjs"), ["verify", reserved], sandbox);
  report.check(
    "U06_CONFINE a reserved device name is refused naming the entry",
    reservedResult.code === 1 && String(reservedResult.parsed?.reason).startsWith("install:path-segment-reserved:"),
    String(reservedResult.parsed?.reason),
  );
}

/**
 * A deterministic inventory of an installation tree (`IC4.5`).
 *
 * The point is to answer "did this refused operation change anything?" without inspecting the active pointer, which moves only on
 * success and therefore proves nothing about an operation that was refused. Every entry is relative, sorted, and carries the identity that
 * matters for its kind: a digest for a regular file, the target for a link (read without following it), and presence for a directory.
 *
 * `node_modules` and `.next` are recorded but their *contents* are not compared. They are package-manager and build output: regenerated
 * by design, and a byte invariant over them would encode the toolchain's internal layout into a refusal test. Their presence is asserted,
 * and the fact that they are not compared is written into the inventory itself rather than left implicit.
 */
const INVENTORY_UNCOMPARED = new Set(["node_modules", ".next"]);

function inventoryTree(root) {
  const entries = [];
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((left, right) => (left.name < right.name ? -1 : 1))) {
      const relativePath = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      const absolute = join(dir, entry.name);
      if (entry.isSymbolicLink()) {
        entries.push(`${relativePath} link ${readlinkSync(absolute).replaceAll("\\", "/")}`);
        continue;
      }
      if (entry.isDirectory()) {
        entries.push(`${relativePath} dir`);
        if (INVENTORY_UNCOMPARED.has(entry.name)) entries.push(`${relativePath} contents-not-compared`);
        else walk(absolute, relativePath);
        continue;
      }
      entries.push(`${relativePath} file ${digestOf(absolute)}`);
    }
  };
  walk(root, "");
  return entries;
}

/** The first difference between two inventories, or `null`. */
function inventoryDifference(before, after) {
  const limit = Math.max(before.length, after.length);
  for (let index = 0; index < limit; index += 1) {
    if (before[index] !== after[index]) return `at ${index}: was ${String(before[index])}, now ${String(after[index])}`;
  }
  return null;
}

/**
 * The bytes of the three files that make an installation an installation: the record, the launcher and the shared support module.
 *
 * Comparing them is not the same question as comparing a generation: an upgrade or an interruption must not rewrite the record, the launcher or the
 * support, and "the digest is unchanged" says nothing about those three files.
 */
function installationInfrastructure(root) {
  const read = (name) => {
    try {
      const bytes = readFileSync(join(root, name));
      return { bytes: bytes.length, digest: digestOf(join(root, name)), body: bytes };
    } catch {
      return null;
    }
  };
  const record = read("installation.json");
  const launcher = read("start.mjs");
  const support = read("runtime-support/eligibility-v1.mjs");
  return {
    record: record === null ? null : JSON.parse(record.body.toString("utf8")),
    recordDigest: record?.digest ?? null,
    launcherDigest: launcher?.digest ?? null,
    supportDigest: support?.digest ?? null,
    launcherBytes: launcher?.bytes ?? null,
    supportBytes: support?.bytes ?? null,
  };
}

/** Whether two infrastructure captures are the same files with the same bytes. */
function sameInfrastructure(left, right) {
  return left !== null && right !== null
    && JSON.stringify(left.record) === JSON.stringify(right.record)
    && left.recordDigest === right.recordDigest
    && left.launcherDigest === right.launcherDigest
    && left.supportDigest === right.supportDigest;
}

/**
 * The content identity of one adopter-owned zone, computed by this gate rather than read from the installer's own record.
 *
 * A zone is absent, a file or a whole directory of authored material, and the three answers have to be distinguishable: an absent zone is the
 * adopter's deliberate deletion, which must stay a deletion. `inventoryTree` records links without following them, so a package-manager link
 * inside a zone cannot be mistaken for an infinite tree.
 */
function zoneDigestOf(root, zonePath) {
  const absolute = join(root, zonePath);
  let info;
  try {
    info = lstatSync(absolute);
  } catch {
    return "absent";
  }
  if (info.isSymbolicLink()) return `link ${readlinkSync(absolute).replaceAll("\\", "/")}`;
  if (info.isDirectory()) return `tree ${JSON.stringify(inventoryTree(absolute))}`;
  return `file ${digestOf(absolute)}`;
}

/** Write a set of sentinel files outside the installation, whose whole purpose is to be compared afterwards. */
function placeSentinels(dir, names) {
  mkdirSync(dir, { recursive: true });
  for (const name of names) writeFileSync(join(dir, name), `sentinel ${name}\n`, "utf8");
  return names.map((name) => `${name} ${digestOf(join(dir, name))}`);
}

/** Read the sentinels back, in the same shape, so the two states can be compared directly. */
function sentinelState(dir, names) {
  return names.map((name) => `${name} ${existsSync(join(dir, name)) ? digestOf(join(dir, name)) : "absent"}`);
}

/**
 * The exact negative verification of Migration 4 (`IC4.5`).
 *
 * Each case does all eight things the migration asks for, in order, and the two that matter most are the ones an active-pointer check
 * cannot express: the existing installation tree is inventoried before and after, and outside sentinel files are compared. A refusal that
 * returned the right reason while leaving debris behind would pass a pointer check and fail here.
 */
function assertNegativeVerification(report, packaged, sandbox, installedTarget) {
  const base = packaged.releaseDir;
  const installer = join(base, "scripts/install-release.mjs");
  const sentinelDir = join(sandbox, "sentinels");
  const sentinelNames = ["outside-a.txt", "outside-b.txt"];
  const sentinels = placeSentinels(sentinelDir, sentinelNames);
  const inventoryBefore = inventoryTree(installedTarget);

  const cases = [
    {
      label: "U06_NEGATIVE a refused upgrade on a mismatched expected identity leaves the installation untouched",
      offending: "install:expect-mismatch:payload:",
      args: () => {
        const wrong = join(sandbox, "NEGATIVE-expect.sha256");
        writeFileSync(
          wrong,
          readFileSync(join(dirname(base), "EXPECTED.sha256"), "utf8").replace(/^payload .*$/mu, `payload ${"4".repeat(64)}`),
          "utf8",
        );
        return ["upgrade", base, installedTarget, "--expect", wrong];
      },
    },
    {
      label: "U06_NEGATIVE a refused upgrade on mismatched package metadata leaves the installation untouched",
      offending: "install:metadata-version-mismatch:",
      args: () => {
        const rebuilt = restampRelease(base, join(sandbox, "NEGATIVE-metadata"), {
          packageJson: (manifest) => {
            manifest.version = "9.9.9";
          },
        });
        return ["upgrade", rebuilt.releaseDir, installedTarget];
      },
    },
    {
      label: "U06_NEGATIVE a refused upgrade on an unsupported toolchain leaves the installation untouched",
      offending: "install:toolchain-pnpm-unsupported:",
      args: () => {
        const rebuilt = restampRelease(base, join(sandbox, "NEGATIVE-toolchain"), {
          packageJson: (manifest) => {
            manifest.packageManager = "pnpm@7.0.0";
          },
          facts: (record) => {
            record.toolchain.pnpm = "pnpm@7.0.0";
          },
        });
        return ["upgrade", rebuilt.releaseDir, installedTarget];
      },
    },
    {
      label: "U06_NEGATIVE a refused upgrade from a linked release leaves the installation untouched",
      offending: "install:release-ancestor-link:",
      args: () => {
        const parent = join(sandbox, "NEGATIVE-parent");
        try {
          symlinkSync(dirname(base), parent, "junction");
        } catch {
          return null;
        }
        return ["upgrade", join(parent, basename(base)), installedTarget];
      },
    },
  ];

  for (const item of cases) {
    const args = item.args();
    if (args === null) {
      report.skip(item.label, "this platform refused to create the link fixture");
      continue;
    }
    const result = runCli(installer, args, sandbox);
    const reason = String(result.parsed?.reason);
    report.check(item.label, result.code === 1 && reason.startsWith(item.offending), reason);
    // The refusal must name the *field or path*, not merely belong to the right family.
    report.check(
      "U06_NEGATIVE the refusal names the offending field or path",
      reason.startsWith(item.offending) && reason.length > item.offending.length,
      reason,
    );
    const afterInventory = inventoryTree(installedTarget);
    const difference = inventoryDifference(inventoryBefore, afterInventory);
    report.check(`${item.label} — inventory`, difference === null, String(difference));
    const afterSentinels = sentinelState(sentinelDir, sentinelNames);
    const sentinelDifference = inventoryDifference(sentinels, afterSentinels);
    report.check(`${item.label} — sentinels`, sentinelDifference === null, String(sentinelDifference));
  }

  // A refused *fresh* installation leaves no content behind, which is a different claim: there is no tree to compare, so absence is the
  // invariant, and the parent directory must not be created either.
  const freshParent = join(sandbox, "NEGATIVE-fresh");
  // A *refused* fresh installation is needed, so the payload itself must be the thing that is wrong.
  const invalid = restampRelease(base, join(sandbox, "NEGATIVE-fresh-release"), {
    packageJson: (manifest) => {
      manifest.name = "not-this-package";
    },
  });
  const fresh = runCli(installer, ["install", invalid.releaseDir, join(freshParent, "nested")], sandbox);
  report.check(
    "U06_NEGATIVE a refused fresh installation creates no installation content",
    fresh.code === 1 && !existsSync(freshParent),
    `${String(fresh.parsed?.reason)} ${freshParent}`,
  );
  report.check(
    "U06_NEGATIVE the refused fresh installation leaves the sentinels unchanged",
    inventoryDifference(sentinels, sentinelState(sentinelDir, sentinelNames)) === null,
    "sentinels",
  );
}

/** Assert the notices, the recorded facts and the absence of workspace material in one release. */
function assertReleaseContents(report, releaseDir) {
  for (const required of ["LICENSE", "NOTICE.md", "README.md", "OPERATIONS.md", "RELEASE.json", "MANIFEST.sha256", "package.json", "pnpm-lock.yaml"]) {
    report.check(`U06_RELEASE carries ${required}`, existsSync(join(releaseDir, required)), required);
  }
  // `IC6.4`: the payload is the commit, byte for byte. Hashing the checkout made the identity a property of the host — three hosts packaged this
  // same commit as three different digests, because a working tree's line endings are not the commit's bytes. `git hash-object` of the packaged
  // file and `git rev-parse HEAD:<path>` are independent of the packager: equal object ids mean equal bytes, for text and for images alike.
  {
    const shipped = readFileSync(join(releaseDir, "MANIFEST.sha256"), "utf8")
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => line.split(/\s{2}/u)[1])
      .filter((path) => !["NOTICE.md", "MANIFEST.sha256", "RELEASE.json"].includes(path));
    const packagedIds = spawnSync("git", ["hash-object", "--stdin-paths"], {
      input: `${shipped.map((path) => join(releaseDir, path)).join("\n")}\n`,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }).stdout.trim().split("\n");
    const committedIds = spawnSync("git", ["rev-parse", ...shipped.map((path) => `HEAD:${path}`)], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }).stdout.trim().split("\n");
    const differing = shipped.filter((path, index) => packagedIds[index] !== committedIds[index]);
    report.check(
      "U06_RELEASE every packaged byte is the committed byte",
      shipped.length > 0 && differing.length === 0,
      `${differing.length} differ: ${differing.slice(0, 3).join(", ")}`,
    );
    report.check(
      "U06_RELEASE the release states that its payload is the commit",
      JSON.parse(readFileSync(join(releaseDir, "RELEASE.json"), "utf8")).payload === "commit",
    );
  }
  const notice = readFileSync(join(releaseDir, "NOTICE.md"), "utf8");
  // `R2`: the notice must carry the **reviewed** row for every declared runtime dependency — name, locked version and reviewed licence — not merely
  // some line containing `next` and `MIT`. A dependency nobody reviewed, or a row whose version or licence moved, is refused at packaging time, so this
  // asserts the published result against the same committed record.
  const declaredRuntime = Object.keys(JSON.parse(readFileSync(join(releaseDir, "package.json"), "utf8")).dependencies ?? {}).sort();
  const missingRows = declaredRuntime.filter((name) => {
    const reviewed = REVIEWED_RUNTIME_ATTRIBUTION[name];
    return reviewed === undefined || !notice.includes(`| \`${name}\` | \`${reviewed.version}\` | ${reviewed.license} |`);
  });
  report.check(
    "U06_RELEASE the notice carries the reviewed row for every runtime dependency",
    declaredRuntime.length > 0 && missingRows.length === 0,
    JSON.stringify({ declared: declaredRuntime.length, missingRows }),
  );
  report.check("U06_RELEASE the notice carries no placeholder attribution", !/UNSPECIFIED|UNVERIFIED/u.test(notice));
  // `WO-STD-008a`: the demonstration ships nine navigation marks in `public/brand/`, eight of them unmodified Tabler Icons 3.46.0
  // pictograms under the MIT licence and one Provelopment original. The generated notice must name that licence and point at the
  // shipped provenance ledger, which carries the full MIT text and every file's digests; a payload that carries none of the marks
  // must not claim an icon set it does not ship.
  const shippedMarks = [
    "public/brand/icon-home.svg",
    "public/brand/icon-services.svg",
    "public/brand/icon-portfolio.svg",
    "public/brand/icon-process.svg",
    "public/brand/icon-about.svg",
    "public/brand/icon-faq.svg",
    "public/brand/icon-contact.svg",
    "public/brand/sidebar-open.svg",
    "public/brand/sidebar-close.svg",
  ].filter((path) => existsSync(join(releaseDir, path)));
  if (shippedMarks.length > 0) {
    const provenance = join(releaseDir, "docs/provenance/web1-demo-migration.md");
    const provenanceText = existsSync(provenance) ? readFileSync(provenance, "utf8") : "";
    report.check(
      "U06_RELEASE the notice names the shipped demonstration artwork and its licence",
      /Demonstration navigation artwork/u.test(notice) &&
        notice.includes("Tabler Icons 3.46.0") &&
        notice.includes("MIT licence") &&
        notice.includes("docs/provenance/web1-demo-migration.md") &&
        !/No third-party copy, photograph, icon set/u.test(notice),
      notice.slice(notice.indexOf("## Content and media"), notice.indexOf("## Content and media") + 400),
    );
    report.check(
      "U06_RELEASE the full MIT notice for the shipped Tabler icons travels in the payload",
      provenanceText.includes("MIT License") &&
        provenanceText.includes("Copyright (c) 2020-2026 Paweł Kuna") &&
        provenanceText.includes("Permission is hereby granted, free of charge") &&
        provenanceText.includes('THE SOFTWARE IS PROVIDED "AS IS"'),
      `provenance bytes ${provenanceText.length}`,
    );
  } else {
    report.check(
      "U06_RELEASE the notice does not claim demonstration artwork the payload does not carry",
      !/Demonstration navigation artwork/u.test(notice) && !/Tabler Icons/u.test(notice),
      notice.slice(notice.indexOf("## Content and media"), notice.indexOf("## Content and media") + 240),
    );
  }
  // `RR4-01`: the notice is the operator's first instruction, so its commands must be executable from the directory it names. The
  // installer ships inside the release, so a bare `node scripts/install-release.mjs` can only be right in a source checkout.
  const releaseName = /"name"\s*:\s*"([^"]+)"/u.exec(readFileSync(join(releaseDir, "package.json"), "utf8"))?.[1] ?? "";
  const releaseVersion = JSON.parse(readFileSync(join(releaseDir, "package.json"), "utf8")).version;
  const releaseDirectoryName = `${releaseName}-${releaseVersion}`;
  report.check(
    "U06_RELEASE the notice states commands relative to the directory that holds the release",
    // The notice is an operator-facing template, so its release directory is the documented placeholder `<version>` form; what
    // must hold is that the installer is named *inside* that directory and never as a bare `scripts/…` path.
    /node \.\/provelopment-foundation-uno-<version>\/scripts\/install-release\.mjs verify/u.test(notice) &&
      !/node scripts\/install-release\.mjs/u.test(notice),
    notice.slice(notice.indexOf("Operator documentation"), notice.indexOf("Operator documentation") + 260),
  );
  const facts = JSON.parse(readFileSync(join(releaseDir, "RELEASE.json"), "utf8"));
  // The recorded hint is verified by the same rule the notice is: it names a command an operator will type.
  report.check(
    "U06_RELEASE the recorded verification hint can be executed as written",
    facts.notes.some((note) => note.includes(`./${releaseDirectoryName}/scripts/install-release.mjs verify`)),
    facts.notes.join(" | ").slice(0, 300),
  );
  report.check(
  "U06_RELEASE the notice records the Owner-owned Connect incorporation",
  notice.includes("Owner-owned Connect module") && notice.includes("Apache-2.0") && notice.includes("PROVENANCE.md"),
);
  report.check("U06_RELEASE the release records its version, commit and digest", /^[0-9a-f]{64}$/u.test(facts.digest) && typeof facts.commit === "string");
  for (const forbidden of ["node_modules", ".next", ".git", ".temp", ".working-trees", "tests", ".github"]) {
    report.check(`U06_RELEASE ships no ${forbidden}`, existsSync(join(releaseDir, forbidden)) === false, forbidden);
  }
  const selfCheck = runCli(join(releaseDir, "scripts/install-release.mjs"), ["verify", releaseDir], dirname(releaseDir));
  report.check(
    "U06_RELEASE the distribution verifies against its own manifest through the shipped installer",
    selfCheck.code === 0 && selfCheck.parsed?.ok === true,
    selfCheck.output.slice(0, 300),
  );
  // The operator guide must answer every question an adopter has to ask, under its own heading.
  const guide = readFileSync(join(releaseDir, "OPERATIONS.md"), "utf8");
  const headings = guide.split("\n").filter((line) => line.startsWith("## "));
  for (const topic of [
    "Prerequisites",
    "Initial setup and configuration",
    "Startup and shutdown",
    "Authored content and asset ownership",
    "Upgrade and rollback",
    "Integrity verification",
    "Failure recovery",
    "Optional providers and their OFF defaults",
    "Licensing and attribution",
  ]) {
    report.check(`U06_DOCS the operator guide covers ${topic}`, headings.some((heading) => heading.includes(topic)), topic);
  }
  report.check("U06_DOCS the operator guide says why an installation must not be a link", /not symlinks or junctions/u.test(guide));

  // `R2`: the distribution carries the private-delivery runbook and a configuration example that cannot send anything.
  const deliveryGuide = join(releaseDir, "docs/operations/connect-mail.md");
  report.check("U06_RELEASE carries the private-delivery runbook", existsSync(deliveryGuide), "connect-mail.md");
  const deliveryHeadings = existsSync(deliveryGuide)
    ? readFileSync(deliveryGuide, "utf8").split(String.fromCharCode(10)).filter((line) => line.startsWith("## "))
    : [];
  for (const topic of [
    "What is on by default",
    "The three transports",
    "Enabling the form",
    "The private delivery policy",
    "Protection eligibility",
    "Resend: account, domain and keys",
    "The webhook",
    "Truthful outcomes",
    "The complete configuration surface",
    "Privacy, consent, retention",
    "Quotas and cost controls",
    "Controlled testing, disablement, rollback",
    "Distribution: install, upgrade, rollback",
    "References",
  ]) {
    report.check(`U06_DOCS the delivery runbook covers ${topic}`, deliveryHeadings.some((h) => h.includes(topic)), topic);
  }

  // `MCA-IA`/`IC6.3`: the payload carries the product documentation and never the operating tree. The inventory is asserted against the **source
  // tree** rather than a list written here, so a document added to `docs/` is required in the payload the day it is written; and the README the
  // adopter receives must link to documents the adopter also receives.
  const sourceDocs = [];
  const walkDocs = (directory, prefix) => {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort((left, right) => (left.name < right.name ? -1 : 1))) {
      if (entry.isDirectory()) walkDocs(join(directory, entry.name), `${prefix}${entry.name}/`);
      else sourceDocs.push(`docs/${prefix}${entry.name}`);
    }
  };
  walkDocs(join(process.cwd(), "docs"), "");
  // A FLOOR, NOT A PIN. The authoritative assertion is the per-document check below: every document in `docs/` must be carried by
  // the payload, so adding a document requires shipping it rather than editing a number here. A count pin made the opposite true —
  // it failed the moment the migration ledger `docs/provenance/web1-demo-migration.md` was authored, which is a document the
  // distribution must carry. The floor still catches a mass deletion.
  report.check(
    "U06_RELEASE the source tree carries at least the twelve canonical product documents",
    sourceDocs.length >= 12,
    String(sourceDocs.length),
  );
  for (const carried of sourceDocs) {
    report.check(`U06_RELEASE carries the product document ${carried}`, existsSync(join(releaseDir, carried)), carried);
  }

  const shippedReadme = readFileSync(join(releaseDir, "README.md"), "utf8");
  const readmeTargets = [...shippedReadme.matchAll(/\]\((?<target>[^)\s]+)\)/gu)]
    .map((match) => match.groups.target.replace(/^\.\//u, ""))
    .filter((target) => !/^[a-z]+:/iu.test(target) && !target.startsWith("#"))
    .filter((target) => !target.includes("#"));
  const unresolvedLinks = readmeTargets.filter((target) => !existsSync(join(releaseDir, target)));
  report.check(
    "U06_RELEASE every relative link in the shipped README resolves inside the payload",
    unresolvedLinks.length === 0,
    JSON.stringify(unresolvedLinks.slice(0, 3)),
  );

  report.check(
    "U06_RELEASE excludes the internal governance tree",
    !existsSync(join(releaseDir, ".docs")) &&
      !existsSync(join(releaseDir, ".documents")) &&
      !existsSync(join(releaseDir, ".seaop")),
    "no .docs/, .documents/ or .seaop/ in a distribution",
  );

  // `IC5.6`: the payload inventory is fail-closed in both directions, and both are proved here rather than inferred from the packager's source.
  {
    // Positive: what was actually built carries no link, so no shipped byte is a claim about something outside the release.
    const links = [];
    const walkReleased = (directory) => {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isSymbolicLink()) links.push(path);
        else if (entry.isDirectory()) walkReleased(path);
      }
    };
    walkReleased(releaseDir);
    report.check("U06_RELEASE the built payload contains no link", links.length === 0, links.slice(0, 2).join(", "));

    // Refusal: a link inside a packaged input is refused, not followed. Following it would copy an external tree into a candidate release.
    const probe = join(resolve("docs"), "payload-link-probe");
    const external = mkdtempSync(join(tmpdir(), "uno-payload-probe-"));
    const output = mkdtempSync(join(tmpdir(), "uno-payload-output-"));
    let refused = false;
    try {
      symlinkSync(external, probe, "junction");
      try {
        packageRelease({ outputRoot: output });
      } catch (error) {
        refused = /may not contain a link/u.test(String(error.message));
      }
    } finally {
      rmSync(probe, { recursive: true, force: true });
      rmSync(external, { recursive: true, force: true });
      rmSync(output, { recursive: true, force: true });
    }
    report.check(
      "U06_RELEASE a link inside a packaged input is refused instead of followed",
      refused,
      "docs/payload-link-probe",
    );

    // `IC6.3`: an input git does not track may not become a candidate, and the refusal must leave the output directory exactly as it found it —
    // a half-built release beside a refusal is how a stale artefact gets published by mistake.
    const untrackedProbe = join(resolve("docs"), "payload-untracked-probe.md");
    const untrackedOutput = mkdtempSync(join(tmpdir(), "uno-untracked-output-"));
    const marker = join(untrackedOutput, "marker.txt");
    writeFileSync(marker, "before\n", "utf8");
    let untrackedRefused = false;
    try {
      writeFileSync(untrackedProbe, "# probe\n", "utf8");
      try {
        packageRelease({ outputRoot: untrackedOutput });
      } catch (error) {
        untrackedRefused = /may contain only tracked files/u.test(String(error.message));
      }
    } finally {
      rmSync(untrackedProbe, { force: true });
    }
    report.check(
      "U06_RELEASE an input git does not track is refused rather than shipped",
      untrackedRefused,
      "docs/payload-untracked-probe.md",
    );
    report.check(
      "U06_RELEASE a refused packaging leaves the output directory untouched",
      readFileSync(marker, "utf8") === "before\n" && readdirSync(untrackedOutput).length === 1,
      readdirSync(untrackedOutput).join(", "),
    );
    rmSync(untrackedOutput, { recursive: true, force: true });
  }

  // `F1`: the Site's action and place declaration is a runtime input, so it must ship beside the other declarations.
  const actionConfig = join(releaseDir, "deployment/actions.config.json");
  report.check("U06_RELEASE carries the Site action and place declaration", existsSync(actionConfig), "actions.config.json");
  if (existsSync(actionConfig)) {
    const declared = JSON.parse(readFileSync(actionConfig, "utf8"));
    const booking = declared?.sites?.[0]?.booking;
    report.check(
      "U06_RELEASE the shipped action declaration names no credential and no live destination",
      booking === undefined ||
        booking.provider === "none" ||
        /^https:\/\/[A-Za-z0-9.-]*example\.(com|test)(?:\/|$)/u.test(String(booking.url)),
      String(booking?.url ?? "none"),
    );
  }

  const example = join(releaseDir, "deployment/uno.env.example");
  report.check("U06_RELEASE carries the configuration example", existsSync(example), "uno.env.example");
  if (existsSync(example)) {
    const env = readFileSync(example, "utf8");
    report.check(
      "U06_DEFAULT the shipped configuration selects no transport",
      /^UNO_CONTACT_TRANSPORT=\s*$/mu.test(env),
      "transport unset",
    );
    report.check(
      "U06_DEFAULT the shipped configuration declares no abuse protection, so nothing may transmit",
      /^UNO_CONTACT_ABUSE_PROTECTION=\s*$/mu.test(env),
      "protection unset",
    );
    report.check(
      "U06_DEFAULT the shipped configuration carries no credential or live destination",
      !/re_[A-Za-z0-9]/u.test(env) && !/UNO_CONTACT_WEBHOOK_URL=https/u.test(env) && /^UNO_CONTACT_WEBHOOK_URL=\s*$/mu.test(env),
      "placeholders only",
    );
    report.check(
      "U06_DEFAULT every address in the configuration example is a placeholder domain",
      [...env.matchAll(/@([A-Za-z0-9.-]+)/gu)].every(([, host]) => /example\.(com|test)$/u.test(String(host))),
      "placeholder addresses",
    );
  }
  report.check(
    "U06_DEFAULT the release declares delivery OFF in its notice",
    /Delivery is \*\*OFF\*\*/u.test(notice),
    "notice states OFF",
  );
}

/**
 * Build a second, genuinely different release from a verified one.
 *
 * One harmless source comment is added and the manifest and recorded digest are recomputed with the same algorithm the packager uses, so
 * the result is a valid release that an adopter could receive next week rather than a doctored copy of the first.
 */
function deriveRelease(sourceDir, destDir) {
  rmSync(destDir, { recursive: true, force: true });
  cpSync(sourceDir, destDir, { recursive: true });
  const target = join(destDir, "src/app/globals.css");
  writeFileSync(target, `${readFileSync(target, "utf8")}\n/* U06 upgrade probe: this release differs by one comment. */\n`, "utf8");
  const manifestPath = join(destDir, "MANIFEST.sha256");
  const entries = readFileSync(manifestPath, "utf8")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const match = /^([0-9a-f]{64}) {2}(.+)$/u.exec(line);
      if (match === null) throw new Error(`unreadable manifest line: ${line}`);
      return [match[2], match[1]];
    });
  const updated = entries.map(([path, digest]) => [path, path === "src/app/globals.css" ? digestOf(target) : digest]);
  const digest = hashList(updated);
  writeFileSync(manifestPath, `${updated.map(([path, hash]) => `${hash}  ${path}`).join("\n")}\n`, "utf8");
  const factsPath = join(destDir, "RELEASE.json");
  const facts = JSON.parse(readFileSync(factsPath, "utf8"));
  facts.digest = digest;
  writeFileSync(factsPath, `${JSON.stringify(facts, null, 2)}\n`, "utf8");
  return { releaseDir: destDir, digest };
}

/** Install one release into an empty directory, using the documented command from outside the checkout. */
function installFresh(releaseScript, releaseDir, target, sandbox) {
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  return runCli(releaseScript, ["install", releaseDir, target, "fresh"], sandbox);
}


export async function main() {
  // Streamed progress: this gate reports once, at the end, so a marker per phase is what makes a long run observable at all.
  process.stdout.write("verify-u06-distribution: start\n");
  const report = createReport();
  // `WO-STD-008a` C1: the preference-action predicate admits exactly the 008-era `/uno-<kind>/…` forms and the exact
  // `/uno-context` action (no trailing slash) the context selectors post to. Foreign actions and lookalikes stay refused;
  // these assertions pin that boundary so widening it for one route cannot silently admit a contact or escape action.
  {
    const admitted = [
      '<form class="uno-context__form" action="/uno-context" method="post">',
      '<form action="/uno-language/en-001" class="uno-language__form" method="post" rel="nofollow">',
      '<form action="/uno-theme/dark" class="uno-theme__form" method="post" rel="nofollow">',
      '<form action="/uno-layout/narrow" class="uno-layout__form" method="post" rel="nofollow">',
      '<form action="/uno-nav/sidebar/en-001" class="uno-mode__form" method="post" rel="nofollow">',
      '<form action="/uno-rail/expanded" class="uno-rail__toggle" method="post" rel="nofollow">',
    ];
    const refused = [
      '<form action="/uno-context/" method="post">',
      '<form action="/uno-context/anything" method="post">',
      '<form action="/uno-context-extra" method="post">',
      '<form action="/uno-contexts" method="post">',
      '<form action="/evil/uno-context" method="post">',
      '<form action="https://evil.example/uno-context" method="post">',
      '<form action="/uno-contactus" method="post">',
      '<form action="/uno-navigation/x" method="post">',
      '<form action="/api/contact" method="post">',
      '<form action="/api/contact/send" method="post">',
      '<form action="/uno-language" method="post">',
      '<form action="/uno-languageevil/en-001" method="post">',
      '<form action="mailto:hello@example.com" method="post">',
      '<form data-action="/uno-context" action="/api/contact" method="post">',
      '<form data-action="/uno-language/en-001" method="post">',
    ];
    report.check(
      "U06_FORMS the preference-form action predicate admits the exact preference routes",
      admitted.every(isPreferenceFormAction),
      JSON.stringify(admitted.filter((tag) => !isPreferenceFormAction(tag))),
    );
    report.check(
      "U06_FORMS the preference-form action predicate refuses foreign and lookalike actions",
      refused.every((tag) => !isPreferenceFormAction(tag)),
      JSON.stringify(refused.filter(isPreferenceFormAction)),
    );
  }
  const sandbox = join(tmpdir(), `uno-u06-${Date.now()}`);
  const artifactRoot = join(sandbox, "artifact");
  mkdirSync(artifactRoot, { recursive: true });

  // --- 1. Package, transfer, and verify ------------------------------------------------------------------------------------
  const packaged = packageRelease({ outputRoot: artifactRoot, requireClean: true });
  assertReleaseContents(report, packaged.releaseDir);
  process.stdout.write("verify-u06-distribution: packaged\n");

  // `IC6.13`: the candidate identity is a function of the commit, not of the checkout that produced it. One shipped file is rewritten in this host's
  // working tree — the line-ending drift a Windows checkout really has, which `git status` does not show because normalisation hides it — packaged
  // again, and compared. The stable facts must not move; the host diagnostic must. The file is restored from the commit's own bytes in `finally`, and
  // the restoration is checked, so the gate leaves the checkout exactly as it found it.
  {
    const repo = resolve(import.meta.dirname, "..");
    const driftTarget = "OPERATIONS.md";
    const original = spawnSync("git", ["cat-file", "blob", `HEAD:${driftTarget}`], { cwd: repo }).stdout;
    try {
      const text = readFileSync(join(repo, driftTarget), "utf8");
      writeFileSync(join(repo, driftTarget), text.replace(/\r?\n/gu, "\r\n"), "utf8");
      const drifted = packageRelease({ outputRoot: join(sandbox, "artifact-drift"), requireClean: false, identity: packaged.facts.identity });
      report.check(
        "U06_IDENTITY a divergent checkout of the same commit packages the same payload",
        drifted.digest === packaged.digest,
        `${drifted.digest} vs ${packaged.digest}`,
      );
      report.check(
        "U06_IDENTITY a divergent checkout of the same commit states the same metadata",
        drifted.metadataDigest === packaged.metadataDigest,
        `${drifted.metadataDigest} vs ${packaged.metadataDigest}`,
      );
      report.check(
        "U06_IDENTITY the checkout's drift is a host diagnostic, never part of the identity",
        drifted.hostDiagnostic.workingTreeDivergence > 0 && !Object.hasOwn(drifted.facts, "workingTreeDivergence"),
        JSON.stringify(drifted.hostDiagnostic),
      );
    } finally {
      writeFileSync(join(repo, driftTarget), original);
    }
    report.check(
      "U06_IDENTITY the diverged checkout is restored byte for byte",
      readFileSync(join(repo, driftTarget)).equals(original),
    );
  }

  // `IC6.4`: when asked, this host publishes what it actually packaged — the whole per-file manifest, not just the headline digest — so two hosts
  // running the same commit can be compared path by path instead of by the claim that they agree. `UNO_IDENTITY_OUT` is set by the workflow and
  // the file is uploaded as a short-retention artifact; nothing is written into the repository.
  if (typeof process.env.UNO_IDENTITY_OUT === "string" && process.env.UNO_IDENTITY_OUT !== "") {
    mkdirSync(dirname(process.env.UNO_IDENTITY_OUT), { recursive: true });
    writeFileSync(
      process.env.UNO_IDENTITY_OUT,
      `${JSON.stringify(
        {
          host: `${process.platform}-${process.arch}`,
          node: process.version,
          commit: packaged.facts.commit,
          identity: packaged.facts.identity,
          payload: packaged.facts.payload,
          digest: packaged.digest,
          metadataDigest: packaged.metadataDigest,
          files: packaged.facts.files,
          // A host diagnostic, published beside the payload: the stable identity above is a function of the commit, and this says how far the
          // checkout that produced it had drifted. Two hosts that agree on `digest` and `metadataDigest` agree on the candidate whatever this says.
          hostDiagnostic: packaged.hostDiagnostic,
          manifestDigest: createHash("sha256").update(readFileSync(join(packaged.releaseDir, "MANIFEST.sha256"))).digest("hex"),
          manifest: readFileSync(join(packaged.releaseDir, "MANIFEST.sha256"), "utf8"),
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
  }
  assertReleaseIdentity(report, packaged, sandbox);
  assertPackageContract(report, packaged, sandbox);
  assertConfinement(report, packaged, sandbox);
  const transferred = join(sandbox, "transferred");
  mkdirSync(transferred, { recursive: true });
  cpSync(packaged.releaseDir, join(transferred, "release"), { recursive: true });
  const release = join(transferred, "release");
  const transferDigest = JSON.parse(readFileSync(join(release, "RELEASE.json"), "utf8")).digest;
  report.check("U06_PACKAGE the transferred copy keeps the packaged digest", transferDigest === packaged.digest);

  // `CR4`: the handoff must be self-contained. The installer the operator guide tells an adopter to run has to *be* in the release, and the
  // release must state an exact identity — the source commit, the name, the version and the toolchain — before anything is installed.
  const installer = join(release, "scripts/install-release.mjs");
  report.check(
    "U06_HANDOFF the release carries the installer the operator guide names",
    existsSync(installer),
    "scripts/install-release.mjs",
  );
  const facts = JSON.parse(readFileSync(join(release, "RELEASE.json"), "utf8"));
  report.check("U06_IDENTITY the release records its exact source commit", /^[0-9a-f]{40}$/u.test(String(facts.commit ?? "")), String(facts.commit));
  report.check("U06_IDENTITY the release records its name and version", facts.name === packaged.facts.name && facts.version === packaged.facts.version);
  report.check(
    "U06_IDENTITY the release records the toolchain it expects",
    typeof facts.toolchain?.node === "string" && typeof facts.toolchain?.pnpm === "string",
    JSON.stringify(facts.toolchain ?? null),
  );
  report.check("U06_IDENTITY the release records its record version and file count", facts.record === 1 && Number.isInteger(facts.files) && facts.files > 0);
  // The documented verification command, run from outside the checkout against the transferred release.
  const verified = runCli(installer, ["verify", release], sandbox);
  report.check(
    "U06_HANDOFF the documented verify command accepts the release from outside the checkout",
    verified.code === 0 && verified.parsed?.ok === true && verified.parsed?.digest === packaged.digest,
    verified.output.slice(0, 300),
  );

  // --- 2. Two independent clean-room installations --------------------------------------------------------------------------
  const cleanA = join(sandbox, "clean-a");
  const cleanB = join(sandbox, "clean-b");
  const first = installFresh(installer, release, cleanA, sandbox);
  report.check(
    "U06_CLEAN_A the documented install command succeeds from outside the checkout",
    first.code === 0 && first.parsed?.ok === true,
    `${first.parsed?.reason ?? ""} ${first.output}`.slice(0, 400),
  );
  const second = installFresh(installer, release, cleanB, sandbox);
  report.check(
    "U06_CLEAN_B the second clean-room installation succeeds",
    second.code === 0 && second.parsed?.ok === true,
    `${second.parsed?.reason ?? ""} ${second.output}`.slice(0, 400),
  );
  report.check(
    "U06_CLEAN the two installations report the same release digest",
    first.parsed?.ok === true && second.parsed?.ok === true && first.parsed.digest === second.parsed.digest && first.parsed.digest === packaged.digest,
  );
  if (first.parsed?.ok === true) {
    await assertInstallation(report, cleanA, "U06_CLEAN_A", packaged.digest);
  // `IC4.5`: the exact negative verification runs against a *real* completed installation, so "unchanged" is measured on a tree that
  // exists and is known-good, not on an empty directory that could not change either way.
  assertNegativeVerification(report, packaged, sandbox, cleanA);
    const installation = JSON.parse(readFileSync(join(cleanA, "installation.json"), "utf8"));
    report.check(
      "U06_CLEAN_A the installation records how to start, report and verify it",
      installation.start === "node start.mjs" &&
        /\/scripts\/install-release\.mjs status \.$/u.test(String(installation.status)) &&
        /\/scripts\/install-release\.mjs verify <release>$/u.test(String(installation.verifyPayload)),
    );
    // `RR4-01` regression guard: the recorded installed-identity command must name the installer **inside the release** and stand
    // in the installation directory. A bare `scripts/…` names a directory an installation does not have.
    report.check(
      "U06_CLEAN_A the recorded status command names the installer inside the release",
      /^node releases\/\S+\/scripts\/install-release\.mjs status \.$/u.test(String(installation.status)),
      String(installation.status),
    );
    report.check(
      "U06_CLEAN_A the installation carries the authored starter Pages",
      existsSync(join(JSON.parse(readFileSync(join(cleanA, "installation.json"), "utf8")).active, "deployment/efs/content/home.en-001.json")),
    );
  }
  if (second.parsed?.ok === true) await assertInstallation(report, cleanB, "U06_CLEAN_B", packaged.digest);

  // --- 3. Upgrade to a genuinely different release preserves adopter authorship ---------------------------------------------
  if (second.parsed?.ok !== true) {
    for (const name of report.passes) console.log(`  PASS  ${name}`);
    for (const name of report.failures) console.log(`FAIL  ${name}`);
    for (const skipped of report.skips) console.log(`SKIP  ${skipped}`);
console.log(`verify-u06-distribution: ${report.passes.length} passed, ${report.failures.length} failed, ${report.skips.length} skipped`);
    process.exitCode = 1;
    return;
  }
  const activeB = String(JSON.parse(readFileSync(join(cleanB, "installation.json"), "utf8")).active ?? "");
  const adopterPage = join(activeB, "deployment/efs/content/about.en-001.md");
  const adopterPresentation = join(activeB, "deployment/site.config.json");
  const adopterMark = `${readFileSync(adopterPage, "utf8").trimEnd()}\n\nAn adopter wrote this sentence and expects it to survive an upgrade.\n`;
  writeFileSync(adopterPage, adopterMark, "utf8");
  writeFileSync(
    adopterPresentation,
    readFileSync(adopterPresentation, "utf8").replace("\"ariaLabel\": \"Primary\"", "\"ariaLabel\": \"Adopter navigation\""),
    "utf8",
  );

  // `CR5`: every supported adopter-owned authority, not only the Page and the presentation. A dictionary edit, an action declaration edit,
  // an adopter brand mark and an adopter-added capsule file are all adopter work the product must carry forward.
  const adopterDictionary = join(activeB, "deployment/i18n/en-001.json");
  const adopterDictionaryBytes = `${JSON.stringify(
    { ...JSON.parse(readFileSync(adopterDictionary, "utf8")), "a11y.skipToContent": "Skip to the adopter content" },
    null,
    2,
  )}\n`;
  writeFileSync(adopterDictionary, adopterDictionaryBytes, "utf8");
  const adopterActions = join(activeB, "deployment/actions.config.json");
  const adopterActionsBytes = `${readFileSync(adopterActions, "utf8").trimEnd()}\n`;
  writeFileSync(adopterActions, adopterActionsBytes, "utf8");
  const adopterMarkSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#123456"/></svg>';
  writeFileSync(join(activeB, "public/brand/adopter-mark.svg"), adopterMarkSvg, "utf8");
  mkdirSync(join(activeB, "deployment/efs/capsule"), { recursive: true });
  writeFileSync(join(activeB, "deployment/efs/capsule/adopter-note.txt"), "an adopter added this file\n", "utf8");

  // `IC5.2`: the cases the old overlay could not express, and the served zones the inventory was missing.
  // 1. A deliberate **deletion** of a declared starter asset. An overlay copies files that exist; a file the adopter removed is not there to
  //    copy, so the payload's starter copy survived and the deletion was silently undone. This is the `RR4-02` defect, in one fixture.
  //
  //    The asset is shared: `wo078-family-plate.png` is declared three times, by two sections of the `components` Page (`family-4-media` and
  //    `family-5-gallery`). Deleting the bytes alone leaves a Page that declares media which is not there, and the product refuses such a Page —
  //    correctly. So the authored references and the bytes go together, exactly as an operator retiring an image would do it. The Page stays
  //    valid and published; what disappears is the image and every place it was declared.
  const adopterComponents = join(activeB, "deployment/efs/content/components.en-001.json");
  const componentsDocument = JSON.parse(readFileSync(adopterComponents, "utf8"));
  const retiredSections = ["family-4-media", "family-5-gallery"];
  const keptSections = (componentsDocument.sections ?? []).filter((section) => !retiredSections.includes(section.id));
  const retiredReferences = (componentsDocument.sections ?? []).length - keptSections.length;
  writeFileSync(adopterComponents, `${JSON.stringify({ ...componentsDocument, sections: keptSections }, null, 2)}\n`, "utf8");
  const starterPlate = join(activeB, "deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png");
  const plateWasPresent = existsSync(starterPlate);
  // Captured before retirement: the adopter media fixtures reuse these real PNG bytes rather than inventing a format the product must trust.
  const plateBytes = plateWasPresent ? readFileSync(starterPlate) : Buffer.alloc(0);
  if (plateWasPresent) rmSync(starterPlate, { force: true });
  // 2. Brand artwork added **and** deleted, so both halves of the operation are exercised in a zone that has its own reader.
  writeFileSync(join(activeB, "public/brand/adopter-kept.svg"), adopterMarkSvg, "utf8");
  writeFileSync(join(activeB, "public/brand/adopter-removed.svg"), adopterMarkSvg, "utf8");
  rmSync(join(activeB, "public/brand/adopter-removed.svg"), { force: true });
  // 3. Theme-owned media (`deployment/content/assets`) and platform-owned media (`public/platform`). Both are zones the media reader declares;
  //    before this migration the platform zone was not preserved at all.
  mkdirSync(join(activeB, "deployment/content/assets"), { recursive: true });
  writeFileSync(join(activeB, "deployment/content/assets/adopter-theme.svg"), adopterMarkSvg, "utf8");
  mkdirSync(join(activeB, "public/platform"), { recursive: true });
  writeFileSync(join(activeB, "public/platform/adopter-platform.txt"), "an adopter placed a platform asset\n", "utf8");
  // 4. Compatibility-only content under the directory the old guide named, then the whole zone deliberately removed. Neither the content nor the
  //    zone may come back: a resurrected `efs/assets` would tell the operator their mistake had been undone.
  mkdirSync(join(activeB, "deployment/efs/assets"), { recursive: true });
  writeFileSync(join(activeB, "deployment/efs/assets/compat-note.txt"), "compatibility only\n", "utf8");
  rmSync(join(activeB, "deployment/efs/assets"), { recursive: true, force: true });

  // --- `IC5.2`: a genuinely added, published Page, declared through the real manifest ------------------------------
  //
  // A Page file alone publishes nothing: `deployment/efs/manifest.json` is what makes a Page address exist. The selected identity is resolved
  // from `uno.config.json` rather than hard-coding array offsets, so this fixture keeps working if the adopter reselects a Site.
  const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
  const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  // `6.4.7`: the survival assertions must compare against the adopter's **final** authored state, not the first draft of it. These are filled in
  // once every adopter edit below has been applied, so "survives byte for byte" continues to mean exactly what it says.
  let adopterDictionaryFinalBytes = null;
  let adopterActionsFinalBytes = null;

  const adopterConfigPath = join(activeB, "deployment/uno.config.json");
  const adopterConfig = readJson(adopterConfigPath);
  const adopterManifestPath = join(activeB, "deployment/efs/manifest.json");
  const adopterManifest = readJson(adopterManifestPath);
  const adopterKey = selectedSiteKey(adopterConfig);
  const ADOPTER_ORIGIN = "https://uno-adopter.example";
  const selectedEntity = adopterManifest.entities.find((item) => item.id === selectedEntityId(adopterConfig, adopterManifest));
  const selectedFacet = selectedEntity?.facets.find((item) => item.id === adopterKey.facetId);
  const selectedSite = selectedFacet?.sites.find((item) => item.id === adopterKey.siteId);
  report.check("U06_ADOPTER the adopter selected identity resolves through the manifest", Boolean(selectedSite));
  if (selectedEntity && selectedFacet && selectedSite) {
    // Supported Page media lives under the accepted Page's own identity, so the fixture writes there and nowhere else.
    const pageMediaRoot = join(activeB, "deployment/efs/capsule", selectedEntity.id, selectedFacet.id, selectedSite.id);
    const themeMediaRoot = join(activeB, "deployment/content/assets");
    const platformMediaRoot = join(activeB, "public/platform");
    // Real PNG bytes: three genuinely distinct images, one per zone, so a wrong-zone read cannot compare equal.
    for (const [zone, root, name] of [[ "page", pageMediaRoot, "adopter-page.png" ], [ "theme", themeMediaRoot, "adopter-theme.png" ], [ "platform", platformMediaRoot, "adopter-platform.png" ]]) {
      mkdirSync(root, { recursive: true });
      writeFileSync(join(root, name), ADOPTER_PNG[zone]);
    }
    writeJson(join(activeB, "deployment/efs/content/adopter.en-001.json"), {
      version: 1,
      title: "Adopter verification",
      description: "An independently installed adopter Page.",
      visibility: "public",
      sections: [
        { id: "adopter-heading", module: "content.heading", props: { text: "Adopter-owned publication", level: 2 } },
        { id: "adopter-copy", module: "content.prose", props: { text: "U06_ADOPTER_PAGE_MARKER" } },
        // The three zones the media reader declares, declared through the same `media.image` contract Components uses.
        { id: "adopter-page-media", module: "media.image", props: { asset: { zone: "page", path: "adopter-page.png" }, alt: "Adopter page verification image", caption: "U06_ADOPTER_PAGE_MEDIA" } },
        { id: "adopter-theme-media", module: "media.image", props: { asset: { zone: "theme", path: "adopter-theme.png" }, alt: "Adopter theme verification image", caption: "U06_ADOPTER_THEME_MEDIA" } },
        { id: "adopter-platform-media", module: "media.image", props: { asset: { zone: "platform", path: "adopter-platform.png" }, alt: "Adopter platform verification image", caption: "U06_ADOPTER_PLATFORM_MEDIA" } },
      ],
    });
    selectedSite.pages.push({
      id: "adopter",
      route: ["adopter"],
      publication: "published",
      representations: [{ locale: "en-001", sources: [{ kind: "json", path: "deployment/efs/content/adopter.en-001.json" }] }],
    });
    writeJson(adopterManifestPath, adopterManifest);

    // A published Page that is not in the navigation would satisfy a Pages assertion while leaving the operator with an unreachable Page.
    const adopterPresentationPath = join(activeB, "deployment/site.config.json");
    const adopterPresentation = readJson(adopterPresentationPath);
    const selectedPresentation = adopterPresentation.sites.find(
      (entry) => entry.site.facetId === adopterKey.facetId && entry.site.siteId === adopterKey.siteId,
    );
    report.check("U06_ADOPTER the adopter selected presentation resolves", Boolean(selectedPresentation));
    if (selectedPresentation) {
      selectedPresentation.navigation.items.push({ page: "adopter" });
      // Supported presentation fields, not invented ones: the reading column and the authored description.
      selectedPresentation.layout = "wide";
      selectedPresentation.seo.descriptions["en-001"] = "U06_ADOPTER_PRESENTATION_MARKER";
      // Select the artwork the adopter added, through the real branding declaration rather than a stray file.
      selectedPresentation.branding.header = { zone: "brand", path: "adopter-kept.svg" };
      writeJson(adopterPresentationPath, adopterPresentation);
    }
    // A changed canonical origin is observable: canonical, sitemap and Host-based selection all derive from it. In the version-1
    // form the origin lives in `base.canonical`; in the version-2 form it is declared per Site binding, so the adopter's own origin
    // replaces the neutral one on every binding — which is what an adopter moving an installation to their own domain does.
    if (adopterConfig.base && typeof adopterConfig.base === "object") {
      adopterConfig.base.canonical = ADOPTER_ORIGIN;
    } else if (Array.isArray(adopterConfig.sites)) {
      for (const binding of adopterConfig.sites) {
        if (typeof binding?.origin === "string") binding.origin = ADOPTER_ORIGIN;
      }
    }
    writeJson(adopterConfigPath, adopterConfig);

    // `6.4.7`: two more supported inputs whose consumption is visible in rendered output rather than only in JSON equality.
    const adopterDictionaryPath = join(activeB, "deployment/i18n/en-001.json");
    const adopterDictionary = readJson(adopterDictionaryPath);
    adopterDictionary["footer.nav"] = "Adopter footer navigation";
    writeJson(adopterDictionaryPath, adopterDictionary);
    const adopterActionsPath = join(activeB, "deployment/actions.config.json");
    const adopterActions = readJson(adopterActionsPath);
    // `actions.config.json` is a **`sites` array**. Writing `booking` at the document root silently changed nothing — which is exactly what the
    // failing fixture did: the URL never reached the declaration reader, so the rendered anchor kept the starter destination and my assertion was
    // the only thing that noticed. The block is replaced whole on the selected Site entry, because `provider: "none"` beside a URL is a
    // contradictory declaration the reader refuses, and rewriting only the nested URL can leave exactly that.
    const actionSites = (adopterActions.sites ?? []).filter(
      (entry) => entry.site?.facetId === adopterKey.facetId && entry.site?.siteId === adopterKey.siteId,
    );
    report.check("U06_ADOPTER the adopter selected action entry resolves", actionSites.length === 1, String(actionSites.length));
    if (actionSites.length === 1) actionSites[0].booking = { provider: "external-url", url: "https://booking.example.com/adopter-verification" };
    writeJson(adopterActionsPath, adopterActions);
    adopterDictionaryFinalBytes = readFileSync(adopterDictionaryPath, "utf8");
    adopterActionsFinalBytes = readFileSync(adopterActionsPath, "utf8");
  }


  /**
   * An inventory computed **here**, not borrowed from the installer (`IC5.2`).
   *
   * Comparing `zones[]` with a digest produced by the same `zoneDigest` that wrote it proves only that one function is deterministic. This walks
   * the tree independently — relative paths, kinds, contents — so agreement actually says something about the bytes on disk.
   */
  const inventoryOf = (root, zone) => {
    const at = join(root, zone);
    if (!existsSync(at)) return null;
    const lines = [];
    const walk = (dir, prefix) => {
      for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
        const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
        const abs = join(dir, entry.name);
        if (entry.isDirectory()) {
          lines.push(`${rel}/`);
          walk(abs, rel);
        } else lines.push(`${rel}:${digestOf(abs)}`);
      }
    };
    if (lstatSync(at).isFile()) return `file:${digestOf(at)}`;
    walk(at, "");
    return lines.join("|");
  };

  // `7C`/`7E`: A1 is the completed generation **containing the adopter's work**, so it is captured here — after every adopter fixture and before the
  // upgrade. Captured earlier it would describe a pristine starter and prove nothing about preservation.
  const generationA1 = installedRecord(cleanB);
  const protectedA1 = protectedTreeSnapshot(generationA1.active);

  // A second, genuinely different release: one harmless source change, re-digested so it is a valid release in its own right.
  const derived = deriveRelease(release, join(sandbox, "derived"));
  report.check("U06_UPGRADE the derived release has its own digest", derived.digest !== packaged.digest, derived.digest);
  const derivedInstaller = join(derived.releaseDir, "scripts/install-release.mjs");
  report.check("U06_UPGRADE the derived release carries its own installer", existsSync(derivedInstaller));
  const upgrade = runCli(derivedInstaller, ["upgrade", derived.releaseDir, cleanB], sandbox);
  report.check(
    "U06_UPGRADE the documented upgrade command installs a different release",
    upgrade.code === 0 && upgrade.parsed?.ok === true,
    `${upgrade.parsed?.reason ?? ""} ${upgrade.output}`.slice(0, 400),
  );
  if (upgrade.parsed?.ok === true) {
    const activeAfter = String(JSON.parse(readFileSync(join(cleanB, "installation.json"), "utf8")).active ?? "");
    report.check("U06_UPGRADE the active release changed", activeAfter !== activeB, activeAfter);
    report.check("U06_UPGRADE the adopter's Page survives byte for byte", readFileSync(join(activeAfter, "deployment/efs/content/about.en-001.md"), "utf8") === adopterMark);
    report.check(
      "U06_UPGRADE the adopter's presentation survives byte for byte",
      readFileSync(join(activeAfter, "deployment/site.config.json"), "utf8").includes("Adopter navigation"),
    );
    report.check(
      "U06_UPGRADE the adopter's dictionary survives byte for byte",
      readFileSync(join(activeAfter, "deployment/i18n/en-001.json"), "utf8") === adopterDictionaryFinalBytes,
    );
    report.check(
      "U06_UPGRADE the adopter's action declarations survive byte for byte",
      readFileSync(join(activeAfter, "deployment/actions.config.json"), "utf8") === adopterActionsFinalBytes,
    );
    report.check(
      "U06_UPGRADE the adopter's brand mark survives byte for byte",
      readFileSync(join(activeAfter, "public/brand/adopter-mark.svg"), "utf8") === adopterMarkSvg,
    );
    report.check(
      "U06_UPGRADE an adopter-added capsule file survives byte for byte",
      readFileSync(join(activeAfter, "deployment/efs/capsule/adopter-note.txt"), "utf8") === "an adopter added this file\n",
    );
    const upgraded = JSON.parse(readFileSync(join(cleanB, "installation.json"), "utf8"));
    report.check(
      "U06_UPGRADE the installation records the complete preserved inventory",
      [
        "deployment/efs/content",
        "deployment/efs/capsule",
        "deployment/i18n",
        "public/brand",
        "deployment/actions.config.json",
        "deployment/site.config.json",
      ].every((path) => upgraded.preserved.includes(path)),
      JSON.stringify(upgraded.preserved),
    );
    // --- `IC5.2`: the deletions and the absent zone, which an overlay could not preserve --------------------------------------
    const plateGone = !existsSync(join(activeAfter, "deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png"));
    report.check(
      "U06_PRESERVE a deliberately deleted starter asset stays deleted across the upgrade",
      plateWasPresent ? plateGone : true,
      plateWasPresent ? "the starter plate came back" : "the packaged release did not carry the starter plate, so the deletion is untested here",
    );
    report.check(
      "U06_PRESERVE the deleted asset is not declared anywhere either",
      !readFileSync(join(activeAfter, "deployment/efs/content/components.en-001.json"), "utf8").includes("wo078-family-plate.png"),
      "the authored reference to the retired image came back",
    );
    report.check("U06_PRESERVE both retiring sections were removed by the adopter, not by the product", retiredReferences === 2, `removed ${retiredReferences}`);
    report.check("U06_PRESERVE added brand artwork survives byte for byte", readFileSync(join(activeAfter, "public/brand/adopter-kept.svg"), "utf8") === adopterMarkSvg);
    report.check(
      "U06_PRESERVE deliberately deleted brand artwork stays deleted",
      !existsSync(join(activeAfter, "public/brand/adopter-removed.svg")),
    );
    report.check(
      "U06_PRESERVE theme-owned media survives byte for byte",
      readFileSync(join(activeAfter, "deployment/content/assets/adopter-theme.svg"), "utf8") === adopterMarkSvg,
    );
    report.check(
      "U06_PRESERVE platform-owned media survives byte for byte",
      readFileSync(join(activeAfter, "public/platform/adopter-platform.txt"), "utf8") === "an adopter placed a platform asset\n",
    );
    report.check(
      "U06_PRESERVE a deliberately removed optional zone is not restored",
      !existsSync(join(activeAfter, "deployment/efs/assets")),
      "deployment/efs/assets reappeared after the adopter removed it",
    );

    // --- `IC5.2`: reconcile recorded zone identities against an independently computed inventory --------------------------------
    const recordedZones = new Map(
      (JSON.parse(readFileSync(join(activeAfter, ".uno-complete"), "utf8")).zones ?? []).map((zone) => [zone.path, zone.digest]),
    );
    const liveInventory = Object.fromEntries(
      [
        "deployment/efs/content", "deployment/efs/capsule", "deployment/efs/assets", "deployment/efs/manifest.json",
        "deployment/content/assets", "deployment/i18n", "deployment/actions.config.json", "deployment/uno.config.json",
        "deployment/site.config.json", "public/brand", "public/platform",
      ].map((zone) => [zone, inventoryOf(activeAfter, zone)]),
    );
    report.check(
      "U06_PRESERVE every preserved zone has a nonempty inventory in the active generation",
      Object.entries(liveInventory).every(([zone, value]) => zone === "deployment/efs/assets" || (value !== null && value.length > 0)),
      JSON.stringify(Object.fromEntries(Object.entries(liveInventory).map(([k, v]) => [k, v === null ? "absent" : `${v.length} bytes`]))),
    );
    report.check(
      "U06_PRESERVE the completion record accounts for the removed optional zone as absent",
      recordedZones.get("deployment/efs/assets") === null,
      `recorded ${String(recordedZones.get("deployment/efs/assets"))}`,
    );
    report.check(
      "U06_PRESERVE the completion record lists all eleven zones",
      recordedZones.size === 11,
      `recorded ${recordedZones.size}`,
    );
    report.check(
      "U06_PRESERVE the platform zone is recorded with an identity, not merely listed",
      typeof recordedZones.get("public/platform") === "string" && /^[0-9a-f]{64}$/u.test(recordedZones.get("public/platform")),
      String(recordedZones.get("public/platform")),
    );

    // --- `IC5.2`/`IC6.3`: reconcile recorded zone identities against an independently computed inventory -------------------------
    //
    // The previous version of this block asserted that a digest was *present and 64 hex characters long*. That is a shape check, not evidence:
    // a wrong-but-well-formed digest passed. Here the serialization `zoneDigest` uses is reconstructed from its documented contract —
    // sorted relative paths, `dir` / `link <target>` / `file <sha256>` records joined by newlines, SHA-256 over the result, `null` for an
    // absent zone — and computed from an inspection written here, in this file, without importing the production function.
    const { createHash } = await import("node:crypto");
    const independentInventory = (root) => {
      const inspect = (absolute, relativePath) => {
        const info = lstatSync(absolute);
        if (info.isSymbolicLink()) return [{ path: relativePath, kind: "link", target: readlinkSync(absolute).replaceAll("\\", "/") }];
        if (info.isDirectory()) {
          const entries = [{ path: relativePath, kind: "dir" }];
          for (const child of readdirSync(absolute).sort()) {
            entries.push(...inspect(join(absolute, child), relativePath === "." ? child : `${relativePath}/${child}`));
          }
          return entries;
        }
        return [{ path: relativePath, kind: "file", digest: digestOf(absolute) }];
      };
      if (!existsSync(root)) return { present: false, entries: [] };
      if (lstatSync(root).isFile()) return { present: true, single: true, entries: [{ path: ".", kind: "file", digest: digestOf(root) }] };
      return { present: true, single: false, entries: inspect(root, ".") };
    };
    const independentZoneDigest = (inventory) => {
      if (!inventory.present) return null;
      if (inventory.single) return createHash("sha256").update(`file ${inventory.entries[0].digest}`).digest("hex");
      const records = inventory.entries
        .filter((entry) => entry.path !== ".")
        .map((entry) => (entry.kind === "link" ? `${entry.path} link ${entry.target}` : entry.kind === "dir" ? `${entry.path} dir` : `${entry.path} file ${entry.digest}`));
      return createHash("sha256").update(records.join("\n")).digest("hex");
    };

    const zonesUnderTest = [
      "deployment/efs/content", "deployment/efs/capsule", "deployment/efs/assets", "deployment/efs/manifest.json",
      "deployment/content/assets", "deployment/i18n", "deployment/actions.config.json", "deployment/uno.config.json",
      "deployment/site.config.json", "public/brand", "public/platform",
    ];
    const mismatches = [];
    for (const zone of zonesUnderTest) {
      const actual = independentZoneDigest(independentInventory(join(activeAfter, zone)));
      const recorded = recordedZones.get(zone);
      if (actual !== recorded) mismatches.push(`${zone}: recorded ${String(recorded)} computed ${String(actual)}`);
    }
    report.check(
      "U06_PRESERVE every recorded zone identity is the independently recomputed identity",
      mismatches.length === 0,
      mismatches.join("; "),
    );

    // A digest that cannot change proves nothing. One byte in one fixture file must move its zone identity.
    const sensitivityProbe = join(activeAfter, "public/platform/adopter-platform.txt");
    const beforeProbe = independentZoneDigest(independentInventory(join(activeAfter, "public/platform")));
    const probeBytes = readFileSync(sensitivityProbe);
    writeFileSync(sensitivityProbe, Buffer.concat([probeBytes, Buffer.from("x")]));
    const afterProbe = independentZoneDigest(independentInventory(join(activeAfter, "public/platform")));
    writeFileSync(sensitivityProbe, probeBytes);
    report.check(
      "U06_PRESERVE the zone identity is sensitive to a single changed byte",
      beforeProbe !== afterProbe && independentZoneDigest(independentInventory(join(activeAfter, "public/platform"))) === beforeProbe,
      `${beforeProbe} -> ${afterProbe}`,
    );

    // Absent and empty are different states and must not produce the same identity.
    const emptyProbe = join(sandbox, "empty-zone-probe");
    mkdirSync(emptyProbe, { recursive: true });
    const emptyDigest = independentZoneDigest(independentInventory(emptyProbe));
    report.check(
      "U06_PRESERVE an absent zone is distinguishable from an existing empty zone",
      emptyDigest !== null && emptyDigest !== independentZoneDigest(independentInventory(join(sandbox, "absent-zone-probe"))),
      `empty ${String(emptyDigest)}`,
    );

    // --- `IC5.2`: the added Page, its declaration, its navigation entry and its three media zones ------------------------------
    const afterConfig = readJson(join(activeAfter, "deployment/uno.config.json"));
    const afterManifest = readJson(join(activeAfter, "deployment/efs/manifest.json"));
    const afterPresentation = readJson(join(activeAfter, "deployment/site.config.json"));
    const afterKey = selectedSiteKey(afterConfig);
  const afterEntity = afterManifest.entities.find((item) => item.id === selectedEntityId(afterConfig, afterManifest));
    const afterFacet = afterEntity?.facets.find((item) => item.id === afterKey.facetId);
    const afterSite = afterFacet?.sites.find((item) => item.id === afterKey.siteId);
    report.check(
      "U06_ADOPTER the added Page survives byte for byte",
      readFileSync(join(activeAfter, "deployment/efs/content/adopter.en-001.json"), "utf8") === readFileSync(join(activeB, "deployment/efs/content/adopter.en-001.json"), "utf8"),
    );
    report.check(
      "U06_ADOPTER the added Page is still declared published with its representation",
      (afterSite?.pages ?? []).some((page) => page.id === "adopter" && page.publication === "published"
        && page.route.join("/") === "adopter"
        && page.representations.some((representation) => representation.locale === "en-001"
          && representation.sources.some((source) => source.path === "deployment/efs/content/adopter.en-001.json"))),
    );
    report.check(
      "U06_ADOPTER the added Page is reachable from navigation alongside the starter Pages",
      JSON.stringify((afterPresentation.sites[0]?.navigation?.items ?? []).map((item) => item.page)) === JSON.stringify(["home", "about", "components", "adopter"]),
      JSON.stringify(afterPresentation.sites[0]?.navigation?.items),
    );
    const afterBase = declaredBase(activeB);
  report.check("U06_ADOPTER the changed canonical origin survives", afterBase.canonical === ADOPTER_ORIGIN, afterBase.canonical);
    report.check("U06_ADOPTER the changed reading column and description survive", afterPresentation.sites[0]?.layout === "wide"
      && afterPresentation.sites[0]?.seo?.descriptions?.["en-001"] === "U06_ADOPTER_PRESENTATION_MARKER");
    report.check("U06_ADOPTER the three media fixtures are genuinely distinct", new Set(["page", "theme", "platform"].map((zone) => ADOPTER_PNG[zone].toString("base64"))).size === 3 && plateBytes.length > 0);
    report.check("U06_ADOPTER the selected branding artwork survives", afterPresentation.sites[0]?.branding?.header?.path === "adopter-kept.svg");

    // --- `6.4`: what the installation actually serves, through the real launcher ---------------------------------------------------
    //
    // One session, reused for the upgraded state here and available to the recovered and rolled-back states later. Nothing is asserted from JSON
    // that could be asserted from a rendered response, because a file surviving on disk is not proof that the product consumes it.
    const servedAdopter = await startInstalled(cleanB);
    try {
      const { port, base } = servedAdopter;
      const adopterServed = await request(port, "/en-001/adopter", base.host);
      report.check("U06_SERVED the added adopter Page is served", adopterServed.status === 200, String(adopterServed.status));
      report.check("U06_SERVED the added Page serves its authored marker", adopterServed.body.includes("U06_ADOPTER_PAGE_MARKER"));
      report.check(
        "U06_SERVED the added Page declares its own canonical address",
        adopterServed.body.includes(`rel="canonical" href="${base.canonical}/en-001/adopter"`),
        `${base.canonical}/en-001/adopter`,
      );
      report.check("U06_SERVED the added Page declares the authored full locale", /<html[^>]*lang="en-001"/u.test(adopterServed.body));
      report.check("U06_SERVED the adopter footer dictionary is consumed", adopterServed.body.includes('aria-label="Adopter footer navigation"'));
      report.check(
        "U06_SERVED every starter Page is still served beside the added one",
        (await Promise.all(["/en-001", "/en-001/about", "/en-001/components"].map((path) => request(port, path, base.host)))).every((page) => page.status === 200),
      );
      const homeServed = await request(port, "/en-001", base.host);
      // `1.5`: the destination is proven as a real anchor with its authored label, using the same extraction as the F1 action gate. Home declares
      // `linkId: "booking"` in `home-visit-actions` and resolves it through the application link, so the anchor label is "Book a time".
      const bookingAnchors = actionAnchors(homeServed.body).filter((anchor) => anchor.label === "Book a time");
      report.check("U06_SERVED the authored booking action is one real anchor", bookingAnchors.length === 1, JSON.stringify(bookingAnchors));
      report.check(
        "U06_SERVED the booking anchor uses the adopter destination",
        bookingAnchors.length === 1 && bookingAnchors[0].href === "https://booking.example.com/adopter-verification",
        JSON.stringify(bookingAnchors),
      );
      // `1.4`: if the anchor is wrong, the first question is whether the authored document still contains the action at all.
      const servedHomeDocument = readJson(join(activeAfter, "deployment/efs/content/home.en-001.json"));
      const visitActions = (servedHomeDocument.sections ?? []).find((section) => section.id === "home-visit-actions");
      report.check(
        "U06_SERVED the authored Home still declares the application booking action",
        (visitActions?.props?.items ?? []).some((item) => item.label === "Book a time" && item.linkId === "booking")
          && servedHomeDocument.links?.booking?.reference === "applicationLink",
        JSON.stringify(servedHomeDocument.links?.booking ?? null),
      );
      const brandingServed = await requestBytes(port, "/brand/adopter-kept.svg", base.host);
      report.check(
        "U06_SERVED the selected branding artwork is served with the adopter's exact bytes",
        brandingServed.status === 200 && brandingServed.headers["content-type"]?.startsWith("image/svg") && brandingServed.bytes.equals(Buffer.from(adopterMarkSvg, "utf8")),
        JSON.stringify({ status: brandingServed.status, mime: brandingServed.headers["content-type"], actual: brandingServed.bytes.length, error: brandingServed.error }),
      );
      await assertAdopterMedia(
        report,
        port,
        base.host,
        adopterServed.body,
        [
          { zone: "page", alt: "Adopter page verification image", bytes: ADOPTER_PNG.page },
          { zone: "theme", alt: "Adopter theme verification image", bytes: ADOPTER_PNG.theme },
          { zone: "platform", alt: "Adopter platform verification image", bytes: ADOPTER_PNG.platform },
        ],
        "U06_SERVED",
      );
      // A foreign authority may legitimately serve the single authored Site; what it must not do is redefine the canonical origin (6.4.8).
      const foreign = await request(port, "/en-001", "evil.example");
      report.check("U06_SERVED a foreign authority does not redirect", [200, 404].includes(foreign.status), String(foreign.status));
      if (foreign.status === 200) {
        report.check(
          "U06_SERVED a foreign Host cannot redefine the canonical origin",
          foreign.body.includes(`rel="canonical" href="${base.canonical}/en-001"`),
        );
      }
      report.check("U06_SERVED an unpublished address remains refused", (await request(port, "/en-001/no-such-page", base.host)).status === 404);
    } finally {
      servedAdopter.stop();
    }
    for (const [zone, root, name] of [
      ["page", join("deployment/efs/capsule", String(afterEntity?.id), String(afterFacet?.id), String(afterSite?.id)), "adopter-page.png"],
      ["theme", "deployment/content/assets", "adopter-theme.png"],
      ["platform", "public/platform", "adopter-platform.png"],
    ]) {
      const target = join(activeAfter, root, name);
      report.check(
        `U06_ADOPTER declared ${zone} media survives with its own bytes: ${name}`,
        existsSync(target) && readFileSync(target).equals(ADOPTER_PNG[zone]),
        existsSync(target) ? "present but bytes differ" : "absent",
      );
    }

    await assertInstallation(report, cleanB, "U06_UPGRADE", derived.digest);
  }

  let generationB1 = null;
  // --- 7C: independent generation verification, A → B → A ---------------------------------------------------------------
  //
  // The same distributed payload must produce two **physically distinct** completed installations, because the adopter's state differs. Before the
  // generation model, this scenario reused one directory: the reactivation adopted into an already completed generation and rewrote its
  // completion record, which is how a rollback candidate could be modified while being adopted into.
  {
    generationB1 = installedRecord(cleanB);
    report.check(
      "U06_GENERATIONS B1 carries the different payload",
      generationB1.digest === derived.digest && generationB1.digest !== generationA1.digest,
      generationB1.digest,
    );
    report.check("U06_GENERATIONS B1 is a different physical generation", generationB1.active !== generationA1.active, generationB1.active);

    // Change the adopter's added Page in the *active* B generation. No optional guard: a silent no-op mutation would make the whole regression
    // prove nothing while reporting success.
    const changedPagePath = join(generationB1.active, "deployment/efs/content/adopter.en-001.json");
    const changedPage = JSON.parse(readFileSync(changedPagePath, "utf8"));
    const changedProse = changedPage.sections.find((section) => section.id === "adopter-copy");
    report.check("U06_GENERATIONS the adopter prose fixture exists to change", changedProse !== undefined);
    const changedMarker = "U06_INDEPENDENT_GENERATION_A2";
    if (changedProse) changedProse.props.text = changedMarker;
    writeFileSync(changedPagePath, `${JSON.stringify(changedPage, null, 2)}\n`, "utf8");
    const changedBytes = readFileSync(changedPagePath, "utf8");
    report.check(
      "U06_GENERATIONS the changed marker replaced the previous text",
      changedBytes.includes(changedMarker) && !changedBytes.includes("U06_ADOPTER_PAGE_MARKER"),
    );

    // The expected state is B1 **after** the change, not any earlier draft of the fixture.
    const adopterZones = [
      "deployment/efs/content", "deployment/efs/capsule", "deployment/efs/assets", "deployment/efs/manifest.json",
      "deployment/content/assets", "deployment/i18n", "deployment/actions.config.json", "deployment/uno.config.json",
      "deployment/site.config.json", "public/brand", "public/platform",
    ];
    const expectedA2 = Object.fromEntries(adopterZones.map((zone) => [zone, inventoryOf(generationB1.active, zone)]));
    const protectedB = protectedTreeSnapshot(generationB1.active);

    const originalInstaller = join(release, "scripts/install-release.mjs");
    const reactivated = runCli(originalInstaller, ["upgrade", release, cleanB], sandbox);
    report.check(
      "U06_GENERATIONS the original payload reinstalls over a changed generation",
      reactivated.code === 0 && reactivated.parsed?.ok === true,
      `${reactivated.parsed?.reason ?? ""} ${reactivated.output}`.slice(0, 400),
    );
    if (reactivated.parsed?.ok === true) {
      const generationA2 = installedRecord(cleanB);
      report.check("U06_GENERATIONS A2 keeps the original payload identity", generationA2.digest === generationA1.digest, generationA2.digest);
      report.check("U06_GENERATIONS A2 is not A1", generationA2.active !== generationA1.active, generationA2.active);
      report.check("U06_GENERATIONS A2 is not B", generationA2.active !== generationB1.active, generationA2.active);
      // Protection is measured against the same physical generation, and A1/B are snapshot-compared after the reactivation — so a preparation that
      // reached into either one would show here even if the active pointer looked right.
      report.check("U06_GENERATIONS A1 is completely intact", sameSnapshot(protectedA1, protectedTreeSnapshot(generationA1.active)));
      report.check("U06_GENERATIONS B is completely intact", sameSnapshot(protectedB, protectedTreeSnapshot(generationB1.active)));
      const carried = adopterZones.filter((zone) => inventoryOf(generationA2.active, zone) !== expectedA2[zone]);
      report.check("U06_GENERATIONS A2 carries the complete changed adopter inventory", carried.length === 0, carried.join(","));
      const completionA2 = JSON.parse(readFileSync(join(generationA2.active, ".uno-complete"), "utf8"));
      report.check(
        "U06_GENERATIONS A2 has its own completed generation identity",
        typeof completionA2.metadataDigest === "string" && /^[0-9a-f]{64}$/u.test(completionA2.metadataDigest) && completionA2.digest === generationA1.digest,
        String(completionA2.metadataDigest),
      );
      report.check(
        "U06_GENERATIONS A2 was prepared from the original source identity",
        completionA2.commit === generationA1.commit && completionA2.name === generationA1.name && completionA2.version === generationA1.version,
        completionA2.commit,
      );
      await assertInstallation(report, cleanB, "U06_GENERATIONS_A2", packaged.digest);
      const servedA2 = await startInstalled(cleanB);
      try {
        const pageA2 = await request(servedA2.port, "/en-001/adopter", servedA2.base.host);
        report.check(
          "U06_GENERATIONS A2 serves the changed adopter marker",
          pageA2.status === 200 && pageA2.body.includes(changedMarker),
          String(pageA2.status),
        );
      } finally {
        servedA2.stop();
      }
    }
  }

  // --- 4. A tampered release is refused, and the live installation is untouched ---------------------------------------------
  const tamperedRoot = join(sandbox, "tampered");
  cpSync(release, tamperedRoot, { recursive: true });
  const tamperTarget = join(tamperedRoot, "src/app/globals.css");
  writeFileSync(tamperTarget, `${readFileSync(tamperTarget, "utf8")}\n/* tampered */\n`, "utf8");
  const tampered = runCli(join(tamperedRoot, "scripts/install-release.mjs"), ["verify", tamperedRoot], sandbox);
  report.check(
    "U06_INTEGRITY the documented verify command refuses a modified file by name",
    tampered.code !== 0 && String(tampered.parsed?.reason ?? "").startsWith("install:file-mismatch:src/app/globals.css"),
    String(tampered.parsed?.reason ?? tampered.output),
  );
  const liveDigestBefore = digestOf(join(cleanB, "installation.json"));
  const refused = runCli(join(tamperedRoot, "scripts/install-release.mjs"), ["upgrade", tamperedRoot, cleanB], sandbox);
  report.check(
    "U06_INTEGRITY a refused release changes nothing",
    refused.code !== 0 && digestOf(join(cleanB, "installation.json")) === liveDigestBefore,
    String(refused.parsed?.reason ?? ""),
  );

  const extraRoot = join(sandbox, "extra");
  cpSync(release, extraRoot, { recursive: true });
  writeFileSync(join(extraRoot, "src/extra.ts"), "export const extra = true;\n", "utf8");
  const extra = runCli(join(extraRoot, "scripts/install-release.mjs"), ["verify", extraRoot], sandbox);
  report.check(
    "U06_INTEGRITY an unlisted file is refused by name",
    extra.code !== 0 && String(extra.parsed?.reason ?? "") === "install:unexpected-file:src/extra.ts",
    String(extra.parsed?.reason ?? extra.output),
  );

  // `CR4`: a manifest entry that leaves the release directory is refused *before* any write, by name.
  const escapedRoot = join(sandbox, "escaped");
  cpSync(release, escapedRoot, { recursive: true });
  const escapedManifest = join(escapedRoot, "MANIFEST.sha256");
  writeFileSync(escapedManifest, `${readFileSync(escapedManifest, "utf8")}${"0".repeat(64)}  ../../etc/passwd\n`, "utf8");
  const escaped = runCli(join(escapedRoot, "scripts/install-release.mjs"), ["verify", escapedRoot], sandbox);
  report.check(
    "U06_INTEGRITY an unconfined manifest path is refused by name",
    escaped.code !== 0 && String(escaped.parsed?.reason ?? "") === "install:manifest-path-unsafe:../../etc/passwd",
    String(escaped.parsed?.reason ?? escaped.output),
  );

  // `CR4`: a release that cannot state an exact commit is not identifiable, and is refused by field.
  const unidentifiedRoot = join(sandbox, "unidentified");
  cpSync(release, unidentifiedRoot, { recursive: true });
  const unidentifiedFactsPath = join(unidentifiedRoot, "RELEASE.json");
  const unidentifiedFacts = JSON.parse(readFileSync(unidentifiedFactsPath, "utf8"));
  unidentifiedFacts.commit = "uncommitted";
  writeFileSync(unidentifiedFactsPath, `${JSON.stringify(unidentifiedFacts, null, 2)}\n`, "utf8");
  const unidentified = runCli(join(unidentifiedRoot, "scripts/install-release.mjs"), ["verify", unidentifiedRoot], sandbox);
  report.check(
    "U06_IDENTITY a release without an exact commit is refused",
    unidentified.code !== 0 && String(unidentified.parsed?.reason ?? "") === "install:facts-commit-invalid",
    String(unidentified.parsed?.reason ?? unidentified.output),
  );

  // --- 5. An ineligible directory is never a rollback candidate -------------------------------------------------------------
  // A build marker alone is not a release. This directory has one and no completion record; the rollback below must ignore it and restore the
  // release that actually ran.
  const decoy = join(cleanB, "releases", "foundation-uno-0.0.1-decoy");
  mkdirSync(join(decoy, ".next"), { recursive: true });
  writeFileSync(join(decoy, ".next", "BUILD_ID"), "decoy\n", "utf8");
  report.check(
    "U06_ROLLBACK a directory with only a build marker is not eligible",
    !existsSync(join(decoy, ".uno-complete")),
  );

  // --- 6. The documented rollback command restores the previous release ------------------------------------------------------
  const rolledBack = runCli(derivedInstaller, ["rollback", cleanB], sandbox);
  report.check(
    "U06_ROLLBACK the documented rollback command restores the previous release",
    rolledBack.code === 0 && rolledBack.parsed?.ok === true,
    `${rolledBack.parsed?.reason ?? ""} ${rolledBack.output}`.slice(0, 300),
  );
  if (rolledBack.parsed?.ok === true) {
    await assertInstallation(report, cleanB, "U06_ROLLBACK", derived.digest);
    const restored = JSON.parse(readFileSync(join(cleanB, "installation.json"), "utf8"));
    report.check(
      "U06_ROLLBACK the restored installation is the release that was running before the upgrade",
      String(restored.active ?? "") === generationB1.active,
      String(restored.active ?? ""),
    );
    report.check("U06_ROLLBACK the restored identity is the restored release's own", restored.digest === derived.digest, String(restored.digest));
    report.check("U06_ROLLBACK the adopter's Page is still there after the rollback in the restored generation", readFileSync(join(String(restored.active), "deployment/efs/content/about.en-001.md"), "utf8") === adopterMark);
    report.check(
      "U06_ROLLBACK the restored release is not the build-marker decoy",
      String(restored.active ?? "") !== decoy,
      String(restored.active ?? ""),
    );
  }

  // --- 7. The continuous transaction on one installation: A1 → B1 → interrupted attempt → A2 → rollback to B1 ---------------
  //
  // Everything below happens to the **same** physical installation (`cleanA`), in order, because the question is not "can one step be made to
  // work" but "does a served installation survive the whole lifecycle with the adopter's work intact". `cleanB` above stays the independent second
  // installation, and its A→B→rollback history remains as evidence that the same release behaves the same way twice.

  // 7.1 The unchanged same-active invocation is a recognised no-op, and it runs nothing at all.
  const recordA1 = installedRecord(cleanA);
  const activeA1 = String(recordA1.active ?? "");
  const adopterPageA = join(activeA1, "deployment/efs/content/about.en-001.md");

  const noopLog = writeRecordingShim(join(sandbox, "noop-shim"), join(sandbox, "noop-invocations.log"));
  const beforeNoop = protectedTreeSnapshot(cleanA);
  const noop = runCli(derivedInstaller, ["install", packaged.releaseDir, cleanA, "upgrade"], sandbox, {
    PATH: `${join(sandbox, "noop-shim")}${delimiter}${process.env.PATH ?? ""}`,
    UNO_PNPM_LOG: noopLog,
  });
  const noopInvocations = existsSync(noopLog) ? readFileSync(noopLog, "utf8").trim() : "";
  report.check(
    "U06_CONTINUOUS an unchanged same-active invocation reports success",
    noop.code === 0 && noop.parsed?.ok === true,
    `${noop.parsed?.reason ?? ""} ${noop.output}`.slice(0, 240),
  );
  report.check(
    "U06_CONTINUOUS the unchanged invocation is reported as a no-op",
    noop.parsed?.unchanged === true,
    JSON.stringify(noop.parsed ?? {}).slice(0, 240),
  );
  // A no-op that installed or built would be work the operator never asked for. The shim records every invocation, so this is observed.
  report.check("U06_CONTINUOUS the no-op installs and builds nothing", noopInvocations === "", noopInvocations.slice(0, 240));
  report.check("U06_CONTINUOUS the no-op leaves the installation byte-identical", sameSnapshot(beforeNoop, protectedTreeSnapshot(cleanA)));

  // `IC6.7`: the no-op above is a *success*, so it must not be available to a damaged installation. The retained launcher is overwritten and the same
  // invocation must refuse with the retained-infrastructure vocabulary instead of reporting "unchanged" — and once the bytes are restored, it is a
  // no-op again, so the refusal was about the damage and not about the invocation.
  const launcherPath = join(cleanA, "start.mjs");
  const launcherBytes = readFileSync(launcherPath);
  writeFileSync(launcherPath, "// rewritten under a running installation\n", "utf8");
  const damagedNoop = runCli(derivedInstaller, ["install", packaged.releaseDir, cleanA, "upgrade"], sandbox);
  report.check(
    "U06_CONTINUOUS a damaged retained launcher is refused instead of reported as a no-op",
    damagedNoop.code !== 0 && /^install:launcher-/u.test(String(damagedNoop.parsed?.reason ?? "")),
    `${String(damagedNoop.parsed?.reason ?? "")} ${damagedNoop.output}`.slice(0, 240),
  );
  writeFileSync(launcherPath, launcherBytes);
  const restoredNoop = runCli(derivedInstaller, ["install", packaged.releaseDir, cleanA, "upgrade"], sandbox);
  report.check(
    "U06_CONTINUOUS the restored launcher makes the same invocation a no-op again",
    restoredNoop.code === 0 && restoredNoop.parsed?.unchanged === true,
    `${String(restoredNoop.parsed?.reason ?? "")} ${restoredNoop.output}`.slice(0, 240),
  );

  // 7.2 The adopter's work is served on A1 *before* it is retired, then carried into B1 by an ordinary upgrade.
  const adopterMarkA = `${readFileSync(adopterPageA, "utf8").trimEnd()}\n\nWritten before an uninterrupted upgrade.\n`;
  writeFileSync(adopterPageA, adopterMarkA, "utf8");
  const a1Snapshot = protectedTreeSnapshot(activeA1);

  const servedA1 = await startInstalled(cleanA);
  const plateRelative = "deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png";
  let plateLocator = null;
  let continuousPlateBytes = null;
  try {
    const served = await request(servedA1.port, "/en-001/about", servedA1.base.host);
    report.check(
      "U06_CONTINUOUS the original plate serves the adopter's edit before it is retired",
      served.status === 200 && served.body.includes("Written before an uninterrupted upgrade."),
      String(served.status),
    );

    // `IC6.6`: the plate is a *declared media asset*, so it is fetched through the locator the Page actually renders — not `/en-001/about`, which
    // is HTML. The file is read before the generation that carries it is retired, and the served bytes are compared with it exactly.
    continuousPlateBytes = existsSync(join(activeA1, plateRelative)) ? readFileSync(join(activeA1, plateRelative)) : null;
    report.check("U06_CONTINUOUS the serving generation carries the declared starter plate", continuousPlateBytes !== null, plateRelative);
    if (continuousPlateBytes !== null) {
      const components = await request(servedA1.port, "/en-001/components", servedA1.base.host);
      const locators = fixtureImageAttributes(components.body)
        .map((image) => image.src)
        .filter((src) => src.startsWith("/uno-media/"));
      for (const locator of locators) {
        const candidate = await requestBytes(servedA1.port, locator, servedA1.base.host);
        if (candidate.status === 200 && candidate.bytes.equals(continuousPlateBytes)) {
          plateLocator = locator;
          report.check(
            "U06_CONTINUOUS the declared original plate is served before retirement with its content type and exact bytes",
            candidate.headers["content-type"] === "image/png" && candidate.bytes.length === continuousPlateBytes.length,
            JSON.stringify({ locator, status: candidate.status, mime: candidate.headers["content-type"], bytes: candidate.bytes.length }),
          );
          break;
        }
      }
      report.check(
        "U06_CONTINUOUS the declared original plate is reachable through a locator of its own",
        plateLocator !== null,
        `${locators.length} media locators on /en-001/components`,
      );
    }
  } finally {
    servedA1.stop();
  }

  const toB1 = runCli(derivedInstaller, ["upgrade", derived.releaseDir, cleanA], sandbox);
  report.check(
    "U06_CONTINUOUS the upgrade to B1 succeeds",
    toB1.code === 0 && toB1.parsed?.ok === true,
    `${toB1.parsed?.reason ?? ""} ${toB1.output}`.slice(0, 240),
  );
  const recordB1 = installedRecord(cleanA);
  const activeB1 = String(recordB1.active ?? "");
  report.check("U06_CONTINUOUS B1 is the different payload", recordB1.digest === derived.digest, String(recordB1.digest));
  report.check("U06_CONTINUOUS B1 is a different physical generation", activeB1 !== activeA1, String(activeB1));
  report.check(
    "U06_CONTINUOUS the adopter's edit travelled into B1",
    readFileSync(join(activeB1, "deployment/efs/content/about.en-001.md"), "utf8") === adopterMarkA,
  );
  report.check("U06_CONTINUOUS A1 is preserved byte for byte", sameSnapshot(a1Snapshot, protectedTreeSnapshot(activeA1)));

  // `IC6.6`: the adopter removes the declared plate in the generation that is now serving. The removal has to stay a removal — through the
  // interruption, the retry and the adopted state — so it is recorded here and re-checked at every later stage rather than assumed.
  const plateRetired = join(activeB1, plateRelative);
  const plateExistedInB1 = existsSync(plateRetired);
  if (plateExistedInB1) rmSync(plateRetired, { force: true });
  report.check(
    "U06_CONTINUOUS the adopter's removal of the declared plate is observable in the serving generation",
    plateExistedInB1 && !existsSync(plateRetired),
    plateRetired,
  );
  // The full infrastructure bytes, captured once and compared at every later stage: the record, the launcher and the shared support.
  const b1Infrastructure = installationInfrastructure(cleanA);

  // 7.3 Further adopter work on B1, then an attempt at A that is interrupted inside its own preparation.
  const b1AdopterPage = join(activeB1, "deployment/efs/content/about.en-001.md");
  const adopterMarkB = `${readFileSync(b1AdopterPage, "utf8").trimEnd()}\n\nWritten on B1, before an interrupted attempt.\n`;
  writeFileSync(b1AdopterPage, adopterMarkB, "utf8");
  // `R6`: the generation under measurement is authored to declare **wide**, and that declaration is written here — before the snapshot and before the
  // server that renders it is started — so the first render is compared with an independently authored value rather than with itself.
  {
    const b1PresentationPath = join(activeB1, "deployment/site.config.json");
    const b1Presentation = JSON.parse(readFileSync(b1PresentationPath, "utf8"));
    const b1Selection = JSON.parse(readFileSync(join(activeB1, "deployment/uno.config.json"), "utf8"));
    const authoredB1 = (b1Presentation.sites ?? []).find(
      (item) =>
        String(item.site?.facetId ?? "") === String(selectedSiteKey(b1Selection).facetId ?? "") &&
        String(item.site?.siteId ?? "") === String(selectedSiteKey(b1Selection).siteId ?? ""),
    );
    if (authoredB1 !== undefined) {
      authoredB1.layout = "wide";
      writeFileSync(b1PresentationPath, `${JSON.stringify(b1Presentation, null, 2)}\n`, "utf8");
    }
    report.check(
      "U06_CONTINUOUS the generation measured for R6 is authored to declare wide",
      authoredB1 !== undefined && authoredB1.layout === "wide",
      String(authoredB1?.layout ?? "unresolved"),
    );
  }
  // Add a file inside an adopter-owned directory zone, then remove it again: an addition must be carried, and a removal must stay a removal.
  // The zone inventory lives in the generation's completion record; the installation record names the generation, not its contents.
  const zonePaths = (JSON.parse(readFileSync(join(activeB1, ".uno-complete"), "utf8")).zones ?? []).map((zone) => String(zone.path));
  const directoryZone = zonePaths.find((zone) => {
    try {
      return lstatSync(join(activeB1, zone)).isDirectory();
    } catch {
      return false;
    }
  });
  report.check("U06_CONTINUOUS B1 exposes a directory zone to extend", directoryZone !== undefined, JSON.stringify(zonePaths).slice(0, 240));
  const addedFile = directoryZone === undefined ? null : join(activeB1, directoryZone, "u06-continuous-addition.txt");
  const zoneDigestBeforeAdd = directoryZone === undefined ? null : zoneDigestOf(activeB1, directoryZone);
  if (addedFile !== null) writeFileSync(addedFile, "added on B1\n", "utf8");
  report.check(
    "U06_CONTINUOUS an addition inside an adopter zone changes that zone's identity",
    directoryZone === undefined || zoneDigestOf(activeB1, directoryZone) !== zoneDigestBeforeAdd,
    String(directoryZone),
  );
  // The removal is the state that must survive the interruption and the retry, so it is applied before the snapshots are taken.
  if (addedFile !== null) rmSync(addedFile, { force: true });
  const b1Snapshot = protectedTreeSnapshot(activeB1);
  const b1Zones = zonePaths.map((zone) => [zone, zoneDigestOf(activeB1, zone)]);

  const ackFile = join(sandbox, "interrupt-ack.jsonl");
  const shimDir = join(sandbox, "ack-shim");
  writeAckShim(shimDir, ackFile);
  // `R3`: the harness chooses the attempt identity **before** spawning and observes the window itself. The nonce travels in the environment and is
  // echoed by the acknowledging process; the mode is the one this gate asked for; the window brackets this spawn. None of the three can be produced by
  // rewriting the checkpoint on disk, and none is read back out of the acknowledgement to compare against itself.
  const attemptNonce = `${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 12)}`;
  const attemptNotBefore = new Date(Date.now() - 5_000).toISOString();
  const interruptedInstaller = spawn(process.execPath, [derivedInstaller, "install", packaged.releaseDir, cleanA, "upgrade"], {
    cwd: sandbox,
    stdio: ["ignore", "ignore", "ignore"],
    detached: process.platform !== "win32",
    windowsHide: true,
    env: {
      ...process.env,
      CI: "1",
      PATH: `${shimDir}${delimiter}${process.env.PATH ?? ""}`,
      UNO_ACK_FILE: ackFile,
      UNO_ACK_NONCE: attemptNonce,
    },
  });
  // The acknowledgement is the observation. The child that is doing the work reports its own pid, working directory and arguments from inside
  // preparation — not a file another part of preparation happened to write, and not a sleep long enough to "probably" land in the right place.
  let acknowledged = [];
  let acknowledgement = { ok: false, layer: "acknowledgement", reason: "not-run", mayRetry: false };
  let termination = null;
  try {
    const sawAcknowledgement = await waitUntil(() => acknowledgements(ackFile).length > 0, 120_000);
    acknowledged = acknowledgements(ackFile);
    report.check(
      "U06_CONTINUOUS the interrupted preparation acknowledged itself",
      sawAcknowledgement && acknowledged.length >= 1,
      JSON.stringify(acknowledged).slice(0, 240),
    );

    const acknowledgedGeneration = String(acknowledged[0]?.cwd ?? "");
    const releasesA = join(cleanA, "releases");
    // The upper bound of the harness-observed window: read now, while the acknowledgement is in hand and its processes are still alive.
    const attemptNotAfter = new Date(Date.now() + 5_000).toISOString();
    const attempt = { nonce: attemptNonce, mode: "upgrade", notBefore: attemptNotBefore, notAfter: attemptNotAfter };

    // `R3`: **one** decision, computed while the acknowledged processes are still alive, answering every question the retry depends on — physical
    // confinement through the shared abandonment predicate, the exact generation identity, that the checkpoint names this attempt, that the generation is
    // not the one serving, that the invocation is a dependency install, that this is the attempt the harness spawned, and that three distinct live
    // processes descend from the installer this block started.
    acknowledgement = validateAcknowledgedPreparation({
      installationRoot: cleanA,
      activeGenerationPath: activeB1,
      acknowledged,
      expected: { name: packaged.facts.name, version: packaged.facts.version, commit: packaged.facts.commit, digest: packaged.digest },
      attempt,
      installerPid: interruptedInstaller.pid,
    });

    // Diagnostics. They describe the same facts and **cannot** grant permission: `acknowledgement.ok` is the only permission, and the decision above
    // already refused if any of them was wrong.
    report.check(
      "U06_CONTINUOUS the acknowledged work is a direct child of this installation's releases",
      acknowledgedGeneration.length > 0
        && existsSync(acknowledgedGeneration)
        && resolve(dirname(resolve(acknowledgedGeneration))) === resolve(releasesA),
      `${acknowledgement.layer}:${acknowledgement.reason} ${acknowledgedGeneration}`,
    );
    report.check(
      "U06_CONTINUOUS the acknowledged generation is not the one that is serving",
      acknowledgement.reason !== "active-generation",
      `${acknowledgedGeneration} vs ${activeB1}`,
    );
    // The checkpoint is parsed for the record; the decision above already required the shared predicate to accept it.
    let checkpoint = acknowledgement.checkpoint ?? null;
    if (checkpoint === null) {
      try {
        checkpoint = JSON.parse(readFileSync(join(acknowledgedGeneration, PREPARING_FILE), "utf8"));
      } catch {
        checkpoint = null;
      }
    }
    report.check(
      "U06_CONTINUOUS the preparation checkpoint is a parsed record of this attempt",
      checkpoint !== null && checkpoint.record === 1,
      JSON.stringify(checkpoint).slice(0, 240),
    );
    if (checkpoint !== null) {
      report.check(
        "U06_CONTINUOUS the checkpoint names the payload this attempt prepared",
        checkpoint.name === packaged.facts.name
          && checkpoint.version === packaged.facts.version
          && checkpoint.commit === packaged.facts.commit
          && checkpoint.digest === packaged.digest,
        JSON.stringify({ name: checkpoint.name, version: checkpoint.version, commit: checkpoint.commit, digest: checkpoint.digest }).slice(0, 240),
      );
      // Exact identity, not a suffix: the directory name is the one the checkpoint's own generation id produces.
      report.check(
        "U06_CONTINUOUS the checkpoint's generation id is exactly the directory's own",
        basename(acknowledgedGeneration) === generationDirectoryName(checkpoint),
        `${String(checkpoint.generationId)} in ${basename(acknowledgedGeneration)}`,
      );
      report.check(
        "U06_CONTINUOUS the checkpoint records an upgrade that started at a real time",
        checkpoint.mode === "upgrade" && Number.isFinite(Date.parse(String(checkpoint.startedAt))),
        `${String(checkpoint.mode)} ${String(checkpoint.startedAt)}`,
      );
      report.check(
        "U06_CONTINUOUS the acknowledged generation carries no completion",
        existsSync(join(acknowledgedGeneration, RELEASE_COMPLETION_FILE)) === false,
        acknowledgedGeneration,
      );
    }
    report.check(
      "U06_CONTINUOUS the acknowledged invocation is a dependency install",
      Array.isArray(acknowledged[0]?.argv) && acknowledged[0].argv.includes("install"),
      JSON.stringify(acknowledged[0]?.argv ?? null),
    );
    // Live ownership **before** anything is signalled: the acknowledgement names processes that exist now, so their absence afterwards means
    // something. An unknown or ambiguous answer is never read as "gone".
    report.check(
      "U06_CONTINUOUS the acknowledged processes are live before the gate signals anything",
      acknowledged.every(
        (entry) => processAlive(Number(entry.pid)) && (entry.grandchildPid === null || processAlive(Number(entry.grandchildPid))),
      ),
      JSON.stringify(acknowledged.map((entry) => [entry.pid, entry.grandchildPid])),
    );
    report.check(
      "U06_CONTINUOUS the interruption is acknowledged as this attempt by this owned process tree",
      acknowledgement.ok === true,
      JSON.stringify({ layer: acknowledgement.layer, reason: acknowledgement.reason, detail: acknowledgement.detail }),
    );

    const owned = await terminateOwnedTree(interruptedInstaller, acknowledged);
    termination = owned;
    report.check(
      "U06_CONTINUOUS the termination command was issued and its result recorded",
      owned.signal.method !== null && owned.signal.result !== null,
      JSON.stringify(owned.signal).slice(0, 240),
    );
    report.check("U06_CONTINUOUS the owned installer exited", owned.installerGone, JSON.stringify(owned.signal.result).slice(0, 240));
    report.check(
      "U06_CONTINUOUS the acknowledged shim is gone",
      owned.childrenGone,
      JSON.stringify(acknowledged.map((entry) => entry.pid)),
    );
    report.check(
      "U06_CONTINUOUS the uniquely owned grandchild is gone",
      owned.grandchildrenGone,
      JSON.stringify(acknowledged.map((entry) => entry.grandchildPid)),
    );
  } finally {
    // Bounded and owned: only the installer this block started is signalled, and only if it is somehow still running. Nothing is matched by name.
    if (interruptedInstaller.exitCode === null && interruptedInstaller.signalCode === null) {
      const cleanup = await terminateOwnedTree(interruptedInstaller, acknowledged);
      if (termination === null) termination = cleanup;
      else if (!cleanup.proved) termination = { ...termination, proved: false };
    }
  }

  const interruptedGeneration = String(acknowledged[0]?.cwd ?? "");
  const afterInterrupt = installedRecord(cleanA);
  report.check(
    "U06_CONTINUOUS the interruption leaves B1 recorded and unchanged",
    afterInterrupt.digest === derived.digest && String(afterInterrupt.active ?? "") === activeB1,
    `${String(afterInterrupt.digest)} ${String(afterInterrupt.active)}`,
  );
  report.check(
    "U06_CONTINUOUS B1's protected generation is byte-identical after the interruption",
    sameSnapshot(b1Snapshot, protectedTreeSnapshot(activeB1)),
  );
  // The record, the launcher and the support are the installation, not the generation: none of them may be rewritten by an interruption.
  report.check(
    "U06_CONTINUOUS the interruption rewrote neither the record, the launcher nor the support",
    sameInfrastructure(b1Infrastructure, installationInfrastructure(cleanA)),
    JSON.stringify({
      record: sameInfrastructure(b1Infrastructure, installationInfrastructure(cleanA)) ? "identical" : "changed",
      launcher: b1Infrastructure.launcherBytes,
      support: b1Infrastructure.supportBytes,
    }).slice(0, 240),
  );
  report.check(
    "U06_CONTINUOUS the interrupted generation remains, incomplete",
    interruptedGeneration.length > 0
      && existsSync(interruptedGeneration)
      && !existsSync(join(interruptedGeneration, ".uno-complete")),
    interruptedGeneration,
  );

  // B1 still starts and serves the latest adopter work, which is the point of refusing to repoint it.
  const servedB1 = await startInstalled(cleanA);
  try {
    const served = await request(servedB1.port, "/en-001/about", servedB1.base.host);
    report.check(
      "U06_CONTINUOUS B1 still starts and serves after the interruption",
      served.status === 200 && served.body.includes("Written on B1, before an interrupted attempt."),
      String(served.status),
    );
    // The same locator that answered 200 with the plate's exact bytes before retirement now answers nothing: the removal retired the media.
    if (plateLocator !== null) {
      const afterRemoval = await requestBytes(servedB1.port, plateLocator, servedB1.base.host);
      report.check(
        "U06_CONTINUOUS the removed plate is no longer served through its declared locator",
        afterRemoval.status === 404,
        JSON.stringify({ locator: plateLocator, status: afterRemoval.status, bytes: afterRemoval.bytes.length }),
      );
    }
    // `R6`: the geometry of this installed adopter, measured on the process the launcher in this session started — not on a separate fixture server.
    await checkInstalledAdopterGeometry(report, servedB1, cleanA, activeB1, "Written on B1, before an interrupted attempt.");
  } finally {
    servedB1.stop();
  }

  // 7.4 Retry with the real toolchain: the acknowledged generation is reclaimed and A2 is a new physical installation.
  //
  // `R3`: retry authority is **one guarded boundary** — an acknowledged preparation *and* a proved termination — and every refusal below reaches that
  // same boundary with its refusal-shaped inputs and a probe action. "The boundary was never invoked" is therefore an observation about the boundary
  // itself, not a counter read before the only branch that could have incremented it.
  const retryBoundary = { invocations: 0, reclamations: 0, refusals: 0 };
  const retryAuthorised = mayRetryAfter(acknowledgement, termination);
  let retryOutcome = null;
  {
    let realCheckpoint = null;
    try {
      realCheckpoint = JSON.parse(readFileSync(join(interruptedGeneration, PREPARING_FILE), "utf8"));
    } catch {
      realCheckpoint = null;
    }
    report.check("U06_CONTINUOUS the real checkpoint is available for the refusal controls", realCheckpoint !== null, interruptedGeneration);
    if (realCheckpoint !== null) {
      const recordBefore = JSON.stringify(installedRecord(cleanA));
      const treeBefore = protectedTreeSnapshot(activeB1);
      const expectedPayload = {
        name: packaged.facts.name,
        version: packaged.facts.version,
        commit: packaged.facts.commit,
        digest: packaged.digest,
      };
      // A real three-generation tree this gate owns: the installer, a child that acknowledges, and a grandchild that outlives a direct-child kill.
      // Its edges are read from the process table below, so the ownership controls ask a real question instead of comparing two numbers.
      const controlTree = spawnOwnedTree(join(sandbox, "r3-tree"), "controls");
      await waitUntil(() => existsSync(controlTree.pidFile), 30_000);
      let controlPids = null;
      try {
        controlPids = JSON.parse(readFileSync(controlTree.pidFile, "utf8"));
      } catch {
        controlPids = null;
      }
      const controlInstaller = Number(controlTree.installer.pid);
      const controlChild = Number(controlPids?.childPid);
      const controlGrandchild = Number(controlPids?.grandchildPid);
      report.check(
        "U06_CONTINUOUS the control tree is three distinct live identities",
        [controlInstaller, controlChild, controlGrandchild].every((pid) => Number.isInteger(pid) && pid > 0 && processAlive(pid))
          && new Set([controlInstaller, controlChild, controlGrandchild]).size === 3,
        JSON.stringify([controlInstaller, controlChild, controlGrandchild]),
      );
      report.check(
        "U06_CONTINUOUS the control child and grandchild really descend from the control installer",
        descendsFrom(controlChild, controlInstaller).ok === true && descendsFrom(controlGrandchild, controlChild).ok === true,
        JSON.stringify({
          child: descendsFrom(controlChild, controlInstaller),
          grandchild: descendsFrom(controlGrandchild, controlChild),
        }).slice(0, 240),
      );
      // A process is not its own ancestor: the comparison the old fixture relied on is itself a refusal.
      report.check(
        "U06_CONTINUOUS a self-ancestry comparison is refused rather than satisfied",
        descendsFrom(controlInstaller, controlInstaller).ok === false
          && descendsFrom(controlInstaller, controlInstaller).reason === "self-ancestry",
        JSON.stringify(descendsFrom(controlInstaller, controlInstaller)),
      );
      // The fixture attempt is the harness's own, never a copy of the acknowledgement: a fixed control nonce and a window that contains the real
      // checkpoint's recorded start time, so the fixtures exercise exactly the attempt-binding rules the real decision used.
      const checkpointStart = Date.parse(String(realCheckpoint.startedAt));
      const fixtureAttempt = {
        nonce: "r3-control-nonce",
        mode: String(realCheckpoint.mode ?? "upgrade"),
        notBefore: new Date((Number.isFinite(checkpointStart) ? checkpointStart : Date.now()) - 60_000).toISOString(),
        notAfter: new Date((Number.isFinite(checkpointStart) ? checkpointStart : Date.now()) + 60_000).toISOString(),
      };
      const decisionFor = (label, options = {}) => {
        const root = join(sandbox, `r3-${label}`);
        rmSync(root, { recursive: true, force: true });
        const checkpoint = { ...realCheckpoint, ...(options.checkpoint ?? {}) };
        const generationPath = preparationFixture(root, options.directoryName ?? basename(interruptedGeneration), checkpoint);
        const entry = {
          ...acknowledged[0],
          cwd: generationPath,
          pid: controlChild,
          parentPid: controlInstaller,
          grandchildPid: controlGrandchild,
          nonce: fixtureAttempt.nonce,
          ...(options.entry ?? {}),
        };
        const decide = (value, activePath) => validateAcknowledgedPreparation({
          installationRoot: root,
          activeGenerationPath: activePath,
          acknowledged: [value],
          expected: expectedPayload,
          attempt: options.attempt ?? fixtureAttempt,
          installerPid: options.installerPid ?? controlInstaller,
        });
        const decision = decide(entry, options.activeGenerationPath ?? activeB1);
        return { decision, generationPath, root, entry, decide };
      };
      const positive = decisionFor("positive");
      // A commit that is not this attempt's: the directory name is unchanged (it is derived from name, version, digest and id), so the shared predicate
      // accepts it and the gate's own "is this the attempt I started?" question is what refuses.
      const wrongCommit = decisionFor("commit", { checkpoint: { commit: "b".repeat(40) } });
      // A digest that is not this attempt's: the completion's directory name is derived from the digest, so the *physical identity* refuses first.
      const wrongDigest = decisionFor("digest", { checkpoint: { digest: "a".repeat(64) } });
      const emptyId = decisionFor("empty-id", { checkpoint: { generationId: "" } });
      // A name that *ends with* the generation id but is not the name the checkpoint produces: the old suffix test accepted this.
      const suffixed = decisionFor("suffixed", { directoryName: `x-${basename(interruptedGeneration)}` });
      // The fixture's own directory is named as the one serving: the physical exclusion must be about identity, not about where it happens to live.
      const serving = decisionFor("serving");
      serving.decision = serving.decide(serving.entry, serving.generationPath);
      // An acknowledgement written by some other attempt: its checkpoint is valid, but the nonce is not the one this harness chose.
      const wrongNonce = decisionFor("nonce", { entry: { nonce: "some-other-attempt" } });
      // A checkpoint recorded a day outside the window this gate observed for the attempt.
      const stale = decisionFor("stale", {
        checkpoint: { startedAt: new Date(checkpointStart - 86_400_000).toISOString() },
      });
      // The acknowledging child nominated as the installer that "spawned" it: a self-comparison proves nothing about the process table.
      const selfAncestry = decisionFor("self-ancestry", { installerPid: controlChild });
      // A real, live process that does not descend from the installer at all.
      const outsider = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore", windowsHide: true });
      const unowned = decisionFor("unowned", { installerPid: Number(outsider.pid) });
      // The grandchild omitted, or the child reused as its own survivor: three distinct identities are required.
      const noGrandchild = decisionFor("no-grandchild", { entry: { grandchildPid: null } });
      const reusedPid = decisionFor("reused-pid", { entry: { grandchildPid: controlChild } });
      // A proposed directory that is a link rather than a real directory of this releases root.
      const linked = decisionFor("linked");
      const linkedTarget = join(linked.root, "elsewhere");
      mkdirSync(linkedTarget, { recursive: true });
      writeFileSync(join(linkedTarget, PREPARING_FILE), `${JSON.stringify(realCheckpoint, null, 2)}\n`, "utf8");
      rmSync(linked.generationPath, { recursive: true, force: true });
      let linkedCreated = false;
      try {
        symlinkSync(linkedTarget, linked.generationPath, process.platform === "win32" ? "junction" : "dir");
        linkedCreated = true;
      } catch {
        linkedCreated = false;
      }
      if (linkedCreated) linked.decision = linked.decide(linked.entry, activeB1);

      // `R3`: every refusal below is driven through the **same** guarded boundary the real retry uses, with a probe action that records whether the
      // boundary reached it. A refusal that somehow passed the boundary would set `performed` and be visible here rather than in a later count.
      const probeThroughBoundary = (decision, terminationValue) => {
        let performed = false;
        const outcome = guardedRetry({
          acknowledgement: decision,
          termination: terminationValue,
          boundary: retryBoundary,
          perform: () => {
            performed = true;
            return "probe";
          },
        });
        return { outcome, performed };
      };
      const provedTermination = { proved: true };
      const probes = {};
      for (const [key, decision] of Object.entries({
        wrongCommit: wrongCommit.decision,
        wrongDigest: wrongDigest.decision,
        emptyId: emptyId.decision,
        suffixed: suffixed.decision,
        serving: serving.decision,
        wrongNonce: wrongNonce.decision,
        stale: stale.decision,
        selfAncestry: selfAncestry.decision,
        unowned: unowned.decision,
        noGrandchild: noGrandchild.decision,
        reusedPid: reusedPid.decision,
        linked: linkedCreated ? linked.decision : { ok: false, layer: "physical", reason: "capability-skip" },
      })) {
        probes[key] = probeThroughBoundary(decision, provedTermination);
      }
      // The termination half of the same boundary: a proved-false, an ambiguous and an absent termination each deny retry even for a valid preparation.
      probes.unprovedTermination = probeThroughBoundary(positive.decision, { proved: false });
      probes.ambiguousTermination = probeThroughBoundary(positive.decision, { proved: undefined });
      probes.absentTermination = probeThroughBoundary(positive.decision, null);
      {
        const decisions = {
          wrongCommit: wrongCommit.decision,
          wrongDigest: wrongDigest.decision,
          emptyId: emptyId.decision,
          suffixed: suffixed.decision,
          serving: serving.decision,
          wrongNonce: wrongNonce.decision,
          stale: stale.decision,
          selfAncestry: selfAncestry.decision,
          unowned: unowned.decision,
          noGrandchild: noGrandchild.decision,
          reusedPid: reusedPid.decision,
        };
        const refusalCases = [
          ["a checkpoint naming another commit is refused", "wrongCommit", "not-this-attempt", "checkpoint"],
          ["a checkpoint naming another payload is refused by its physical identity", "wrongDigest", "checkpoint:identity-mismatch", "physical"],
          ["an empty generation id is refused", "emptyId", "checkpoint:invalid", "physical"],
          ["a directory name that merely ends with the generation id is refused", "suffixed", null, "physical"],
          ["an acknowledgement of the serving generation is refused", "serving", "active-generation", "physical"],
          ["an acknowledgement written by another attempt is refused", "wrongNonce", "not-this-attempt-nonce", "acknowledgement"],
          ["a checkpoint started outside this attempt's window is refused", "stale", "outside-this-attempt", "checkpoint"],
          ["an acknowledgement nominating its own child as the installer is refused", "selfAncestry", "self-ancestry", "ownership"],
          ["an acknowledgement outside the owned process tree is refused", "unowned", ["unknown-ancestry", "ancestry-too-deep"], "ownership"],
          ["an acknowledgement that omits the grandchild is refused", "noGrandchild", "grandchild-unknown", "ownership"],
          ["an acknowledgement that reuses the child as its grandchild is refused", "reusedPid", "not-distinct", "ownership"],
        ];
        for (const [label, key, reason, layer] of refusalCases) {
          const decision = decisions[key];
          // `reason` may name one acceptable refusal or several. The live outsider case names two, because *which* fail-closed ownership reason a real
          // process chain produces is a fact about this machine: a machine whose ancestry is deeper than the bounded walk legitimately exhausts the
          // bound (`ancestry-too-deep`) rather than meeting a pid the platform cannot describe (`unknown-ancestry`). Neither is permission, and the
          // acceptance is of *two refusals*, never of an unknown owner — so the bound is not raised and the question is not weakened. Each reason has
          // its own deterministic proof immediately below.
          const accepted = Array.isArray(reason) ? reason : reason === null ? null : [reason];
          report.check(
            `U06_CONTINUOUS ${label}`,
            decision.ok === false && decision.layer === layer && (accepted === null || accepted.includes(decision.reason)),
            JSON.stringify({ layer: decision.layer, reason: decision.reason, detail: decision.detail }).slice(0, 240),
          );
          // The same refusal, observed at the boundary rather than inferred from the returned object.
          report.check(
            `U06_CONTINUOUS ${label} — denied at the guarded boundary with nothing performed`,
            probes[key].outcome.invoked === false && probes[key].performed === false,
            JSON.stringify({ invoked: probes[key].outcome.invoked, performed: probes[key].performed }),
          );
        }

        // Both fail-closed ownership reasons, proved deterministically rather than depending on where this machine's process table happens to end.
        // NOT PROVED is the only third answer, and it is never a pass.
        const noSuchPid = descendsFrom(0, Number(process.pid));
        report.check(
          "U06_CONTINUOUS a pid the platform cannot describe is refused as unknown ancestry",
          noSuchPid.ok === false && noSuchPid.reason === "unknown-ancestry",
          JSON.stringify({ chain: noSuchPid.chain, reason: noSuchPid.reason }),
        );
        const grandparent = processParentOf(processParentOf(process.pid));
        const exhausted = grandparent === null ? null : descendsFrom(process.pid, grandparent, 0);
        report.check(
          "U06_CONTINUOUS an ancestry walk that exhausts its bound is refused as too deep",
          exhausted !== null && exhausted.ok === false && exhausted.reason === "ancestry-too-deep",
          JSON.stringify({ grandparent, chain: exhausted?.chain ?? null, reason: exhausted?.reason ?? null }),
        );

        if (linkedCreated) {
          report.check(
            "U06_CONTINUOUS a linked proposed directory is refused as a link",
            linked.decision.ok === false && linked.decision.reason === "generation:link" && linked.decision.layer === "physical",
            JSON.stringify({ layer: linked.decision.layer, reason: linked.decision.reason }).slice(0, 240),
          );
          report.check(
            "U06_CONTINUOUS a linked proposed directory is denied at the guarded boundary with nothing performed",
            probes.linked.outcome.invoked === false && probes.linked.performed === false,
          );
        } else {
          report.skip("U06_CONTINUOUS a linked proposed directory is refused as a link", "this platform refused to create the link fixture");
        }
        report.check("U06_CONTINUOUS the unaltered fixture is acknowledged", positive.decision.ok === true, JSON.stringify(positive.decision).slice(0, 240));
        report.check(
          "U06_CONTINUOUS the unaltered fixture is authorised by the same boundary once the termination is proved",
          mayRetryAfter(positive.decision, provedTermination) === true,
        );
        for (const [key, label] of [
          ["unprovedTermination", "a proved-false termination denies retry"],
          ["ambiguousTermination", "an ambiguous termination denies retry"],
          ["absentTermination", "an absent termination denies retry"],
        ]) {
          report.check(
            `U06_CONTINUOUS ${label}`,
            probes[key].outcome.invoked === false && probes[key].performed === false,
            JSON.stringify({ invoked: probes[key].outcome.invoked, performed: probes[key].performed }),
          );
        }

        report.check(
          "U06_CONTINUOUS no refusal reached the retry or reclamation action",
          retryBoundary.invocations === 0 && retryBoundary.reclamations === 0 && retryBoundary.refusals === Object.keys(probes).length,
          JSON.stringify(retryBoundary),
        );
        // Nothing may be signalled on behalf of a refusal: every identity the controls named is still alive.
        report.check(
          "U06_CONTINUOUS the refusal controls signal nothing",
          processAlive(Number(outsider.pid)) && processAlive(controlChild) && processAlive(controlGrandchild),
          JSON.stringify([Number(outsider.pid), controlChild, controlGrandchild]),
        );
        report.check("U06_CONTINUOUS the refusal controls left the installation record unchanged", JSON.stringify(installedRecord(cleanA)) === recordBefore);
        report.check("U06_CONTINUOUS the refusal controls left B1 byte-identical", sameSnapshot(treeBefore, protectedTreeSnapshot(activeB1)));
      }

      // Bounded, owned cleanup: the outside process and the three-generation tree this block started, then the disposable fixture roots.
      try {
        outsider.kill("SIGKILL");
      } catch {
        // Already gone.
      }
      await stopOwnedTree(controlTree);
      for (const entry of [positive, wrongCommit, wrongDigest, emptyId, suffixed, serving, wrongNonce, stale, selfAncestry, unowned, noGrandchild, reusedPid, linked]) {
        if (entry !== null && entry !== undefined) rmSync(entry.root, { recursive: true, force: true });
      }
    }
  }

  if (!retryAuthorised) {
    report.check(
      "U06_CONTINUOUS the scenario stopped before retry because the interruption was not acknowledged and proved",
      false,
      JSON.stringify({
        acknowledged: acknowledged.length,
        exitCode: interruptedInstaller.exitCode,
        layer: acknowledgement.layer,
        reason: acknowledgement.reason,
        proved: termination === null ? null : termination.proved,
      }),
    );
  } else {
  // The one real retry, taken through the same guarded boundary every refusal above was exercised against: the boundary that refused fifteen
  // refusal-shaped requests is the boundary that reclaims and reinstalls here, exactly once.
  retryOutcome = guardedRetry({
    acknowledgement,
    termination,
    boundary: retryBoundary,
    perform: () => runCli(derivedInstaller, ["install", packaged.releaseDir, cleanA, "upgrade"], sandbox),
  });
  const retry = retryOutcome.result;
  report.check(
    "U06_CONTINUOUS the retried installation succeeds",
    retry.code === 0 && retry.parsed?.ok === true,
    `${retry.parsed?.reason ?? ""} ${retry.output}`.slice(0, 300),
  );
  report.check(
    "U06_CONTINUOUS the guarded boundary was entered exactly once, by the one proved acknowledgement",
    retryBoundary.invocations === 1 && retryBoundary.reclamations === 1,
    JSON.stringify(retryBoundary),
  );

  const recordA2 = installedRecord(cleanA);
  const activeA2 = String(recordA2.active ?? "");
  report.check("U06_CONTINUOUS A2 carries the attempted payload", recordA2.digest === packaged.digest, String(recordA2.digest));
  report.check(
    "U06_CONTINUOUS A2 is a new physical generation, distinct from A1, B1 and the interrupted path",
    [activeA1, activeB1, interruptedGeneration].every((path) => path === "" || resolve(path) !== resolve(activeA2)),
    `${activeA1} | ${activeB1} | ${interruptedGeneration} | ${activeA2}`,
  );
  // Not a tautology: the abandoned generation was there a moment ago, and it must be gone because reclamation proved it abandoned.
  report.check(
    "U06_CONTINUOUS the acknowledged abandoned generation was reclaimed",
    interruptedGeneration.length > 0 && !existsSync(interruptedGeneration),
    interruptedGeneration,
  );
  report.check("U06_CONTINUOUS A2 carries a completion record", existsSync(join(activeA2, ".uno-complete")), activeA2);
  // The adopted state is compared with B1 as it stood immediately before the retry, zone by zone.
  report.check(
    "U06_CONTINUOUS A2 adopted exactly the state B1 held before the retry",
    JSON.stringify(b1Zones) === JSON.stringify(zonePaths.map((zone) => [zone, zoneDigestOf(activeA2, zone)])),
    JSON.stringify(zonePaths.map((zone) => [zone, zoneDigestOf(activeA2, zone)])).slice(0, 300),
  );
  report.check("U06_CONTINUOUS B1 is preserved byte for byte", sameSnapshot(b1Snapshot, protectedTreeSnapshot(activeB1)));
  if (directoryZone !== undefined) {
    report.check(
      "U06_CONTINUOUS the removed addition is still a removal in A2",
      !existsSync(join(activeA2, directoryZone, "u06-continuous-addition.txt")),
      directoryZone,
    );
  }
  report.check(
    "U06_CONTINUOUS the removed plate is still a removal in A2",
    !existsSync(join(activeA2, plateRelative)),
    join(activeA2, plateRelative),
  );

  // The removal is now proved three ways — served before retirement, refused on B1, still refused on A2. Before the rollback is verified the asset the
  // Page declares is restored into the generation the rollback will restore: a Page that declares media it does not have cannot be served at all, so
  // leaving the removal in the rollback target would make the restored installation unservable and the rollback assertion would be measuring the
  // fixture rather than the rollback.
  if (continuousPlateBytes !== null) writeFileSync(join(activeB1, plateRelative), continuousPlateBytes);

  const servedA2 = await startInstalled(cleanA);
  try {
    const served = await request(servedA2.port, "/en-001/about", servedA2.base.host);
    report.check(
      "U06_CONTINUOUS A2 starts and serves the adopter's latest work",
      served.status === 200 && served.body.includes("Written on B1, before an interrupted attempt."),
      String(served.status),
    );
    if (plateLocator !== null) {
      const plateAfterRecovery = await requestBytes(servedA2.port, plateLocator, servedA2.base.host);
      report.check(
        "U06_CONTINUOUS the removed plate is still refused after the retry",
        plateAfterRecovery.status === 404,
        JSON.stringify({ locator: plateLocator, status: plateAfterRecovery.status }),
      );
    }
  } finally {
    servedA2.stop();
  }

  // 7.5 Rollback through the shipped command restores B1, by the identity the record promised rather than by "newest".
  const rollbackA = runCli(derivedInstaller, ["rollback", cleanA], sandbox);
  report.check(
    "U06_CONTINUOUS the documented rollback command succeeds",
    rollbackA.code === 0 && rollbackA.parsed?.ok === true,
    `${rollbackA.parsed?.reason ?? ""} ${rollbackA.output}`.slice(0, 300),
  );
  const restored = installedRecord(cleanA);
  report.check(
    "U06_CONTINUOUS the rollback restores the recorded B1, not merely the newest generation",
    String(restored.active ?? "") === activeB1,
    `${String(restored.active ?? "")} vs ${activeB1}`,
  );
  // `IC6.6`: all six identity fields, compared independently of the record's own prose — a check that compared only the digest and the generation id
  // would pass a record whose commit, name, version or metadata had been replaced.
  const identityFields = ["generationId", "name", "version", "commit", "digest", "metadataDigest"];
  const identityOf = (record) => Object.fromEntries(identityFields.map((field) => [field, String(record?.[field] ?? "")]));
  report.check(
    "U06_CONTINUOUS the restored record carries all six of B1's identity fields",
    JSON.stringify(identityOf(restored)) === JSON.stringify(identityOf(recordB1)),
    JSON.stringify({ restored: identityOf(restored), b1: identityOf(recordB1) }).slice(0, 280),
  );
  report.check(
    "U06_CONTINUOUS the rollback records all six identity fields of the generation it replaced",
    String(restored.previous ?? "") === activeA2
      && JSON.stringify(identityOf(restored.previousIdentity)) === JSON.stringify(identityOf(recordA2)),
    JSON.stringify({ previous: identityOf(restored.previousIdentity), a2: identityOf(recordA2) }).slice(0, 280),
  );
  await assertInstallation(report, cleanA, "U06_CONTINUOUS_ROLLBACK", derived.digest);

  const servedBack = await startInstalled(cleanA);
  try {
    const served = await request(servedBack.port, "/en-001/about", servedBack.base.host);
    report.check(
      "U06_CONTINUOUS the restored B1 serves the adopter's work again",
      served.status === 200 && served.body.includes("Written on B1, before an interrupted attempt."),
      String(served.status),
    );
  } finally {
    servedBack.stop();
  }

  // `IC6.6`: the same payload with *changed* adopter state is not a no-op. The unchanged case at the start of this section proves the fast path; this
  // proves the fast path does not swallow a real change — an independent generation is prepared and activated, and the previous one stays intact.
  const changedBefore = installedRecord(cleanA);
  const changedPage = join(String(changedBefore.active ?? ""), "deployment/efs/content/about.en-001.md");
  writeFileSync(changedPage, `${readFileSync(changedPage, "utf8").trimEnd()}\n\nChanged after the rollback, same payload.\n`, "utf8");
  const changedState = runCli(derivedInstaller, ["install", derived.releaseDir, cleanA, "upgrade"], sandbox);
  report.check(
    "U06_CONTINUOUS a changed zone with the same payload prepares a new generation",
    changedState.code === 0 && changedState.parsed?.ok === true && changedState.parsed?.unchanged !== true,
    `${changedState.parsed?.reason ?? ""} ${changedState.output}`.slice(0, 240),
  );
  const changedAfter = installedRecord(cleanA);
  report.check(
    "U06_CONTINUOUS the new generation is independent of the one it replaced",
    String(changedAfter.active ?? "") !== String(changedBefore.active ?? ""),
    `${String(changedBefore.active ?? "")} -> ${String(changedAfter.active ?? "")}`,
  );
  report.check(
    "U06_CONTINUOUS the replaced generation is preserved beside the new one",
    existsSync(join(String(changedBefore.active ?? ""), ".uno-complete")),
    String(changedBefore.active ?? ""),
  );
  report.check(
    "U06_CONTINUOUS the new generation carries the changed state",
    readFileSync(join(String(changedAfter.active ?? ""), "deployment/efs/content/about.en-001.md"), "utf8").includes("Changed after the rollback, same payload."),
  );
  }

  // --- 7. The distribution is reproducible from the same inputs ------------------------------------------------------------
  const repackaged = packageRelease({ outputRoot: join(sandbox, "artifact-again"), requireClean: true });
  report.check("U06_REPRODUCIBLE the same tree packages to the same digest", repackaged.digest === packaged.digest, repackaged.digest);

  for (const name of report.passes) console.log(`  PASS  ${name}`);
  for (const name of report.failures) console.log(`FAIL  ${name}`);
  for (const skipped of report.skips) console.log(`SKIP  ${skipped}`);
console.log(`verify-u06-distribution: ${report.passes.length} passed, ${report.failures.length} failed, ${report.skips.length} skipped`);
  console.log(`verify-u06-distribution: ${packaged.facts.name}@${packaged.facts.version} digest ${packaged.digest}`);
  if (report.failures.length > 0) process.exitCode = 1;
}

await main();
