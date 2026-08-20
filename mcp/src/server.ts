import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createApiClient } from "./apiClient.js";
import { registerAiniconvaTools } from "./registerTools.js";
import { resolveAuthFromEnvOrDisk } from "./login.js";

export async function runMcpServer() {
  const { token, apiUrl } = await resolveAuthFromEnvOrDisk();

  const server = new McpServer({
    name: "ainiconva",
    version: "0.3.0",
  });

  registerAiniconvaTools(server, createApiClient(apiUrl, token));

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
