// free-search CLI + MCP server tests (offline — mock engine endpoints).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createMcpServer } from "free-search-core";

const run = promisify(execFile);
const html = (q) => `<html><head><title>${q} - Search</title></head><body><ol id="b_results"><li class="b_algo"><h2><a href="https://example.com/${q}">${q} result one</a></h2><p>${q} snippet one padding text here</p></li><li class="b_algo"><h2><a href="https://example.org/${q}-two">${q} result two</a></h2><p>${q} snippet two more padding text</p></li></ol>${"<!-- serp chrome padding -->".repeat(120)}</body></html>`;
let server, port, env;
before(async () => {
  server = http.createServer((req, res) => {
    const q = (new URL(req.url, "http://x").searchParams.get("q") ?? "opencode").replace(/\W/g, "") || "opencode";
    res.setHeader("content-type", "text/html").end(html(q));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  port = server.address().port;
  env = { ...process.env, FS_CACHE_DIR: `/tmp/fs-cli-test-${{port}}`, HTTP_PROXY: undefined, HTTPS_PROXY: undefined, http_proxy: undefined, https_proxy: undefined, ALL_PROXY: undefined, FS_ALIYUN_MCP_URL: `http://127.0.0.1:${port}/fs_aliyun_mcp_url`, FS_ANYSEARCH_URL: `http://127.0.0.1:${port}/fs_anysearch_url`, FS_BAIDU_CHAT_URL: `http://127.0.0.1:${port}/fs_baidu_chat_url`, FS_BAIDU_WEB_URL: `http://127.0.0.1:${port}/fs_baidu_web_url`, FS_BING_URL: `http://127.0.0.1:${port}/fs_bing_url`, FS_BOCHA_URL: `http://127.0.0.1:${port}/fs_bocha_url`, FS_DDG_HTML_URL: `http://127.0.0.1:${port}/fs_ddg_html_url`, FS_DDG_LITE_URL: `http://127.0.0.1:${port}/fs_ddg_lite_url`, FS_DOUBAO_SEARCH_URL: `http://127.0.0.1:${port}/fs_doubao_search_url`, FS_EXA_MCP_URL: `http://127.0.0.1:${port}/fs_exa_mcp_url`, FS_EXA_URL: `http://127.0.0.1:${port}/fs_exa_url`, FS_FIRECRAWL_URL: `http://127.0.0.1:${port}/fs_firecrawl_url`, FS_JINA_URL: `http://127.0.0.1:${port}/fs_jina_url`, FS_KEENABLE_MCP_URL: `http://127.0.0.1:${port}/fs_keenable_mcp_url`, FS_KEENABLE_URL: `http://127.0.0.1:${port}/fs_keenable_url`, FS_METASO_URL: `http://127.0.0.1:${port}/fs_metaso_url`, FS_OUTCRAWL_URL: `http://127.0.0.1:${port}/fs_outcrawl_url`, FS_PARALLEL_MCP_URL: `http://127.0.0.1:${port}/fs_parallel_mcp_url`, FS_PARALLEL_URL: `http://127.0.0.1:${port}/fs_parallel_url`, FS_SERP_BAIDU_BASE: `http://127.0.0.1:${port}/fs_serp_baidu_base`, FS_SERP_SO: `http://127.0.0.1:${port}/fs_serp_so`, FS_SERP_SOGOU_BASE: `http://127.0.0.1:${port}/fs_serp_sogou_base`, FS_SERP_TOUTIAO_BASE: `http://127.0.0.1:${port}/fs_serp_toutiao_base`, FS_SERP_WECHAT_BASE: `http://127.0.0.1:${port}/fs_serp_wechat_base`, FS_SERPBASE_URL: `http://127.0.0.1:${port}/fs_serpbase_url`, FS_SERPER_URL: `http://127.0.0.1:${port}/fs_serper_url`, FS_SERPLY_URL: `http://127.0.0.1:${port}/fs_serply_url`, FS_TAVILY_URL: `http://127.0.0.1:${port}/fs_tavily_url`, FS_TINYFISH_MCP_URL: `http://127.0.0.1:${port}/fs_tinyfish_mcp_url`, FS_TINYFISH_URL: `http://127.0.0.1:${port}/fs_tinyfish_url`, FS_YOUCOM_FREE_URL: `http://127.0.0.1:${port}/fs_youcom_free_url`, FS_YOUCOM_URL: `http://127.0.0.1:${port}/fs_youcom_url`, FS_ZHIHU_MCP_URL: `http://127.0.0.1:${port}/fs_zhihu_mcp_url`, FS_ZHIPU_URL: `http://127.0.0.1:${port}/fs_zhipu_url`}
});
after(() => server.close());

const fakeScheduler = () => ({
  status() {
    return [
      { id: "bing", usable: true, keyless: true },
      { id: "ddg", usable: false, keyless: true, cooling: true },
    ];
  },
  async testEngine(id) {
    if (id === "bing") return { engine: id, ok: true, count: 3, ms: 42 };
    return { engine: id, ok: false, error: "0 results (empty response)", ms: 7 };
  },
  async search({ query, engine }) {
    if (engine === "bad") throw new Error("boom");
    return { engine: engine ?? "bing", sources: [{ title: `${query} t`, url: "https://example.com", snippet: "sn" }] };
  },
  async searchAll() {
    return { results: [{ title: "t", url: "https://example.com", hits: 2, engines: ["bing", "exa"] }], byEngine: [{ id: "bing", ok: true, count: 1 }, { id: "ddg", ok: false, error: "x" }] };
  },
});

test("MCP initialize handshake has protocolVersion and serverInfo", async () => {
  const s = createMcpServer({ scheduler: fakeScheduler(), cfg: {}, searchToolName: "free_search" });
  const writes = [];
  await s.handle({ id: 1, method: "initialize" }, (o) => writes.push(o));
  assert.equal(writes[0].result.serverInfo.name, "free-search");
  assert.ok(writes[0].result.protocolVersion);
});

test("MCP tools/list exposes free_search with required query", async () => {
  const s = createMcpServer({ scheduler: fakeScheduler(), cfg: {}, searchToolName: "free_search" });
  const writes = [];
  await s.handle({ id: 2, method: "tools/list" }, (o) => writes.push(o));
  const tool = writes[0].result.tools[0];
  assert.equal(tool.name, "free_search");
  assert.deepEqual(tool.inputSchema.required, ["query"]);
  const probe = writes[0].result.tools[2];
  assert.equal(probe.name, "free_search_test");
  assert.ok(probe.inputSchema.properties.engine);
});

test("MCP tools/call runs search, fan-out, errors, unknown tool and method", async () => {
  const s = createMcpServer({ scheduler: fakeScheduler(), cfg: {}, searchToolName: "free_search" });
  const writes = [];
  const w = (o) => writes.push(o);
  await s.handle({ id: 3, method: "tools/call", params: { name: "free_search", arguments: { query: "q" } } }, w);
  assert.match(writes.at(-1).result.content[0].text, /example\.com/);
  await s.handle({ id: 4, method: "tools/call", params: { name: "free_search", arguments: { query: "q", engine: "all" } } }, w);
  assert.match(writes.at(-1).result.content[0].text, /Fan-out/);
  await s.handle({ id: 5, method: "tools/call", params: { name: "free_search", arguments: { query: "" } } }, w);
  assert.equal(writes.at(-1).result.isError, true);
  await s.handle({ id: 6, method: "tools/call", params: { name: "free_search", arguments: { query: "q", engine: "bad" } } }, w);
  assert.equal(writes.at(-1).result.isError, true);
  await s.handle({ id: 7, method: "tools/call", params: { name: "nope", arguments: {} } }, w);
  assert.equal(writes.at(-1).error.code, -32602);
  await s.handle({ id: 8, method: "unknown/method" }, w);
  assert.equal(writes.at(-1).error.code, -32601);
  await s.handle({ id: 9, method: "ping" }, w);
  assert.deepEqual(writes.at(-1).result, {});
  // notification: no write
  const n = writes.length;
  await s.handle({ method: "notifications/initialized" }, w);
  assert.equal(writes.length, n);
});

test("MCP serve() roundtrip over pipes", async () => {
  const { PassThrough } = await import("node:stream");
  const input = new PassThrough(), output = new PassThrough();
  const s = createMcpServer({ scheduler: fakeScheduler(), cfg: {}, searchToolName: "free_search" });
  const chunks = [];
  output.on("data", (c) => chunks.push(c));
  const serving = s.serve(input, output);
  input.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }) + "\n");
  input.write("garbage not json\n");
  input.end(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
  await serving;
  const msgs = Buffer.concat(chunks).toString().trim().split("\n").map(JSON.parse);
  assert.equal(msgs.length, 2);
  assert.equal(msgs[1].result.tools[0].name, "free_search");
});

test("CLI --engines lists engines, --help exits clean", async () => {
  const bin = new URL("../bin/free-search.js", import.meta.url).pathname;
  const { stdout } = await run("node", [bin, "--engines"], { env });
  assert.match(stdout, /bing/);
  const { stdout: help } = await run("node", [bin, "--help"], { env });
  assert.match(help, /Usage/);
});

test("CLI fallback search prints results end-to-end", async () => {
  const bin = new URL("../bin/free-search.js", import.meta.url).pathname;
  const { stdout } = await run("node", [bin, "opencode"], { env });
  assert.match(stdout, /Engine: /);
}, 30000);

test("CLI fan-out --all prints merged results and breakdown", async () => {
  const bin = new URL("../bin/free-search.js", import.meta.url).pathname;
  const { stdout } = await run("node", [bin, "opencode", "--all"], { env });
  assert.match(stdout, /unique results|per-engine/);
}, 30000);
  delete process.env.HTTP_PROXY;
  delete process.env.HTTPS_PROXY;
  delete process.env.http_proxy;
  delete process.env.https_proxy;
  delete process.env.ALL_PROXY;
  delete process.env.all_proxy;

test("MCP free_search_test probe: pinned and chain-wide calls", async () => {
  const s = createMcpServer({ scheduler: fakeScheduler(), cfg: {}, searchToolName: "free_search" });
  const writes = [];
  const w = (o) => writes.push(o);
  await s.handle({ id: 20, method: "tools/call", params: { name: "free_search_test", arguments: { engine: "bing" } } }, w);
  const text = writes.at(-1).result.content[0].text;
  assert.match(text, /Engine test/);
  assert.match(text, /bing: ok · 3 result/);
  await s.handle({ id: 21, method: "tools/call", params: { name: "free_search_test", arguments: {} } }, w);
  const wide = writes.at(-1).result.content[0].text;
  assert.match(wide, /bing: ok/);
  assert.match(wide, /Inactive:/);
  assert.match(wide, /ddg: cooling down/);
});

test("CLI --test probes engines offline with per-engine lines", async () => {
  const bin = new URL("../bin/free-search.js", import.meta.url).pathname;
  const { stdout } = await run("node", [bin, "--test", "--engine", "bing"], { env });
  assert.match(stdout, /Engine test/);
  assert.match(stdout, /bing: /);
}, 30000);

test("CLI --fetch prints extracted page content end-to-end", async () => {
  const bin = new URL("../bin/free-search.js", import.meta.url).pathname;
  const { stdout } = await run("node", [bin, "--fetch", `http://127.0.0.1:${port}/fetch-target`], { env });
  assert.match(stdout, /Fetched: /);
  assert.match(stdout, /result one|opencode/);
}, 30000);

test("CLI --fetch without url exits nonzero with usage", async () => {
  const bin = new URL("../bin/free-search.js", import.meta.url).pathname;
  try {
    await run("node", [bin, "--fetch"], { env });
    assert.fail("should have exited nonzero");
  } catch (e) {
    assert.match(e.stderr ?? "", /--fetch <url>/);
  }
}, 30000);

test("MCP tools/list includes free_fetch", async () => {
  const s = createMcpServer({ scheduler: fakeScheduler(), cfg: {}, searchToolName: "free_search" });
  const writes = [];
  await s.handle({ id: 50, method: "tools/list" }, (o) => writes.push(o));
  const names = writes[0].result.tools.map((t) => t.name);
  assert.ok(names.includes("free_fetch"));
  assert.ok(names.includes("free_search"));
  assert.ok(names.includes("free_search_test"));
});
