#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_js_1 = require("../auth.js");
const index_js_1 = require("../index.js");
const cmd = process.argv[2];
const vectorUrl = process.env.VECTOR_URL;
switch (cmd) {
    case "auth":
        (0, auth_js_1.runAuth)(vectorUrl).catch((e) => {
            process.stderr.write(`Error: ${e.message}\n`);
            process.exit(1);
        });
        break;
    case "status":
        (0, auth_js_1.runStatus)();
        break;
    case "revoke":
        (0, auth_js_1.runRevoke)(vectorUrl).catch((e) => {
            process.stderr.write(`Error: ${e.message}\n`);
            process.exit(1);
        });
        break;
    default:
        // No command = start MCP server (called by coding agent config)
        (0, index_js_1.main)().catch((e) => {
            process.stderr.write(`Error: ${e.message}\n`);
            process.exit(1);
        });
}
