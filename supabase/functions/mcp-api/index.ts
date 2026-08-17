import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^ain_live_[0-9a-f]{64}$/;
const MAX_MESSAGES = 1000;
const MAX_CONTENT = 100_000;

type Role = "system" | "user" | "assistant";

type IncomingMessage = {
  role: Role;
  content: string;
  model?: string;
  created_at?: string;
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function slugify(title: string) {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "session";
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function parseMessages(value: unknown): IncomingMessage[] {
  if (!Array.isArray(value)) throw new Error("messages must be an array");
  if (value.length < 1 || value.length > MAX_MESSAGES) {
    throw new Error(`messages must contain 1–${MAX_MESSAGES} items`);
  }
  return value.map((item, index) => {
    const rec = asRecord(item);
    const role = rec?.role;
    const content = typeof rec?.content === "string" ? rec.content.trim() : "";
    if (role !== "system" && role !== "user" && role !== "assistant") {
      throw new Error(`Invalid role at ${index}`);
    }
    if (!content || content.length > MAX_CONTENT) {
      throw new Error(`Invalid content at ${index}`);
    }
    const model = typeof rec?.model === "string" ? rec.model.slice(0, 80) : undefined;
    return { role, content, model };
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "POST only" });

  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!TOKEN_RE.test(token)) return json(401, { error: "Invalid access token" });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json(500, { error: "Server misconfigured" });

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const { data: allowed, error: rateError } = await admin.rpc("hit_rate_limit", {
    p_bucket: `mcp:${token.slice(0, 24)}:${ip}`,
    p_limit: 60,
    p_window_seconds: 60,
  });
  if (rateError) return json(500, { error: "Rate limit failed" });
  if (!allowed) return json(429, { error: "Too many requests" });

  const { data: userId, error: verifyError } = await admin.rpc("verify_access_token", {
    p_token: token,
  });
  if (verifyError || !userId || typeof userId !== "string") {
    return json(401, { error: "Unauthorized" });
  }

  let payload: Record<string, unknown>;
  try {
    payload = asRecord(await req.json()) ?? {};
  } catch {
    return json(400, { error: "Invalid JSON" });
  }

  const action = payload.action;
  try {
    switch (action) {
      case "list_sessions": {
        const { data, error } = await admin
          .from("session_list")
          .select("id, title, slug, source_platform, source_model, status, message_count, kept, updated_at, created_at")
          .eq("user_id", userId)
          .order("updated_at", { ascending: false })
          .limit(100);
        if (error) throw error;
        return json(200, { sessions: data ?? [] });
      }
      case "get_session":
      case "pull_session": {
        const id = typeof payload.id === "string" ? payload.id : "";
        if (!UUID_RE.test(id)) return json(400, { error: "id required" });
        const { data: session, error: sErr } = await admin
          .from("sessions")
          .select("*")
          .eq("id", id)
          .eq("user_id", userId)
          .maybeSingle();
        if (sErr) throw sErr;
        if (!session) return json(404, { error: "Session not found" });
        const { data: messages, error: mErr } = await admin
          .from("messages")
          .select("role, content, model, seq, created_at")
          .eq("session_id", id)
          .eq("user_id", userId)
          .order("seq");
        if (mErr) throw mErr;
        return json(200, {
          format: "ainiconva/v1",
          id: session.id,
          title: session.title,
          source: { platform: session.source_platform, model: session.source_model },
          messages: messages ?? [],
        });
      }
      case "search_sessions": {
        const query = typeof payload.query === "string" ? payload.query.trim().slice(0, 120) : "";
        if (query.length < 2) return json(400, { error: "query too short" });
        const like = `%${query.replaceAll("%", "").replaceAll("_", "")}%`;
        const { data: titleHits, error: tErr } = await admin
          .from("sessions")
          .select("id, title, source_model, source_platform, updated_at")
          .eq("user_id", userId)
          .ilike("title", like)
          .limit(30);
        if (tErr) throw tErr;
        const { data: contentHits, error: cErr } = await admin
          .from("messages")
          .select("session_id, content")
          .eq("user_id", userId)
          .ilike("content", like)
          .limit(40);
        if (cErr) throw cErr;
        const ids = new Set((titleHits ?? []).map((s) => s.id));
        for (const row of contentHits ?? []) ids.add(row.session_id);
        return json(200, {
          sessions: titleHits ?? [],
          message_hits: (contentHits ?? []).map((row) => ({
            session_id: row.session_id,
            snippet: String(row.content).slice(0, 240),
          })),
          matched_ids: [...ids],
        });
      }
      case "push_session": {
        const title = typeof payload.title === "string" ? payload.title.trim().slice(0, 200) : "";
        if (!title) return json(400, { error: "title required" });
        const messages = parseMessages(payload.messages);
        const platform =
          typeof payload.source_platform === "string"
            ? payload.source_platform.slice(0, 40)
            : "mcp";
        const model =
          typeof payload.source_model === "string" ? payload.source_model.slice(0, 80) : null;
        let sessionId = typeof payload.id === "string" && UUID_RE.test(payload.id) ? payload.id : null;

        if (sessionId) {
          const { data: existing, error: eErr } = await admin
            .from("sessions")
            .select("id")
            .eq("id", sessionId)
            .eq("user_id", userId)
            .maybeSingle();
          if (eErr) throw eErr;
          if (!existing) return json(404, { error: "Session not found" });
          const { error: uErr } = await admin
            .from("sessions")
            .update({ title, source_platform: platform, source_model: model })
            .eq("id", sessionId)
            .eq("user_id", userId);
          if (uErr) throw uErr;
        } else {
          const { data: created, error: cErr } = await admin
            .from("sessions")
            .insert({
              user_id: userId,
              title,
              slug: slugify(title),
              source_platform: platform,
              source_model: model,
            })
            .select("id")
            .single();
          if (cErr) throw cErr;
          sessionId = created.id;
        }

        const { error: dErr } = await admin
          .from("messages")
          .delete()
          .eq("session_id", sessionId)
          .eq("user_id", userId);
        if (dErr) throw dErr;

        const rows = messages.map((m, seq) => ({
          session_id: sessionId,
          user_id: userId,
          role: m.role,
          content: m.content,
          model: m.model ?? null,
          seq,
        }));
        const { error: iErr } = await admin.from("messages").insert(rows);
        if (iErr) throw iErr;
        return json(200, { id: sessionId, pushed: true, message_count: rows.length });
      }
      case "merge_sessions": {
        const sourceId = typeof payload.source_id === "string" ? payload.source_id : "";
        const targetId = typeof payload.target_id === "string" ? payload.target_id : "";
        const title =
          typeof payload.title === "string" && payload.title.trim()
            ? payload.title.trim().slice(0, 200)
            : "Merged session";
        if (!UUID_RE.test(sourceId) || !UUID_RE.test(targetId) || sourceId === targetId) {
          return json(400, { error: "source_id and target_id required" });
        }
        const { data: leftMsgs, error: lErr } = await admin
          .from("messages")
          .select("role, content, model, created_at")
          .eq("session_id", sourceId)
          .eq("user_id", userId)
          .order("seq");
        if (lErr) throw lErr;
        const { data: rightMsgs, error: rErr } = await admin
          .from("messages")
          .select("role, content, model, created_at")
          .eq("session_id", targetId)
          .eq("user_id", userId)
          .order("seq");
        if (rErr) throw rErr;
        if (!leftMsgs?.length && !rightMsgs?.length) return json(404, { error: "Nothing to merge" });
        const { data: created, error: cErr } = await admin
          .from("sessions")
          .insert({
            user_id: userId,
            title,
            slug: slugify(title),
            source_platform: "ainiconva",
            parent_id: sourceId,
          })
          .select("id")
          .single();
        if (cErr) throw cErr;
        const combined = [...(leftMsgs ?? []), ...(rightMsgs ?? [])];
        const rows = combined.map((m, seq) => ({
          session_id: created.id,
          user_id: userId,
          role: m.role,
          content: m.content,
          model: m.model,
          seq,
        }));
        if (rows.length) {
          const { error: iErr } = await admin.from("messages").insert(rows);
          if (iErr) throw iErr;
        }
        return json(200, { id: created.id, merged: true, message_count: rows.length });
      }
      case "keep_session": {
        const id = typeof payload.id === "string" ? payload.id : "";
        const keep = payload.keep !== false;
        if (!UUID_RE.test(id)) return json(400, { error: "id required" });
        const { data: existing, error: eErr } = await admin
          .from("sessions")
          .select("id")
          .eq("id", id)
          .eq("user_id", userId)
          .maybeSingle();
        if (eErr) throw eErr;
        if (!existing) return json(404, { error: "Session not found" });
        if (keep) {
          const { error } = await admin.from("keeps").upsert({ user_id: userId, session_id: id });
          if (error) throw error;
          await admin.from("sessions").update({ status: "kept" }).eq("id", id).eq("user_id", userId);
        } else {
          const { error } = await admin.from("keeps").delete().eq("user_id", userId).eq("session_id", id);
          if (error) throw error;
          await admin.from("sessions").update({ status: "active" }).eq("id", id).eq("user_id", userId);
        }
        return json(200, { id, kept: keep });
      }
      default:
        return json(400, { error: "Unknown action" });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Request failed";
    return json(400, { error: message });
  }
});
