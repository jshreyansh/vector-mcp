"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerEpicTools = registerEpicTools;
const zod_1 = require("zod");
function registerEpicTools(server, client) {
    const ws = client.wsId;
    server.tool("vector_list_epics", "List epics in the workspace, optionally filtered to one project. Each epic includes thread_count and progress_pct computed from its child threads.", {
        project_id: zod_1.z.string().optional().describe("Filter to a single project"),
    }, async ({ project_id }) => {
        const data = await client.get(`/workspaces/${ws}/epics`, { project_id });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_get_epic", "Get a single epic by ID — includes status, owner, color, due date, and computed progress from its child threads.", { epic_id: zod_1.z.string().describe("Epic ID") }, async ({ epic_id }) => {
        const data = await client.get(`/workspaces/${ws}/epics/${epic_id}`);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_create_epic", "Create a new epic — a strategic grouping of threads inside a project, one level above the thread tier. Use vector_list_projects to get project_id and vector_create_thread's epic_id param to add threads to it afterward.", {
        project_id: zod_1.z.string().describe("Project ID this epic belongs to — get from vector_list_projects"),
        title: zod_1.z.string().describe("Epic title"),
        description: zod_1.z.string().optional().describe("Optional description / goal for the epic"),
        status: zod_1.z.enum(["Backlog", "Planned", "Active", "Done"]).optional().default("Planned"),
        owner_member_id: zod_1.z.string().optional().describe("Member ID of the accountable owner — get from vector_get_team"),
        color: zod_1.z.string().optional().describe("Hex color e.g. #0278FC"),
        due_date: zod_1.z.string().optional().describe("Target date in YYYY-MM-DD format"),
    }, async (args) => {
        const data = await client.post(`/workspaces/${ws}/epics`, args);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_update_epic", "Update an epic's title, description, status, owner, color, or due date. Only fields you include are changed.", {
        epic_id: zod_1.z.string().describe("Epic ID"),
        project_id: zod_1.z.string().optional(),
        title: zod_1.z.string().optional(),
        description: zod_1.z.string().optional(),
        status: zod_1.z.enum(["Backlog", "Planned", "Active", "Done"]).optional(),
        owner_member_id: zod_1.z.string().optional(),
        color: zod_1.z.string().optional(),
        due_date: zod_1.z.string().optional().describe("Target date in YYYY-MM-DD format"),
    }, async ({ epic_id, ...rest }) => {
        const data = await client.patch(`/workspaces/${ws}/epics/${epic_id}`, rest);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
}
