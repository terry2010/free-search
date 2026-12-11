// free-search --mcp LIVE wire e2e — spawn real bin in MCP mode, verify series trio over JSON-RPC.
// Guards the runCli wiring path (the free-search-cli regression class). Run: npm run test:e2e
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BIN = new URL("../bin/free-search.js", import.meta.url).pathname;
const TRIO = ["free_fetch", "free_search", "free_search_test"];

async function session(exchange, timeoutMs = 60000, envExtra = {}) {
  const env = { ...process.env, FS_CACHE_DIR: mkdtempSync(join(tmpdir(), "fs-e2e-climcp-")), ...envExtra };
  const child = spawn("node", [BIN, "--mcp"], { env, stdio: ["pipe", "pipe", "pipe"] });
  const pending = new Map();
  let buffer = "";
  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const msg = JSON.parse(line);
        if (msg.id !== undefined && pending.has(msg.id)) {
          pending.get(msg.id)(msg);
          pending.delete(msg.id);
        }
      } catch {}
    }
  });
  let idc = 0;
  const send = (method, params) => new Promise((resolve) => {
    const id = ++idc;
    pending.set(id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
  const timer = setTimeout(() => { child.kill(); throw new Error("wire session timeout"); }, timeoutMs);
  try { await exchange(send); } finally { clearTimeout(timer); child.kill(); }
}

const initParams = { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "e2e", version: "1.0" } };

test("e2e --mcp wire: handshake + tools/list exposes the series trio", { timeout: 30000 }, async () => {
  await session(async (send) => {
    const init = await send("initialize", initParams);
    assert.ok(init.result?.serverInfo || init.result?.capabilities, "initialize failed");
    const list = await send("tools/list", {});
    const names = (list.result?.tools ?? []).map((t) => t.name).sort();
    assert.deepEqual(names, TRIO, `--mcp wire roster wrong: ${names} — runCli wiring regression!`);
    for (const t of list.result.tools) {
      assert.equal(t._meta?.["anthropic/alwaysLoad"], true, `${t.name} missing alwaysLoad _meta — discovery regression!`);
    }
    assert.ok(typeof init.result?.instructions === "string" && init.result.instructions.length > 50, "initialize instructions missing/thin — discovery weapon regression!");
  });
});

test("e2e --mcp wire: FS_TOOL_* env renames the wire trio", { timeout: 30000 }, async () => {
  await session(async (send) => {
    await send("initialize", initParams);
    const list = await send("tools/list", {});
    const names = (list.result?.tools ?? []).map((t) => t.name).sort();
    assert.deepEqual(names, ["zz_fetch", "zz_probe", "zz_search"], `env override failed: ${names}`);
  }, 30000, { FS_TOOL_SEARCH: "zz_search", FS_TOOL_FETCH: "zz_fetch", FS_TOOL_PROBE: "zz_probe" });
});

test("e2e --mcp wire: live search over JSON-RPC returns real results", { timeout: 90000 }, async () => {
  await session(async (send) => {
    await send("initialize", initParams);
    const res = await send("tools/call", { name: TRIO[1], arguments: { query: "python latest stable release version", maxResults: 3 } });
    const text = (res.result?.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    assert.ok(!res.result?.isError, `tool error: ${text.slice(0, 150)}`);
    assert.ok(/https?:\/\//.test(text), `no URLs in wire output: ${text.slice(0, 150)}`);
    console.log(`  [e2e] --mcp wire search ${text.length} chars`);
  });
});
