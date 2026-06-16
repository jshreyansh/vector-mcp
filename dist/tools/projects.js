"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerProjectTools = registerProjectTools;
const zod_1 = require("zod");
function registerProjectTools(server, client) {
    const ws = client.wsId;
    server.tool("vector_list_projects", "List all projects in the workspace with status, health metrics, and thread counts.", {}, async () => {
        const data = await client.get(`/workspaces/${ws}/projects`);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_get_project", "Get a single project by ID — includes description, owner, status, thread health.", { project_id: zod_1.z.string().describe("Project ID") }, async ({ project_id }) => {
        const data = await client.get(`/workspaces/${ws}/projects/${project_id}`);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_create_project", "Create a new project. Key must be 2-8 uppercase letters/numbers starting with a letter (e.g. FE, AUTH2).", {
        key: zod_1.z.string().describe("Project key (e.g. FE, AUTH2)"),
        name: zod_1.z.string().describe("Project name"),
        description: zod_1.z.string().optional().describe("Optional description"),
        owner_member_id: zod_1.z.string().optional().describe("Member ID of the project owner"),
        status: zod_1.z.enum(["Active", "Paused", "Archived"]).optional().default("Active"),
        color: zod_1.z.string().optional().describe("Hex color e.g. #0278FC"),
        target_date: zod_1.z.string().optional().describe("ISO 8601 date e.g. 2026-07-01"),
    }, async (args) => {
        const data = await client.post(`/workspaces/${ws}/projects`, args);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_update_project", "Update a project's name, description, status, owner, target date, or color.", {
        project_id: zod_1.z.string().describe("Project ID"),
        name: zod_1.z.string().optional(),
        description: zod_1.z.string().optional(),
        owner_member_id: zod_1.z.string().optional(),
        status: zod_1.z.enum(["Active", "Paused", "Archived"]).optional(),
        color: zod_1.z.string().optional(),
        target_date: zod_1.z.string().optional().describe("ISO 8601 date or null to clear"),
    }, async ({ project_id, ...rest }) => {
        const data = await client.patch(`/workspaces/${ws}/projects/${project_id}`, rest);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_add_member", "Invite a new member to the workspace or remove an existing member by ID.", {
        action: zod_1.z.enum(["add", "remove"]).describe("add to invite, remove to delete"),
        member_id: zod_1.z.string().optional().describe("Required for remove"),
        name: zod_1.z.string().optional().describe("Required for add"),
        email: zod_1.z.string().optional().describe("Required for add"),
        role: zod_1.z.string().optional().describe("Job title e.g. Frontend Engineer"),
        team: zod_1.z.string().optional().describe("Team name e.g. Engineering"),
        workspace_role: zod_1.z.enum(["admin", "member", "viewer"]).optional().default("member"),
    }, async ({ action, member_id, ...rest }) => {
        if (action === "remove") {
            if (!member_id)
                throw new Error("member_id is required for remove");
            await client.delete(`/workspaces/${ws}/members/${member_id}`);
            return { content: [{ type: "text", text: "Member removed." }] };
        }
        const data = await client.post(`/workspaces/${ws}/members`, rest);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
}
