import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { VectorClient } from "./client.js";
import { registerProjectTools } from "./tools/projects.js";
import { registerEpicTools } from "./tools/epics.js";
import { registerThreadTools } from "./tools/threads.js";
import { registerSubtaskTools } from "./tools/subtasks.js";
import { registerActivityTools } from "./tools/activity.js";
import { registerStandupTools } from "./tools/standup.js";
import { registerVisibilityTools } from "./tools/visibility.js";
import { registerAiTools } from "./tools/ai.js";
import { registerRelationTools } from "./tools/relations.js";
import { registerSubscriptionTools } from "./tools/subscriptions.js";

export async function main(): Promise<void> {
  const client = new VectorClient();

  const server = new McpServer({
    name: "vector",
    version: "0.1.0",
  });

  registerProjectTools(server, client);
  registerEpicTools(server, client);
  registerThreadTools(server, client);
  registerSubtaskTools(server, client);
  registerActivityTools(server, client);
  registerStandupTools(server, client);
  registerVisibilityTools(server, client);
  registerAiTools(server, client);
  registerRelationTools(server, client);
  registerSubscriptionTools(server, client);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

if (process.argv[1]?.endsWith("index.js")) {
  main().catch((err) => {
    process.stderr.write(`Vector MCP error: ${err.message}\n`);
    process.exit(1);
  });
}
