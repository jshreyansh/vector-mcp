import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { VectorClient } from "../client.js";

export function registerRelationTools(server: McpServer, client: VectorClient): void {
  const ws = client.wsId;

  server.tool(
    "vector_add_relation",
    "Link any two work items (threads or subtasks) with a typed relation. Use 'blocks' when one item must be resolved before another can proceed, 'relates_to' for general context links, and 'duplicate_of' for duplicate tracking.",
    {
      from_type: z.enum(["thread", "subtask"]).describe("Type of the source item"),
      from_id: z.string().describe("ID of the source item"),
      relation_type: z.enum(["blocks", "relates_to", "duplicate_of"]),
      to_type: z.enum(["thread", "subtask"]).describe("Type of the target item"),
      to_id: z.string().describe("ID of the target item"),
      thread_id: z.string().optional().describe("Required when from_type is 'subtask' — the parent thread ID"),
    },
    async ({ from_type, from_id, relation_type, to_type, to_id, thread_id }) => {
      let url: string;
      if (from_type === "thread") {
        url = `/workspaces/${ws}/threads/${from_id}/relations`;
      } else {
        if (!thread_id) throw new Error("thread_id is required when from_type is 'subtask'");
        url = `/workspaces/${ws}/threads/${thread_id}/tasks/${from_id}/relations`;
      }
      const data = await client.post(url, { relation_type, to_type, to_id });
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "vector_remove_relation",
    "Remove a typed relation between two work items by relation ID.",
    {
      from_type: z.enum(["thread", "subtask"]).describe("Type of the source item"),
      from_id: z.string().describe("ID of the source item"),
      relation_id: z.string().describe("ID of the relation to remove"),
      thread_id: z.string().optional().describe("Required when from_type is 'subtask' — the parent thread ID"),
    },
    async ({ from_type, from_id, relation_id, thread_id }) => {
      let url: string;
      if (from_type === "thread") {
        url = `/workspaces/${ws}/threads/${from_id}/relations/${relation_id}`;
      } else {
        if (!thread_id) throw new Error("thread_id is required when from_type is 'subtask'");
        url = `/workspaces/${ws}/threads/${thread_id}/tasks/${from_id}/relations/${relation_id}`;
      }
      const data = await client.delete(url);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );
}
