import type { AuthRequest, OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { Hono } from "hono";
import { createClient } from "@supabase/supabase-js";
import type { McpAuthProps } from "./server.ts";
import { mintMcpAccessToken } from "./mcp-token.ts";
import {
  OAuthError,
  addApprovedClient,
  bindStateToSession,
  createOAuthState,
  generateCSRFProtection,
  isClientApproved,
  markOAuthStateComplete,
  renderApprovalDialog,
  validateCSRFToken,
  validateOAuthState,
} from "./oauth-utils.ts";

type AuthEnv = Env & { OAUTH_PROVIDER: OAuthHelpers };

const app = new Hono<{ Bindings: AuthEnv }>();

function appOrigin(request: Request) {
  return new URL(request.url).origin;
}

function redirectToConnect(request: Request, stateToken: string, headers: Record<string, string> = {}) {
  const origin = appOrigin(request);
  return new Response(null, {
    status: 302,
    headers: {
      ...headers,
      Location: `${origin}/connect/mcp?st=${encodeURIComponent(stateToken)}`,
    },
  });
}

async function beginConnectFlow(request: Request, env: AuthEnv, oauthReqInfo: AuthRequest) {
  const { stateToken } = await createOAuthState(oauthReqInfo, env.OAUTH_KV);
  const { setCookie: sessionBindingCookie } = await bindStateToSession(stateToken);
  return redirectToConnect(request, stateToken, { "Set-Cookie": sessionBindingCookie });
}

app.get("/authorize", async (c) => {
  let oauthReqInfo: AuthRequest;
  try {
    oauthReqInfo = await c.env.OAUTH_PROVIDER.parseAuthRequest(c.req.raw);
  } catch {
    return Response.redirect(`${appOrigin(c.req.raw)}/connect`, 302);
  }
  const { clientId } = oauthReqInfo;
  if (!clientId) {
    return Response.redirect(`${appOrigin(c.req.raw)}/connect`, 302);
  }

  if (await isClientApproved(c.req.raw, clientId, c.env.COOKIE_ENCRYPTION_KEY)) {
    return beginConnectFlow(c.req.raw, c.env, oauthReqInfo);
  }

  const { token: csrfToken, setCookie } = generateCSRFProtection();
  return renderApprovalDialog(c.req.raw, {
    client: await c.env.OAUTH_PROVIDER.lookupClient(clientId),
    csrfToken,
    server: {
      description:
        "Connect your AI client to your encrypted Ainiconva sessions. You will sign in with your Ainiconva account next.",
      logo: `${appOrigin(c.req.raw)}/favicon.svg`,
      name: "Ainiconva MCP",
    },
    setCookie,
    state: { oauthReqInfo },
  });
});

app.post("/authorize", async (c) => {
  try {
    const formData = await c.req.raw.formData();
    validateCSRFToken(formData, c.req.raw);

    const encodedState = formData.get("state");
    if (!encodedState || typeof encodedState !== "string") {
      return c.text("Missing state in form data", 400);
    }

    let state: { oauthReqInfo?: AuthRequest };
    try {
      state = JSON.parse(atob(encodedState)) as { oauthReqInfo?: AuthRequest };
    } catch {
      return c.text("Invalid state data", 400);
    }

    if (!state.oauthReqInfo?.clientId) {
      return c.text("Invalid request", 400);
    }

    const approvedClientCookie = await addApprovedClient(
      c.req.raw,
      state.oauthReqInfo.clientId,
      c.env.COOKIE_ENCRYPTION_KEY,
    );
    const { stateToken } = await createOAuthState(state.oauthReqInfo, c.env.OAUTH_KV);
    const { setCookie: sessionBindingCookie } = await bindStateToSession(stateToken);

    const headers = new Headers();
    headers.append("Set-Cookie", approvedClientCookie);
    headers.append("Set-Cookie", sessionBindingCookie);
    headers.set("Location", `${appOrigin(c.req.raw)}/connect/mcp?st=${encodeURIComponent(stateToken)}`);

    return new Response(null, { status: 302, headers });
  } catch (error) {
    if (error instanceof OAuthError) {
      return error.toResponse();
    }
    const message = error instanceof Error ? error.message : "Internal server error";
    return c.text(`Internal server error: ${message}`, 500);
  }
});

async function verifySupabaseSession(env: AuthEnv, accessToken: string) {
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !anonKey) {
    throw new OAuthError("server_error", "Supabase is not configured on this Worker", 500);
  }

  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    throw new OAuthError("invalid_grant", "Sign in to Ainiconva and try again", 401);
  }
  return { user: data.user, accessToken };
}

app.post("/oauth/complete-supabase", async (c) => {
  try {
    const auth = c.req.header("Authorization") ?? "";
    const accessToken = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!accessToken) {
      throw new OAuthError("invalid_request", "Missing Authorization header", 401);
    }

    let body: { stateToken?: string };
    try {
      body = (await c.req.json()) as { stateToken?: string };
    } catch {
      throw new OAuthError("invalid_request", "Invalid JSON body", 400);
    }

    const stateToken = body.stateToken?.trim();
    if (!stateToken) {
      throw new OAuthError("invalid_request", "Missing stateToken", 400);
    }

    const validateUrl = new URL(c.req.url);
    validateUrl.searchParams.set("state", stateToken);
    const { oauthReqInfo, clearCookie, alreadyCompletedRedirect } = await validateOAuthState(
      new Request(validateUrl, { headers: c.req.raw.headers }),
      c.env.OAUTH_KV,
    );

    if (alreadyCompletedRedirect) {
      const headers = new Headers({ Location: alreadyCompletedRedirect, "Content-Type": "application/json" });
      if (clearCookie) headers.append("Set-Cookie", clearCookie);
      return new Response(JSON.stringify({ redirectTo: alreadyCompletedRedirect }), { status: 200, headers });
    }

    if (!oauthReqInfo?.clientId) {
      throw new OAuthError("invalid_request", "Invalid OAuth request data", 400);
    }

    const { user } = await verifySupabaseSession(c.env, accessToken);
    const email = user.email ?? "";
    const label = email || user.id;
    const supabaseUrl = c.env.VITE_SUPABASE_URL;
    const anonKey = c.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !anonKey) {
      throw new OAuthError("server_error", "Supabase is not configured on this Worker", 500);
    }
    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });
    let clientLabel = oauthReqInfo.clientId;
    try {
      const info = await c.env.OAUTH_PROVIDER.lookupClient(oauthReqInfo.clientId);
      if (info?.clientName?.trim()) clientLabel = info.clientName.trim();
    } catch {
      /* use client id */
    }
    const mcpAccessToken = await mintMcpAccessToken(userClient, clientLabel);

    const { redirectTo } = await c.env.OAUTH_PROVIDER.completeAuthorization({
      metadata: { label },
      props: {
        accessToken: mcpAccessToken,
        email,
        userId: user.id,
      } satisfies McpAuthProps,
      request: oauthReqInfo,
      scope: oauthReqInfo.scope,
      userId: user.id,
    });

    await markOAuthStateComplete(c.env.OAUTH_KV, stateToken, redirectTo);

    const headers = new Headers({ Location: redirectTo, "Content-Type": "application/json" });
    if (clearCookie) {
      headers.append("Set-Cookie", clearCookie);
    }

    return new Response(JSON.stringify({ redirectTo }), { status: 200, headers });
  } catch (error) {
    if (error instanceof OAuthError) {
      return error.toResponse();
    }
    const message = error instanceof Error ? error.message : "Internal server error";
    return c.json({ error: message }, 500);
  }
});

export { app as authHandler };
