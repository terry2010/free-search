#!/usr/bin/env node
// free-search CLI: `free-search "query" [--engine x|--all] [--mcp]`
import { createScheduler, normalizeConfig } from "free-search-core";
import { createMcpServer } from "../lib/mcp-server.js";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

if (flag("--help") || flag("-h") || args.length === 0) {
  console.log(`free-search — keyless multi-engine web search

Usage:
  free-search "query"                 fallback-chain search
  free-search "query" --engine bing   pin one engine
  free-search "query" --all           parallel fan-out, consensus-ranked
  free-search --mcp                   run stdio MCP server
  free-search --engines               list engine ids

Options: --max-results N (1-30)`);
  process.exit(0);
}

const cfg = normalizeConfig({});
const scheduler = createScheduler({ env: process.env });

if (flag("--engines")) {
  const { ENGINE_IDS } = await import("free-search-core");
  console.log(ENGINE_IDS.join("\n"));
  process.exit(0);
}

if (flag("--mcp")) {
  await createMcpServer({ scheduler, cfg }).serve();
} else {
  const query = args.filter((a) => !a.startsWith("--") && a !== opt("--engine") && a !== opt("--max-results")).join(" ").trim();
  if (!query) { console.error("query is required"); process.exit(1); }
  const maxResults = opt("--max-results") ? Number(opt("--max-results")) : undefined;
  const engine = flag("--all") ? "all" : opt("--engine");
  if (engine === "all") {
    const out = await scheduler.searchAll({ query, maxResults, cfg });
    console.log(`Fan-out: ${out.results.length} unique results`);
    out.results.forEach((r, i) => console.log(`${i + 1}. ${r.title} [${r.engines.join(",")}]\n   ${r.url}`));
    console.log("--- per-engine ---");
    out.byEngine.forEach((e) => console.log(`${e.id}: ${e.ok ? `${e.count} results` : `failed (${e.error ?? "unusable"})`}`));
  } else {
    const out = await scheduler.search({ query, engine, maxResults, cfg });
    console.log(`Engine: ${out.engine ?? engine}`);
    out.sources.forEach((r, i) => console.log(`${i + 1}. ${r.title}\n   ${r.url}${r.snippet ? `\n   ${r.snippet}` : ""}`));
    if (!out.sources.length) console.log("(no results)");
  }
}
