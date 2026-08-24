import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpAgent } from "agents/mcp";
import { createApiClient } from "../../mcp/src/apiClient.ts";
import { registerAiniconvaTools } from "../../mcp/src/registerTools.ts";

/** Encrypted into the MCP OAuth token and passed to the Durable Object as props. */
export type McpAuthProps = {
  userId: string;
  email: string;
  accessToken: string;
};

export class AiniconvaMCP extends McpAgent<Env, Record<string, never>, McpAuthProps> {
  server = new McpServer({
    name: "ainiconva",
    version: "0.5.0",
  });

  async init() {
    const props = this.props;
    if (!props?.accessToken) {
      throw new Error("Ainiconva MCP: missing Supabase access token in OAuth props");
    }
    const apiUrl = this.env.VITE_MCP_API_URL;
    if (!apiUrl) {
      throw new Error("Ainiconva MCP: VITE_MCP_API_URL is not configured on the Worker");
    }
    registerAiniconvaTools(this.server, createApiClient(apiUrl, props.accessToken));
  }
}
