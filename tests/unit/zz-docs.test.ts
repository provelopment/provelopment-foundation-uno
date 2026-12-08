import { readFileSync, readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { readUnoPageDocument } from "../../src/core/page-document";

describe("probe", () => {
  it("reports every refused document and why", () => {
    for (const name of readdirSync("deployment/efs/content")) {
      if (!name.endsWith(".json")) continue;
      if (name === "home.en-001.json") continue;
      const raw = readFileSync(`deployment/efs/content/${name}`, "utf8");
      const outcome = readUnoPageDocument(JSON.parse(raw)) as { accepted: boolean; reason?: string };
      if (!outcome.accepted) console.log("refused", name, outcome.reason);
    }
    expect(true).toBe(true);
  });
});
