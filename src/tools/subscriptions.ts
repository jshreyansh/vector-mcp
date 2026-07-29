import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { VectorClient } from "../client.js";

export function registerSubscriptionTools(server: McpServer, client: VectorClient): void {
  const ws = client.wsId;

  server.tool(
    "vector_list_subscribers",
    "List who is watching a Project or Epic, and whether the current user is subscribed. Watchers get a Teams DM whenever activity happens on the entity (status changes, new threads, blockers, posted notes).",
    {
      entity_type: z.enum(["project", "epic"]).describe("Watch scope — Project or Epic"),
      entity_id: z.string().describe("Project ID or Epic ID"),
    },
    async ({ entity_type, entity_id }) => {
      const data = await client.get(`/workspaces/${ws}/subscriptions`, { entity_type, entity_id });
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_subscribe",
    "Watch a Project or Epic — you'll get a Teams DM whenever activity happens on it (status changes, new threads added, blockers raised/resolved, notes posted). Project/Epic owners are auto-subscribed on creation; use this to watch something you don't own.",
    {
      entity_type: z.enum(["project", "epic"]).describe("Watch scope — Project or Epic"),
      entity_id: z.string().describe("Project ID or Epic ID"),
    },
    async ({ entity_type, entity_id }) => {
      const data = await client.post(`/workspaces/${ws}/subscriptions`, { entity_type, entity_id });
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_unsubscribe",
    "Stop watching a Project or Epic — you'll no longer get Teams DMs for activity on it.",
    {
      entity_type: z.enum(["project", "epic"]).describe("Watch scope — Project or Epic"),
      entity_id: z.string().describe("Project ID or Epic ID"),
    },
    async ({ entity_type, entity_id }) => {
      const params = new URLSearchParams({ entity_type, entity_id }).toString();
      const data = await client.delete(`/workspaces/${ws}/subscriptions?${params}`);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );
}
