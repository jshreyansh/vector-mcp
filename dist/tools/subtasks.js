"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSubtaskTools = registerSubtaskTools;
const zod_1 = require("zod");
function registerSubtaskTools(server, client) {
    const ws = client.wsId;
    server.tool("vector_my_subtasks", "Get all open subtasks assigned to the current user across all threads.", {}, async () => {
        const summary = await client.get(`/workspaces/${ws}/mcp/summary`);
        const subtasks = summary.my_subtasks ?? [];
        return { content: [{ type: "text", text: JSON.stringify(subtasks, null, 2) }] };
    });
    server.tool("vector_create_subtask", "Create a subtask inside a thread. Subtasks are individual work items owned by a contributor.", {
        thread_id: zod_1.z.string().describe("Thread ID to add the subtask to"),
        title: zod_1.z.string().describe("Subtask title"),
        description: zod_1.z.string().optional(),
        assignee_member_id: zod_1.z.string().optional().describe("Member ID of the assignee"),
        status: zod_1.z.enum(["todo", "in_progress", "done", "blocked"]).optional().default("todo"),
        story_points: zod_1.z.number().optional(),
        due_date: zod_1.z.string().optional().describe("Due date in YYYY-MM-DD format (e.g. 2026-06-17). If omitted, Vector auto-sets it to 24 hours from creation."),
    }, async ({ thread_id, ...rest }) => {
        const data = await client.post(`/workspaces/${ws}/threads/${thread_id}/tasks`, rest);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_update_subtask", "Update a subtask's title, description, status, assignee, due date, or story points.", {
        thread_id: zod_1.z.string().describe("Thread ID the subtask belongs to"),
        subtask_id: zod_1.z.string().describe("Subtask ID"),
        title: zod_1.z.string().optional(),
        description: zod_1.z.string().optional(),
        status: zod_1.z.enum(["todo", "in_progress", "done", "blocked"]).optional(),
        assignee_member_id: zod_1.z.string().optional(),
        story_points: zod_1.z.number().optional(),
        due_date: zod_1.z.string().optional().describe("Due date in YYYY-MM-DD format (e.g. 2026-06-17)"),
    }, async ({ thread_id, subtask_id, ...rest }) => {
        const data = await client.patch(`/workspaces/${ws}/threads/${thread_id}/tasks/${subtask_id}`, rest);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_report_blocker", "Report a blocker on a thread. Sets the thread status to Blocked and logs a blocker activity.", {
        thread_id: zod_1.z.string().describe("Thread ID"),
        reason: zod_1.z.string().describe("What is blocking progress"),
    }, async ({ thread_id, reason }) => {
        await client.patch(`/workspaces/${ws}/threads/${thread_id}`, {
            status: "Blocked",
            blocker_reason: reason,
        });
        const data = await client.post(`/workspaces/${ws}/threads/${thread_id}/activities`, {
            message: reason,
            activity_type: "blocker",
            source: "mcp",
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_resolve_blocker", "Resolve a blocker on a thread. Clears the blocker reason and sets status back to In Progress.", {
        thread_id: zod_1.z.string().describe("Thread ID"),
        note: zod_1.z.string().optional().describe("Optional note on how the blocker was resolved"),
    }, async ({ thread_id, note }) => {
        await client.patch(`/workspaces/${ws}/threads/${thread_id}`, {
            status: "In Progress",
            blocker_reason: null,
        });
        const message = note ?? "Blocker resolved.";
        const data = await client.post(`/workspaces/${ws}/threads/${thread_id}/activities`, {
            message,
            activity_type: "status_change",
            source: "mcp",
            status_after: "In Progress",
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_link_pr", "Link a pull request or commit to a thread by posting it as an artifact_linked activity.", {
        thread_id: zod_1.z.string().describe("Thread ID"),
        pr_url: zod_1.z.string().describe("PR or commit URL"),
        pr_title: zod_1.z.string().describe("PR or commit title"),
    }, async ({ thread_id, pr_url, pr_title }) => {
        const data = await client.post(`/workspaces/${ws}/threads/${thread_id}/activities`, {
            message: `PR linked: [${pr_title}](${pr_url})`,
            activity_type: "artifact_linked",
            source: "mcp",
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
}
