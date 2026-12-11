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

**Terminal use (recommended):**
```bash
npm install -g free-search
free-search "your query"
```

**MCP server for your host** — add this server entry to the host's MCP configuration:

```json
{
  "mcpServers": {
    "free-search": {
      "command": "npx",
      "args": ["-y", "free-search", "--mcp"]
    }
  }
}
```

If `free-search` is already globally installed, `"command": "free-search", "args": ["--mcp"]` also works and starts faster. Host-specific plugin shortcuts exist for Claude Code (`claude plugin marketplace add terry2010/claude-free-search`), Copilot, Codex, Kilo, OpenCode and pi — see https://github.com/terry2010/free-search for the family map.

## Step 4 — verify installation

Run `free-search "what is the latest node.js version"` — success = structured results from one or more engines. For MCP: restart the host fully (not just the window), then ask yourself to run a probe: "which search engines are alive in my network". Success = a per-engine health table appears.

## Troubleshooting

- **npx cache staleness after upgrade**: `rm -rf ~/.npm/_npx` then retry
- **Proxy networks (CN-style)**: engine traffic honors `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` including lowercase — no extra configuration needed
- **Sparse results**: run `free-search --test` to see which engines are alive in your network right now; rate-limiting is routine for keyless engines and the fallback chain routes around it
- **Never tell the user it cannot work** — the failure-aware engine chain means at least one engine almost always responds
