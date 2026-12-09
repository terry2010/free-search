# free-search

**Keyless multi-engine web search — CLI for your terminal, MCP server for any AI host.**

25 free search engines, zero API keys, failure-aware fallback chain, consensus fan-out. Works everywhere: plain terminal, Claude Code, Cursor, pi, Cline — anything that speaks MCP. Thin shell over [free-search-core](https://github.com/terry2010/free-search-core).

[![npm](https://img.shields.io/npm/v/free-search)](https://www.npmjs.com/package/free-search)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D20-green)](https://nodejs.org)

## Works with every agent host

One MCP server, every harness. Dedicated zero-approval plugins exist for most hosts — or configure the MCP server directly anywhere:

| Host | Install |
|---|---|
| Claude Code | `claude plugin marketplace add terry2010/claude-free-search` |
| Cursor / Antigravity / Kilo / Mistral Vibe / Cline / JetBrains Junie / Warp | see the `terry2010/<host>-free-search` repos on GitHub |
| Copilot CLI | `copilot plugin install terry2010/copilot-free-search` |
| Codex | `~/.codex/config.toml` `[mcp_servers]` — command `npx`, args `["-y", "free-mcp-search"]` |
| Any other MCP host | stdio: `npx -y free-mcp-search` |

Zero keys, zero accounts, works with any model — including local and non-US models that hosted search tools abandon.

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
free-search --fetch <url>                   # fetch a page as clean markdown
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

Exposes three tools:

**`free_search`** — `query` (required) · `engine` (pin one, or `"all"` for fan-out) · `maxResults` (1–30)

**`free_fetch`** — `url` (required) · `maxChars` (optional) — fetch a page and return its main content as clean markdown

**`free_search_test`** — `engine` (optional) — live health probe: which engines work in your network right now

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

## The free-search family

One engine layer, four ways to use it — pick yours:

- **[free-search](https://github.com/terry2010/free-search)** — the command-line tool and MCP server. Type `free-search "anything"` in your terminal, or plug it into Claude Code / Cursor / any MCP host. **Start here if unsure.**
- **[free-search-core](https://github.com/terry2010/free-search-core)** — the engine library everything is built on: 25 search engines, zero dependencies, zero API keys. For developers embedding search in their own tools.
- **[opencode-free-search](https://github.com/terry2010/opencode-free-search)** — the plugin for the OpenCode AI editor. Routes its built-in web search through the 25-engine chain.
- **[pi-free-search](https://github.com/terry2010/pi-free-search)** — the extension for the pi terminal coding agent.

All four are free (MIT), need no accounts or API keys, and share the same engine core.

## License

MIT — derived from [dsh-free-search](https://www.npmjs.com/package/dsh-free-search) by dshtoo, original copyright retained.
