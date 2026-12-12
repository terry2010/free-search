# free-search

<p align="center"><img src="https://raw.githubusercontent.com/terry2010/free-search/master/assets/logo.svg" width="96" alt="free-search logo"></p>

**Keyless multi-engine web search — CLI for your terminal, MCP server for any AI host.**

25 free search engines, zero API keys, failure-aware fallback chain, consensus fan-out. Works everywhere: plain terminal, Claude Code, Cursor, pi, Cline — anything that speaks MCP. Thin shell over [free-search-core](https://github.com/terry2010/free-search-core).

[![npm](https://img.shields.io/npm/v/free-search)](https://www.npmjs.com/package/free-search)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D20-green)](https://nodejs.org)
[![engines](https://img.shields.io/badge/engines-25-orange)](llms.txt)
[![llms.txt](https://img.shields.io/badge/llms.txt-yes-green)](llms.txt)

## Works with every agent host

One MCP server, every harness. Dedicated zero-approval plugins exist for most hosts — or configure the MCP server directly anywhere:

| Host | Install |
|---|---|
| Claude Code | `claude plugin marketplace add terry2010/claude-free-search` |
| Cursor (now Grok Build) / Antigravity / Kilo / Mistral Vibe / Cline / JetBrains Junie / Warp / opencode | see the `terry2010/<host>-free-search` repos on GitHub |
| Copilot CLI | `copilot plugin install terry2010/copilot-free-search` |
| Codex | `~/.codex/config.toml` `[mcp_servers]` — command `npx`, args `["-y", "@free-search/mcp"]` |
| Any other MCP host | stdio: `npx -y @free-search/mcp` |

Zero keys, zero accounts, works with any model — including local and non-US models that hosted search tools abandon.

## Install

```bash
npm install -g free-search
```

`free-search` becomes a proper system command — faster startup than `npx`, works offline, version stays pinned until you explicitly `npm update -g free-search`. (One-off use without installing: `npx free-search "query"` works too.)

> **Bin name note:** `free-search` is claimed by three npm packages — this one and `free-search-cli` (identical code, CLI-first) plus `free-mcp-search` (MCP-server-first: bare `free-search` queries block on JSON-RPC). Last install wins on PATH. Collision-immune paths: `npx -y free-search-cli "query"`, or any MCP config with `args:["--mcp"]` / `npx -y @free-search/mcp`. See [Which package should I install?](#which-package-should-i-install) below.

## Quick start — CLI

```bash
free-search "opencode ai agent"          # fallback-chain search
free-search "query" --engine bing        # pin one engine
free-search "query" --all                # parallel fan-out, consensus-ranked
free-search --engines                    # list all 25 engine ids
free-search --fetch <url>                   # fetch a page as clean markdown
```

No config, no keys, no accounts. Engine traffic honors `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` (including lowercase variants) — works in proxied and CN-style networks with zero extra configuration.

## Quick start — MCP server

```jsonc
// your MCP host config (Claude Code, Cursor/Grok Build, pi, ...)
{
  "mcpServers": {
    "free-search": { "command": "npx", "args": ["-y", "@free-search/mcp"] }
  }
}
```

`@free-search/mcp` is the canonical shell — immune to the `free-search` bin collision. This package's own `--mcp` mode works too (`"args": ["free-search", "--mcp"]`, or `"command": "free-search"` when globally installed) — all three contested bins converge to an MCP server with `--mcp`.

Exposes three tools:

**`free_search`** — `query` (required) · `engine` (pin one, or `"all"` for fan-out) · `maxResults` (1–30)

**`free_fetch`** — `url` (required) · `maxChars` (optional) — fetch a page and return its main content as clean markdown

**`free_search_test`** — `engine` (optional) — live health probe: which engines work in your network right now

## Which package should I install?

| You want | Install |
|---|---|
| Terminal CLI (this repo) | `npm i -g free-search` — or the identical `free-search-cli` |
| MCP server for an AI host | `npx -y @free-search/mcp` (canonical shell — see the family list below) |
| A host-native plugin | the `terry2010/<host>-free-search` repo for your host (Claude Code, Copilot, Junie, Cline, Cursor/Grok Build, Vibe, Kilo, opencode, pi) |
| The shared engine library | [`free-search-core`](https://www.npmjs.com/package/free-search-core) |

The `free-search` **command name** is claimed by three packages (`free-search`, `free-search-cli` — identical CLI-first code — and `free-mcp-search`, which is MCP-server-first). Package names are unambiguous; bare commands are not. `npx -y <pkg>` always resolves the package you name.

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

## FAQ

**Does it need an API key or account?**
No. All 25 engines are keyless — no signup, no credit card, nothing to rotate. Optional engine keys only widen coverage.

**How is this different from the search built into my AI host?**
Built-in search is usually a single backend that rate-limits or region-blocks silently. free-search chains 25 engines with failure-aware fallback, adds consensus fan-out (`--all`) that ranks URLs corroborated by multiple independent engines, and a live `--test` probe showing exactly which engines are healthy right now.

**CLI or MCP — which should I use?**
Both ship in this one package. Use the CLI (`free-search "query"`) for terminal work; use `--mcp` (or the `@free-search/mcp` package your host plugin wraps) to give an AI agent the same tools. Same engine core either way.

**Does it work behind a corporate proxy or in restricted networks?**
Yes — engine traffic honors `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` including lowercase variants. No extra configuration needed.

**What is it bad at?**
Breaking news (consensus fan-out structurally favors established pages — use plain search there) and guaranteed-volume workloads (keyless engines rate-limit; paid APIs win on hard queries). Fan-out costs one round of every anonymous quota — daily driving belongs to the fallback chain.

## The free-search family

One engine layer, many ways to use it — pick yours:

**This repo** — `free-search` on npm: the terminal CLI and `--mcp` stdio server. **Start here if unsure.**

**More npm packages** (all keyless, all MIT):

- **MCP servers** — `@free-search/mcp` (canonical shell; all family plugins wrap this), `free-mcp-search` (unscoped alias, MCP-server-first), `@websearch/mcp` (`web_*` sibling): stdio tools — `free_search`/`free_fetch`/`free_search_test` by default, bare `search`/`fetch`/`probe` via `FS_TOOL_*` env — for Claude Code, Cursor/Grok Build, Copilot, Codex, Kilo, Junie, Cline, Vibe, Grok CLI, Claude Desktop and any MCP host
- **Terminal CLIs** — `free-search-cli` (canonical CLI shell, same `free-search` bin), `free-web-search` (unique `free-web-search` bin, `free_*` tools), `@websearch/cli` (bin `websearch`, `web_*` tools)
- **Native plugins** — `kilo-free-search` (Kilo), `opencode-free-search` (opencode editor), `pi-free-search` (pi agent: `pi install npm:pi-free-search -l`)
- **[free-search-core](https://github.com/terry2010/free-search-core)** — the shared engine library everything is built on: 25 search engines, zero dependencies, zero API keys. For developers embedding search in their own tools.

**Host plugin repos** on github.com/terry2010: `claude-free-search` (Claude Code plugin; also packaged for the Codex and Grok CLI marketplaces), `copilot-free-search`, `junie-free-search`, `cline-free-search`, `cursor-free-search` (Cursor, now Grok Build), `vibe-free-search`.

All free (MIT), no accounts or API keys required.

## License

MIT — derived from [dsh-free-search](https://www.npmjs.com/package/dsh-free-search) by dshtoo, original copyright retained.
