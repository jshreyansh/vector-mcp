"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerAiTools = registerAiTools;
const zod_1 = require("zod");
function registerAiTools(server, client) {
    const ws = client.wsId;
    server.tool("vector_ask", "Ask the Vector AI agent a question about the workspace — project status, team health, decisions, blockers, next steps. Vector has full context of all threads and activity.", {
        message: zod_1.z.string().describe("Your question or request"),
        session_id: zod_1.z.string().optional().describe("Provide a session_id to continue a previous conversation"),
    }, async ({ message, session_id }) => {
        const data = await client.post(`/workspaces/${ws}/vector/chat`, {
            message,
            session_id,
            history: [],
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
}
