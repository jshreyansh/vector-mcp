#!/usr/bin/env node
import { runAuth, runStatus, runRevoke } from "../auth.js";
import { main as runServer } from "../index.js";

const cmd = process.argv[2];
const vectorUrl = process.env.VECTOR_URL;

switch (cmd) {
  case "auth":
    runAuth(vectorUrl).catch((e) => {
      process.stderr.write(`Error: ${e.message}\n`);
      process.exit(1);
    });
    break;

  case "status":
    runStatus();
    break;

  case "revoke":
    runRevoke(vectorUrl).catch((e) => {
      process.stderr.write(`Error: ${e.message}\n`);
      process.exit(1);
    });
    break;

  default:
    // No command = start MCP server (called by coding agent config)
    runServer().catch((e) => {
      process.stderr.write(`Error: ${e.message}\n`);
      process.exit(1);
    });
}
