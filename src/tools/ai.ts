import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { VectorClient } from "../client.js";

export function registerAiTools(server: McpServer, client: VectorClient): void {
  const ws = client.wsId;

  server.tool(
    "vector_ask",
    "Ask the Vector AI agent a question about the workspace — project status, team health, decisions, blockers, next steps. Vector has full context of all threads and activity.",
    {
      message: z.string().describe("Your question or request"),
      session_id: z.string().optional().describe("Provide a session_id to continue a previous conversation"),
    },
    async ({ message, session_id }) => {
      const data = await client.post(`/workspaces/${ws}/vector/chat`, {
        message,
        session_id,
        history: [],
      });
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );
}
