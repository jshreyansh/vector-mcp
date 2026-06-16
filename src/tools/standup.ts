import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { VectorClient } from "../client.js";

export function registerStandupTools(server: McpServer, client: VectorClient): void {
  const ws = client.wsId;

  server.tool(
    "vector_post_standup",
    "Post your daily standup update. This upserts today's DailyUpdate record. Call once per day before starting work.",
    {
      content: z.string().describe("Your standup content — what you did yesterday, doing today, any blockers"),
      finalize: z
        .boolean()
        .optional()
        .default(false)
        .describe("Set true to mark the update as final (submitted)"),
    },
    async ({ content, finalize }) => {
      const data = await client.put(`/workspaces/${ws}/daily-updates/me/today`, {
        content,
        source: "vector",
        status: finalize ? "final" : "draft",
        finalize: finalize ?? false,
      });
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );
}
