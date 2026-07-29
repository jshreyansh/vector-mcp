"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerActivityTools = registerActivityTools;
const zod_1 = require("zod");
function registerActivityTools(server, client) {
    const ws = client.wsId;
    server.tool("vector_post_activity", "Post an activity update on a thread — use this for progress notes, decisions, handoffs, or status changes.", {
        thread_id: zod_1.z.string().describe("Thread ID"),
        message: zod_1.z.string().describe("Activity message"),
        activity_type: zod_1.z
            .enum(["update", "status_change", "handoff", "blocker", "comment", "artifact_linked", "decision"])
            .optional()
            .default("update"),
        status_after: zod_1.z
            .enum(["Backlog", "Ready", "In Progress", "Blocked", "In Review", "Done", "Deployed"])
            .optional()
            .describe("New thread status if this is a status change"),
    }, async ({ thread_id, message, activity_type, status_after }) => {
        const data = await client.post(`/workspaces/${ws}/threads/${thread_id}/activities`, {
            message,
            activity_type,
            status_after,
            // Attribute to the authenticated caller, not the Vector bot account —
            // this tool is invoked on a real person's behalf via their own MCP
            // session. 'mcp' keeps that distinct from a web-UI post for display.
            source: "mcp",
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_get_activity", "Get the full activity log for a thread — includes updates, status changes, decisions, and linked PRs.", { thread_id: zod_1.z.string().describe("Thread ID") }, async ({ thread_id }) => {
        const thread = await client.get(`/workspaces/${ws}/threads/${thread_id}`);
        return {
            content: [{ type: "text", text: JSON.stringify(thread.activities ?? [], null, 2) }],
        };
    });
}
