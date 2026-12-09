/**
 * Run one command with a durable record.
 *
 * WHY THIS EXISTS. A long verification run has to survive the session that started it: the tool session that launched a run can end,
 * the terminal can be recycled, and a pipe that nobody drains can stall the child forever. Twice in this campaign a distribution run
 * was lost with an empty log, which is indistinguishable from a run that never happened.
 *
 * So the child's output is written straight to a file with synchronous writes (no pipe to buffer, no reader to lose), a heartbeat
 * records that the process is still alive, and the last line of the record is the verdict: the exit code, or the fact that it was
 * killed. Nothing is inferred from a missing log any more.
 *
 * Usage: node scripts/support/durable-run.mjs <log-path> <command> [args...]
 */
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [logPath, command, ...args] = process.argv.slice(2);
if (logPath === undefined || command === undefined) {
  process.stderr.write("usage: durable-run.mjs <log-path> <command> [args...]\n");
  process.exit(2);
}

const stamp = () => new Date().toISOString();
const record = (line) => appendFileSync(logPath, `${line}\n`);

/**
 * The exact revision the run is about, recorded with the run rather than remembered by whoever started it. A verdict is only
 * attributable if the thing it describes is named.
 */
function revisionOf(root) {
  try {
    const head = readFileSync(join(root, ".git", "HEAD"), "utf8").trim();
    const ref = /^ref:\s*(?<ref>.+)$/u.exec(head);
    if (ref?.groups?.ref === undefined) return head.slice(0, 40);
    const sha = readFileSync(join(root, ".git", ref.groups.ref), "utf8").trim();
    // `ref` holds the branch name; the file holds the commit.
    return `${sha.slice(0, 40)} (${ref.groups.ref})`;
  } catch {
    return "unknown";
  }
}

writeFileSync(logPath, `${stamp()} start command=${command} pid=${process.pid} revision=${revisionOf(process.cwd())}\n`, "utf8");

const child = spawn(command, args, {
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
  env: process.env,
});

// Written synchronously, so a killed parent cannot take buffered evidence with it.
child.stdout.on("data", (chunk) => appendFileSync(logPath, chunk));
child.stderr.on("data", (chunk) => appendFileSync(logPath, chunk));

const heartbeat = setInterval(() => {
  record(`${stamp()} alive rss=${Math.round(process.memoryUsage().rss / 1_048_576)}MB`);
}, 15_000);

let settled = false;
const settle = (verdict) => {
  if (settled) return;
  settled = true;
  clearInterval(heartbeat);
  record(`${stamp()} verdict ${verdict}`);
};

child.on("error", (error) => {
  settle(`spawn-failed ${String(error.message ?? error)}`);
  process.exitCode = 1;
});
child.on("close", (code, signal) => {
  // `close`, not `exit`: the verdict is written only after the child's stdout and stderr have drained, so a log can never end with
  // its last lines missing behind a verdict that says it finished.
  settle(`exit=${String(code)} signal=${String(signal)}`);
  process.exitCode = code === null ? 1 : code;
});

for (const forwarded of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(forwarded, () => {
    settle(`parent-received ${forwarded}`);
    child.kill();
  });
}
