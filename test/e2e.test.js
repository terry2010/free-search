// CLI LIVE e2e — spawn real bin against live network. Run: npm run test:e2e
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BIN = new URL("../bin/free-search.js", import.meta.url).pathname;

function run(args, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const child = spawn("node", [BIN, ...args], {
      env: { ...process.env, FS_CACHE_DIR: mkdtempSync(join(tmpdir(), "fs-e2e-cli-")) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "", err = "";
    child.stdout.on("data", (c) => (out += c));
    child.stderr.on("data", (c) => (err += c));
    const timer = setTimeout(() => { child.kill(); reject(new Error(`cli timeout: ${args[0]}`)); }, timeoutMs);
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, out, err }); });
  });
}

test("e2e CLI --engines lists the engine roster", { timeout: 20000 }, async () => {
  const { out } = await run(["--engines"]);
  assert.ok(/bing/.test(out) && /ddg/.test(out), `engine roster thin: ${out.slice(0, 150)}`);
});

test("e2e CLI live search returns real results", { timeout: 90000 }, async () => {
  const { out } = await run(["python latest stable release version", "--max-results", "3"], 80000);
  assert.ok(/https?:\/\//.test(out), `no URLs in cli search output: ${out.slice(0, 200)}`);
  console.log(`  [e2e] cli search output ${out.length} chars`);
});

test("e2e CLI --fetch example.com extracts content", { timeout: 60000 }, async () => {
  const { out } = await run(["--fetch", "https://example.com"], 45000);
  assert.ok(/documentation examples|example domain/i.test(out), `fetch output wrong: ${out.slice(0, 150)}`);
  const { out: out2 } = await run(["--fetch", "https://httpbin.org/html"], 45000);
  assert.ok(/moby-?dick|herman melville/i.test(out2), `atypical-page fetch wrong: ${out2.slice(0, 150)}`);
});

test("e2e CLI --test probes engine health", { timeout: 120000 }, async () => {
  const { out } = await run(["--test", "--engine", "bing"], 60000);
  assert.ok(out.length > 10, `probe output empty: ${out.slice(0, 120)}`);
  assert.ok(/- bing: (ok|failed|skipped)/.test(out), `probe output missing engine status line: ${out.slice(0, 150)}`);
  console.log(`  [e2e] cli probe: ${out.slice(0, 100).replace(/\n/g, " ")}`);
});
