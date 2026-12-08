// Minimal zero-dependency stdio MCP server (newline-delimited JSON-RPC).
// Implements the subset hosts need: initialize, ping, tools/list, tools/call.
import { createInterface } from "node:readline";

const PROTOCOL_VERSION = "2024-11-05";

export function createMcpServer({ scheduler, cfg, version = "0.1.0" }) {
  const toolDef = {
    name: "web_search",
    description: "Search the web across keyless engines with failure-aware fallback. Set engine to pin one, or 'all' for parallel fan-out.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query, passed verbatim" },
        engine: { type: "string", description: "Engine id or 'all'. Omit for fallback chain." },
        maxResults: { type: "number", description: "1-30" },
      },
      required: ["query"],
    },
  };

  async function callTool(args) {
    const query = typeof args?.query === "string" ? args.query.trim() : "";
    if (!query) return { content: [{ type: "text", text: "query is required" }], isError: true };
    try {
      if (args.engine === "all") {
        const out = await scheduler.searchAll({ query, maxResults: args.maxResults, cfg });
        const lines = [`Fan-out: ${out.results.length} unique results`];
        for (const [i, r] of out.results.entries()) lines.push(`${i + 1}. ${r.title} [${r.engines.join(",")}] ${r.url}`);
        for (const e of out.byEngine) lines.push(`${e.id}: ${e.ok ? `${e.count} ok` : `failed`}`);
        return { content: [{ type: "text", text: lines.join("\n") }] };
      }
      const out = await scheduler.search({ query, engine: args.engine, maxResults: args.maxResults, cfg });
      const lines = [`Engine: ${out.engine ?? args.engine}`];
      for (const [i, r] of out.sources.entries()) lines.push(`${i + 1}. ${r.title}\n   ${r.url}${r.snippet ? `\n   ${r.snippet}` : ""}`);
      return { content: [{ type: "text", text: lines.join("\n") || "(no results)" }] };
    } catch (e) {
      return { content: [{ type: "text", text: `search failed: ${e?.message ?? String(e)}` }], isError: true };
    }
  }

  async function handle(msg, write) {
    const { id, method, params } = msg;
    if (method === "initialize") {
      write({ jsonrpc: "2.0", id, result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: { name: "free-search", version } } });
    } else if (method === "notifications/initialized" || method === "notifications/cancelled") {
      // no response
    } else if (method === "ping") {
      write({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      write({ jsonrpc: "2.0", id, result: { tools: [toolDef] } });
    } else if (method === "tools/call") {
      if (params?.name !== "web_search") {
        write({ jsonrpc: "2.0", id, error: { code: -32602, message: `unknown tool: ${params?.name}` } });
      } else {
        write({ jsonrpc: "2.0", id, result: await callTool(params.arguments ?? {}) });
      }
    } else if (id !== undefined) {
      write({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } });
    }
  }

  return {
    // injectable for tests: feed lines, collect writes
    async serve(input = process.stdin, output = process.stdout) {
      const write = (obj) => output.write(JSON.stringify(obj) + "\n");
      const rl = createInterface({ input, crlfDelay: Infinity });
      for await (const line of rl) {
        if (!line.trim()) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        await handle(msg, write);
      }
    },
    handle, // exposed for direct unit testing
  };
}
