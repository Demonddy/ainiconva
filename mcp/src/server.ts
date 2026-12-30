import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { attachLocalFiles } from "./attachLocalFiles.js";
import { createApiClient } from "./apiClient.js";
import { registerAiniconvaTools } from "./registerTools.js";

/** Legacy stdio server using PAT / env vars (CI only). */
export async function runLocalMcpServer() {
  const token = process.env.AINICONVA_TOKEN ?? "";
  const apiUrl = process.env.AINICONVA_URL ?? "";
  if (!token || !apiUrl) {
    console.error("Set AINICONVA_TOKEN and AINICONVA_URL");
    process.exit(1);
  }

  const server = new McpServer({
    name: "ainiconva",
    version: "0.5.0",
  });

  registerAiniconvaTools(server, createApiClient(apiUrl, token), { attachLocalFiles });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
