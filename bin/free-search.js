#!/usr/bin/env node
// free-search CLI + MCP: thin shell over free-search-core's family infrastructure.
import { runCli } from "free-search-core";

process.exitCode = await runCli(process.argv.slice(2), { progname: "free-search", searchToolName: "free_search", fetchToolName: "free_fetch", probeToolName: "free_search_test" });
