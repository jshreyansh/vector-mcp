"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.main = main;
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const client_js_1 = require("./client.js");
const projects_js_1 = require("./tools/projects.js");
const epics_js_1 = require("./tools/epics.js");
const threads_js_1 = require("./tools/threads.js");
const subtasks_js_1 = require("./tools/subtasks.js");
const activity_js_1 = require("./tools/activity.js");
const standup_js_1 = require("./tools/standup.js");
const visibility_js_1 = require("./tools/visibility.js");
const ai_js_1 = require("./tools/ai.js");
const relations_js_1 = require("./tools/relations.js");
const subscriptions_js_1 = require("./tools/subscriptions.js");
async function main() {
    const client = new client_js_1.VectorClient();
    const server = new mcp_js_1.McpServer({
        name: "vector",
        version: "0.1.0",
    });
    (0, projects_js_1.registerProjectTools)(server, client);
    (0, epics_js_1.registerEpicTools)(server, client);
    (0, threads_js_1.registerThreadTools)(server, client);
    (0, subtasks_js_1.registerSubtaskTools)(server, client);
    (0, activity_js_1.registerActivityTools)(server, client);
    (0, standup_js_1.registerStandupTools)(server, client);
    (0, visibility_js_1.registerVisibilityTools)(server, client);
    (0, ai_js_1.registerAiTools)(server, client);
    (0, relations_js_1.registerRelationTools)(server, client);
    (0, subscriptions_js_1.registerSubscriptionTools)(server, client);
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
}
if (process.argv[1]?.endsWith("index.js")) {
    main().catch((err) => {
        process.stderr.write(`Vector MCP error: ${err.message}\n`);
        process.exit(1);
    });
}
