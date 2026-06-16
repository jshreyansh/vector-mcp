import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { VectorClient } from "../client.js";

export function registerProjectTools(server: McpServer, client: VectorClient): void {
  const ws = client.wsId;

  server.tool(
    "vector_list_projects",
    "List all projects in the workspace with status, health metrics, and thread counts.",
    {},
    async () => {
      const data = await client.get(`/workspaces/${ws}/projects`);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_get_project",
    "Get a single project by ID — includes description, owner, status, thread health.",
    { project_id: z.string().describe("Project ID") },
    async ({ project_id }) => {
      const data = await client.get(`/workspaces/${ws}/projects/${project_id}`);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_create_project",
    "Create a new project. Key must be 2-8 uppercase letters/numbers starting with a letter (e.g. FE, AUTH2).",
    {
      key: z.string().describe("Project key (e.g. FE, AUTH2)"),
      name: z.string().describe("Project name"),
      description: z.string().optional().describe("Optional description"),
      owner_member_id: z.string().optional().describe("Member ID of the project owner"),
      status: z.enum(["Active", "Paused", "Archived"]).optional().default("Active"),
      color: z.string().optional().describe("Hex color e.g. #0278FC"),
      target_date: z.string().optional().describe("ISO 8601 date e.g. 2026-07-01"),
    },
    async (args) => {
      const data = await client.post(`/workspaces/${ws}/projects`, args);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_update_project",
    "Update a project's name, description, status, owner, target date, or color.",
    {
      project_id: z.string().describe("Project ID"),
      name: z.string().optional(),
      description: z.string().optional(),
      owner_member_id: z.string().optional(),
      status: z.enum(["Active", "Paused", "Archived"]).optional(),
      color: z.string().optional(),
      target_date: z.string().optional().describe("ISO 8601 date or null to clear"),
    },
    async ({ project_id, ...rest }) => {
      const data = await client.patch(`/workspaces/${ws}/projects/${project_id}`, rest);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_add_member",
    "Invite a new member to the workspace or remove an existing member by ID.",
    {
      action: z.enum(["add", "remove"]).describe("add to invite, remove to delete"),
      member_id: z.string().optional().describe("Required for remove"),
      name: z.string().optional().describe("Required for add"),
      email: z.string().optional().describe("Required for add"),
      role: z.string().optional().describe("Job title e.g. Frontend Engineer"),
      team: z.string().optional().describe("Team name e.g. Engineering"),
      workspace_role: z.enum(["admin", "member", "viewer"]).optional().default("member"),
    },
    async ({ action, member_id, ...rest }) => {
      if (action === "remove") {
        if (!member_id) throw new Error("member_id is required for remove");
        await client.delete(`/workspaces/${ws}/members/${member_id}`);
        return { content: [{ type: "text", text: "Member removed." }] };
      }
      const data = await client.post(`/workspaces/${ws}/members`, rest);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );
}
