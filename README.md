# free-search

**Keyless multi-engine web search — CLI for your terminal, MCP server for any AI host.**

25 free search engines, zero API keys, failure-aware fallback chain, consensus fan-out. Works everywhere: plain terminal, Claude Code, Cursor, pi, Cline — anything that speaks MCP. Thin shell over [free-search-core](https://github.com/terry2010/free-search-core).

[![npm](https://img.shields.io/npm/v/free-search)](https://www.npmjs.com/package/free-search)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D20-green)](https://nodejs.org)

## Install

```bash
npm install -g free-search
```

`free-search` becomes a proper system command — faster startup than `npx`, works offline, version stays pinned until you explicitly `npm update -g free-search`. (One-off use without installing: `npx free-search "query"` works too.)

## Quick start — CLI

```bash
free-search "opencode ai agent"          # fallback-chain search
free-search "query" --engine bing        # pin one engine
free-search "query" --all                # parallel fan-out, consensus-ranked
free-search --engines                    # list all 25 engine ids
```

No config, no keys, no accounts.

## Quick start — MCP server

```jsonc
// your MCP host config (Claude Code, Cursor, pi, ...)
{
  "mcpServers": {
    "free-search": { "command": "free-search", "args": ["--mcp"] }
  }
}
```

(not globally installed? use `"command": "npx", "args": ["free-search", "--mcp"]` instead)

Exposes one tool:

**`web_search`** — `query` (required) · `engine` (pin one, or `"all"` for fan-out) · `maxResults` (1–30)

## Why not just one search engine?

Because free engines have bad days. Bot-walls, quota exhaustion, regional blocks — when your single engine dies, your agent goes blind. free-search chains 25 engines with **failure classification and persistent cooldown memory**: quota-depleted engines rest for days, bot-walled ones for hours, and the chain never re-pays tuition it already paid.

## Fan-out: consensus search

`--all` queries every healthy engine in parallel — total latency ≈ the slowest *healthy* engine, not the sum. Results deduplicated by URL and ranked by **cross-engine consensus**: the more engines corroborate a link, the higher it floats. Per-engine breakdown shows count, latency, and failure class for full transparency.

```
Fan-out: 32 unique results
1. awesome-opencode/awesome-opencode [3 engines: exa,keenable,tavily]
   https://github.com/awesome-opencode/awesome-opencode
...
--- per-engine ---
exa: 8 results · parallel: 7 results · ddg: failed (bot-wall)
```

Perfect for verification and research-grade queries. Each fan-out spends one round of every anonymous quota — the chain is for daily driving, fan-out for when it matters.

## Zero-dependency MCP implementation

The stdio server is a hand-rolled minimal JSON-RPC implementation — no MCP SDK dependency. `initialize` / `tools/list` / `tools/call` / `ping`, newline-delimited JSON over stdio, spec-compliant with hosts that matter.

## The family

[free-search-core](https://github.com/terry2010/free-search-core) — shared engine layer · [opencode-free-search](https://github.com/terry2010/opencode-free-search) — OpenCode plugin · [pi-free-search](https://github.com/terry2010/pi-free-search) — pi coding agent

## License

MIT — derived from [dsh-free-search](https://www.npmjs.com/package/dsh-free-search) by dshtoo, original copyright retained.
