import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { VectorClient } from "../client.js";

export function registerVisibilityTools(server: McpServer, client: VectorClient): void {
  const ws = client.wsId;

  server.tool(
    "vector_get_me",
    "Get the current authenticated user's member ID, name, role, and team. Use this first when you need to filter threads by the current user — pass the returned member_id to vector_list_threads as for_member_id to see only your threads. Also useful when you need to assign tasks or post activity as yourself.",
    {},
    async () => {
      const data = await client.get<{ member_id: string; member_name: string; my_thread_count: number; blocked_thread_count: number; has_standup_today: boolean }>(`/workspaces/${ws}/mcp/summary`);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            member_id: data.member_id,
            member_name: data.member_name,
            my_thread_count: data.my_thread_count,
            blocked_thread_count: data.blocked_thread_count,
            has_standup_today: data.has_standup_today,
            tip: "Use member_id as for_member_id in vector_list_threads to get only your threads.",
          }, null, 2),
        }],
      };
    }
  );

  server.tool(
    "vector_my_threads",
    "Get the current user's active threads and open subtasks in a single call — no need to call vector_get_me first. Use this when the user asks 'what are my tasks', 'what am I working on', or similar. Returns active threads (driving + contributing) and all open subtasks.",
    {
      include_done: z.boolean().optional().default(false).describe("Include Done threads (default false — only active)"),
    },
    async ({ include_done }) => {
      const summary = await client.get<{
        member_id: string;
        member_name: string;
        my_subtasks: Array<{
          id: string; thread_id: string; thread_title: string;
          title: string; status: string; due_date: string | null;
        }>;
        my_thread_count: number;
        blocked_thread_count: number;
        has_standup_today: boolean;
      }>(`/workspaces/${ws}/mcp/summary`);

      if (!summary.member_id) {
        return { content: [{ type: "text", text: JSON.stringify({ error: "No member profile found for this user." }, null, 2) }] };
      }

      const threadsData = await client.get<{ items: unknown[]; total: number }>(`/workspaces/${ws}/threads/page`, {
        for_member_id: summary.member_id,
        ...(include_done ? {} : { tab: "active" }),
        per_page: 50,
        page: 1,
      });

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            member_id: summary.member_id,
            member_name: summary.member_name,
            has_standup_today: summary.has_standup_today,
            active_thread_count: summary.my_thread_count,
            blocked_thread_count: summary.blocked_thread_count,
            threads: threadsData.items,
            open_subtasks: summary.my_subtasks,
          }, null, 2),
        }],
      };
    }
  );

  server.tool(
    "vector_my_summary",
    "Get your personal dashboard — open subtasks, thread count, blocked count, and whether you've posted a standup today. Good starting point at the beginning of a session.",
    {},
    async () => {
      const data = await client.get(`/workspaces/${ws}/mcp/summary`);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_workspace_context",
    "Get a condensed snapshot of the workspace — all project IDs/keys/names and all member IDs/names/roles. Call this first when you need to create threads, assign work, or reference projects by name. Returns projects and members in a single call.",
    {},
    async () => {
      const [projectsRaw, membersRaw] = await Promise.all([
        client.get<Array<{ id: string; key: string | null; name: string; status: string; color: string }>>(`/workspaces/${ws}/projects`),
        client.get<Array<{ id: string; name: string; role: string; team: string; email: string | null }>>(`/workspaces/${ws}/members`),
      ]);

      const projects = projectsRaw.map((p) => ({
        id: p.id,
        key: p.key,
        name: p.name,
        status: p.status,
        color: p.color,
      }));

      const members = membersRaw.map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        team: m.team,
        email: m.email,
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ projects, members }, null, 2),
          },
        ],
      };
    }
  );

  server.tool(
    "vector_list_blockers",
    "List all blocked threads across all projects. Use this for a morning blockers review or CTO visibility.",
    {
      project_id: z.string().optional().describe("Limit to a specific project"),
    },
    async ({ project_id }) => {
      const data = await client.get(`/workspaces/${ws}/threads/page`, {
        tab: "blocked",
        project_id,
        per_page: 50,
      });
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_get_deadlines",
    "Get threads with upcoming or overdue due dates. Useful for sprint planning and PM reviews.",
    {
      due_before: z.string().describe("Date in YYYY-MM-DD format — returns threads due on or before this date"),
      project_id: z.string().optional(),
      status: z
        .enum(["Backlog", "Ready", "In Progress", "Blocked", "In Review", "Done", "Deployed"])
        .optional(),
    },
    async ({ due_before, project_id, status }) => {
      const data = await client.get(`/workspaces/${ws}/threads/page`, {
        due_before,
        project_id,
        status,
        per_page: 50,
      });
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_team_load",
    "Get team capacity overview — each member's load score, utilization level, active thread count, blocked thread count, and whether they've submitted a standup today. Use for identifying overloaded or underutilized members.",
    {},
    async () => {
      const membersRaw = await client.get<Array<{
        id: string; name: string; role: string; team: string;
        load_score: number; utilization: string;
        active_threads: number; blocked_threads: number;
        has_update_today: boolean; today_focus: string | null;
      }>>(`/workspaces/${ws}/members`);

      const summary = membersRaw.map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        team: m.team,
        load_score: m.load_score,
        utilization: m.utilization,
        active_threads: m.active_threads,
        blocked_threads: m.blocked_threads,
        has_update_today: m.has_update_today,
        today_focus: m.today_focus,
      }));

      return { content: [{ type: "text", text: JSON.stringify(summary, null, 2) }] };
    }
  );

  server.tool(
    "vector_get_team",
    "Get full member profiles — IDs, names, roles, teams, emails, GitHub/Bitbucket usernames, recent commits, activity scores, and thread stats. Use when you need complete member context or integration details.",
    {},
    async () => {
      const data = await client.get(`/workspaces/${ws}/members`);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );
}
