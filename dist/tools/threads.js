"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerThreadTools = registerThreadTools;
const zod_1 = require("zod");
function registerThreadTools(server, client) {
    const ws = client.wsId;
    server.tool("vector_list_threads", "List threads in the workspace. Filter by project, status, assignee, tab, or search keyword. Use tab=blocked to see all blocked threads across all projects.", {
        project_id: zod_1.z.string().optional().describe("Filter by project ID"),
        epic_id: zod_1.z.string().optional().describe("Filter to threads under a single epic — get epic_id from vector_list_epics"),
        status: zod_1.z.enum(["Backlog", "Ready", "In Progress", "Blocked", "In Review", "Done", "Deployed"]).optional(),
        tab: zod_1.z.enum(["active", "in_progress", "backlog", "blocked", "review", "done", "deployed"]).optional(),
        driver_member_id: zod_1.z.string().optional().describe("Filter by the thread driver (assignee)"),
        contributor_member_id: zod_1.z.string().optional().describe("Filter by a contributing member"),
        for_member_id: zod_1.z.string().optional().describe("Filter threads where this member is driver or contributor"),
        search: zod_1.z.string().optional().describe("Keyword search across title, key, and summary"),
        priority: zod_1.z.enum(["Critical", "High", "Medium", "Low"]).optional(),
        due_before: zod_1.z.string().optional().describe("ISO date e.g. 2026-06-30 — only threads with due_date on or before this"),
        page: zod_1.z.number().optional().default(1),
        per_page: zod_1.z.number().optional().default(20),
    }, async (args) => {
        const params = {
            project_id: args.project_id,
            epic_id: args.epic_id,
            status: args.status,
            tab: args.tab,
            driver_member_id: args.driver_member_id,
            contributor_member_id: args.contributor_member_id,
            for_member_id: args.for_member_id,
            search: args.search,
            priority: args.priority,
            due_before: args.due_before,
            page: args.page,
            per_page: args.per_page,
        };
        const data = await client.get(`/workspaces/${ws}/threads/page`, params);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_get_thread", "Get full thread detail — includes subtasks, contributors, activity log, linked PRs, and timeline.", { thread_id: zod_1.z.string().describe("Thread ID") }, async ({ thread_id }) => {
        const data = await client.get(`/workspaces/${ws}/threads/${thread_id}`);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_create_thread", "Create a new thread (the main unit of work) inside a project. All fields — status, priority, task_type, epic_id, due_date, contributor_member_ids — are applied at creation time. No need to follow up with update_thread. Use vector_list_projects to get project_id and vector_get_team to get member IDs before calling this.", {
        project_id: zod_1.z.string().describe("Project ID — get from vector_list_projects"),
        epic_id: zod_1.z.string().optional().describe("Epic ID to group this thread under — get from vector_list_epics. Optional; a thread can exist without an epic."),
        driver_member_id: zod_1.z.string().describe("Member ID of the person driving this thread — get from vector_get_team"),
        title: zod_1.z.string().describe("Thread title"),
        description: zod_1.z.string().optional().describe("Optional description / context for the thread"),
        status: zod_1.z.enum(["Backlog", "Ready", "In Progress", "Blocked", "In Review", "Done", "Deployed"]).optional().default("In Progress"),
        priority: zod_1.z.enum(["Critical", "High", "Medium", "Low"]).optional().default("Medium"),
        task_type: zod_1.z.enum(["Feature", "Bug", "Design", "Research", "Ops"]).optional().default("Feature").describe("Issue type"),
        contributor_member_ids: zod_1.z.array(zod_1.z.string()).optional().describe("Member IDs of contributors — get from vector_get_team"),
        due_date: zod_1.z.string().optional().describe("Due date in YYYY-MM-DD format (e.g. 2026-06-17). Timezone-suffixed strings like 2026-06-17T00:00:00Z are also accepted. If omitted, Vector auto-sets it to 24 hours from creation."),
        docs_link: zod_1.z.string().optional(),
        design_link: zod_1.z.string().optional(),
        discussion_link: zod_1.z.string().optional(),
        tags: zod_1.z.array(zod_1.z.string()).optional(),
    }, async (args) => {
        const data = await client.post(`/workspaces/${ws}/threads`, args);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_update_thread", "Update a thread's fields. Pass multiple fields in a single call — status, priority, task_type, epic_id, due_date, driver, links, tags can all be changed at once. Only fields you include are updated; others are left unchanged.", {
        thread_id: zod_1.z.string().describe("Thread ID"),
        epic_id: zod_1.z.string().optional().describe("Epic ID to group this thread under — get from vector_list_epics"),
        title: zod_1.z.string().optional(),
        description: zod_1.z.string().optional(),
        status: zod_1.z.enum(["Backlog", "Ready", "In Progress", "Blocked", "In Review", "Done", "Deployed"]).optional(),
        priority: zod_1.z.enum(["Critical", "High", "Medium", "Low"]).optional(),
        task_type: zod_1.z.enum(["Feature", "Bug", "Design", "Research", "Ops"]).optional().describe("Issue type"),
        driver_member_id: zod_1.z.string().optional().describe("Member ID of the new driver"),
        due_date: zod_1.z.string().optional().describe("Due date in YYYY-MM-DD format (e.g. 2026-06-17). Timezone-suffixed strings like 2026-06-17T00:00:00Z are also accepted."),
        docs_link: zod_1.z.string().optional(),
        design_link: zod_1.z.string().optional(),
        discussion_link: zod_1.z.string().optional(),
        tags: zod_1.z.array(zod_1.z.string()).optional(),
        blocker_reason: zod_1.z.string().optional().describe("Set this to mark the thread as Blocked with a reason"),
    }, async ({ thread_id, ...rest }) => {
        const data = await client.patch(`/workspaces/${ws}/threads/${thread_id}`, rest);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_assign_contributor", "Set the contributors on a thread. Replaces the entire contributor list — include all members you want as contributors, not just the new one. Use vector_get_thread first to see current contributors if you only want to add/remove one.", {
        thread_id: zod_1.z.string().describe("Thread ID"),
        contributor_member_ids: zod_1.z.array(zod_1.z.string()).describe("Full replacement list of contributor member IDs — omitting a current contributor removes them"),
    }, async ({ thread_id, contributor_member_ids }) => {
        const data = await client.patch(`/workspaces/${ws}/threads/${thread_id}`, { contributor_member_ids });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
    server.tool("vector_search", "Semantic search across projects, threads, subtasks, and activity. Returns matching threads.", {
        query: zod_1.z.string().min(1).describe("Search keyword or phrase — must not be empty"),
        project_id: zod_1.z.string().optional().describe("Limit search to a specific project"),
        status: zod_1.z.enum(["Backlog", "Ready", "In Progress", "Blocked", "In Review", "Done", "Deployed"]).optional(),
        page: zod_1.z.number().optional().default(1),
        per_page: zod_1.z.number().optional().default(20),
    }, async ({ query, project_id, status, page, per_page }) => {
        const data = await client.get(`/workspaces/${ws}/threads/page`, {
            search: query,
            project_id,
            status,
            page,
            per_page,
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    });
}
