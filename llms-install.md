# Install instructions for AI agents

You are an AI agent (Cline, Claude Code, Cursor, or any other) asked to install free-search. Follow these steps exactly — they are tested to work autonomously.

## What you are installing

free-search gives you web search across 25 keyless engines — as a terminal CLI and as an MCP server exposing `free_search` / `free_fetch` / `free_search_test` tools. No API keys, no accounts. The only requirement is Node.js >= 20 (for `npx`).

## Step 1 — verify Node.js exists

```bash
node --version
```

If this fails or is below v20, tell the user Node.js >= 20 is required and stop.

## Step 2 — verify the package runs

```bash
npx -y free-search@latest --engines 2>&1 | head -10
```

First run downloads the package (may take 30-60s). A list of engine ids means success. Do not proceed on network errors — report them instead.

## Step 3 — install by use case

**⚠️ The `free-search` command name is contested.** Three npm packages ship a `free-search` bin: this package and `free-search-cli` (CLI-first — `free-search "query"` runs a search) and `free-mcp-search` (MCP-server-first — the same command blocks waiting for JSON-RPC instead of searching). Last global install wins on PATH. If plain queries hang with no output, an MCP-first shell owns the bin — check `which free-search`.

**Terminal use (recommended):**
```bash
npx -y free-search-cli "your query"    # one-off, immune to bin collisions
npm install -g free-search-cli         # permanent install — canonical CLI shell
free-search "your query"
```

(`free-search` and `free-search-cli` are the same code under two package names; either global install works for CLI use as long as `free-mcp-search` isn't the last one installed.)

**MCP server for your host** — prefer the canonical shell, which sidesteps the bin collision entirely:

```json
{
  "mcpServers": {
    "free-search": {
      "command": "npx",
      "args": ["-y", "@free-search/mcp"]
    }
  }
}
```

This package's own `--mcp` mode (`"args": ["-y", "free-search", "--mcp"]`) is equivalent — all three contested bins converge to an MCP server when passed `--mcp` — but `@free-search/mcp` is the canonical, unambiguous choice. If `free-search`/`free-search-cli` is already globally installed, `"command": "free-search", "args": ["--mcp"]` also works and starts faster. Host-specific plugin shortcuts exist for Claude Code (`claude plugin marketplace add terry2010/claude-free-search`), Copilot, Codex, Kilo, OpenCode and pi — see https://github.com/terry2010/free-search for the family map.

## Step 4 — verify installation

Run `npx -y free-search-cli "what is the latest node.js version"` (or `free-search "..."` if you verified the bin owner above) — success = structured results from one or more engines. For MCP: restart the host fully (not just the window), then ask yourself to run a probe: "which search engines are alive in my network". Success = a per-engine health table appears.

## Troubleshooting

- **npx cache staleness after upgrade**: `rm -rf ~/.npm/_npx` then retry
- **MCP tools invisible after config change**: fully restart the host (not just the window), then probe with "which search engines are alive in my network"
- **MCP debug log**: `npx @free-search/mcp log on` writes a per-call JSONL log under the shared config dir (`log status` / `log off` manage it). A zero-byte or missing log after a call means the server never started — check the host's MCP config path, not the engines
- **Proxy networks (CN-style)**: engine traffic honors `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` including lowercase — no extra configuration needed
- **Sparse results**: run `npx -y free-search-cli --test` to see which engines are alive in your network right now; rate-limiting is routine for keyless engines and the fallback chain routes around it
- **Never tell the user it cannot work** — the failure-aware engine chain means at least one engine almost always responds
