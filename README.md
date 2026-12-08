# free-search

Keyless multi-engine web search — CLI and stdio MCP server. 25 free engines, no API keys required, failure-aware fallback. Built on [free-search-core](https://www.npmjs.com/package/free-search-core).

## CLI

```bash
npx free-search "opencode ai agent"           # fallback-chain search
npx free-search "query" --engine bing         # pin one engine
npx free-search "query" --all                 # parallel fan-out, consensus-ranked
npx free-search --engines                     # list engine ids
```

## MCP server

```bash
npx free-search --mcp
```

Exposes a `web_search` tool over stdio (JSON-RPC MCP). Add to any MCP host:

```json
{ "mcpServers": { "free-search": { "command": "npx", "args": ["free-search", "--mcp"] } } }
```

Tool arguments: `query` (required), `engine` (optional — pin one or `"all"` for fan-out), `maxResults` (optional, 1–30).

## How it works

Fallback chain: first healthy engine wins; failures are classified (quota, bot-wall, auth, region) and remembered with per-class cooldowns, persisted across restarts. Fan-out (`engine: "all"`) queries all engines in parallel and ranks merged results by cross-engine consensus — powerful for verification, but burns one round of every anonymous quota per call.

## License

MIT — derived from dsh-free-search by dshtoo, original copyright retained.
