import { spawn } from "node:child_process";
import { createServer } from "node:net";

const ROOT = import.meta.dirname;
const port = await new Promise((done) => {
  const probe = createServer();
  probe.listen(0, "127.0.0.1", () => {
    const { port: free } = probe.address();
    probe.close(() => done(free));
  });
});
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  cwd: ROOT,
  stdio: "ignore",
  env: { ...process.env, NODE_ENV: "production" },
  windowsHide: true,
});
const { chromium } = await import("playwright");
const browser = await chromium.launch({ headless: true });
try {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const probe = await fetch(`http://127.0.0.1:${port}/en-001`);
      if (probe.status === 200) break;
    } catch {
      await new Promise((done) => setTimeout(done, 500));
    }
  }
  for (const width of [320, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "light" });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/en-001`, { waitUntil: "load" });
    const info = await page.evaluate(() => {
      const link = document.querySelector(".uno-nav a");
      const rect = link?.getBoundingClientRect();
      const nav = document.querySelector(".uno-nav");
      return {
        link: rect === undefined ? null : { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
        navDisplay: nav === null ? "none" : getComputedStyle(nav).display,
        focusToken: getComputedStyle(document.documentElement).getPropertyValue("--uno-focus").trim(),
      };
    });
    let reached = false;
    for (let step = 0; step < 40 && !reached; step += 1) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate(() => {
        const el = document.activeElement;
        return el !== null && el.tagName === "A" && String(el.className ?? "").includes("") && el.closest(".uno-nav") !== null;
      });
    }
    const focused = await page.evaluate(() => {
      const el = document.activeElement;
      if (el === null) return null;
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        tag: el.tagName,
        className: String(el.className ?? ""),
        outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} offset ${style.outlineOffset}`,
        shadow: style.boxShadow,
        background: style.backgroundColor,
        rect: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
      };
    });
    console.log(width, JSON.stringify(info), "reached=" + String(reached), JSON.stringify(focused));
    await context.close();
  }
} finally {
  await browser.close().catch(() => undefined);
  child.kill();
}
