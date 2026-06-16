"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerStandupTools = registerStandupTools;
const zod_1 = require("zod");
function registerStandupTools(server, client) {
    const ws = client.wsId;
    server.tool("vector_post_standup", "Post your daily standup update. This upserts today's DailyUpdate record. Call once per day before starting work.", {
        content: zod_1.z.string().describe("Your standup content — what you did yesterday, doing today, any blockers"),
        finalize: zod_1.z
            .boolean()
            .optional()
            .default(false)
            .describe("Set true to mark the update as final (submitted)"),
    }, async ({ content, finalize }) => {
        const data = await client.put(`/workspaces/${ws}/daily-updates/me/today`, {
            content,
            source: "vector",
            status: finalize ? "final" : "draft",
            finalize: finalize ?? false,
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
}
