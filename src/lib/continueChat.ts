import { conversationMessages, type SessionMessage } from "./format";
import { mcpApiBase } from "./sessionUrl";
import { supabase } from "./supabase";
import type { AiPreferences } from "./aiPreferences";
import { providerBaseUrl } from "./aiPreferences";
import { publicEnv } from "./runtimeEnv";
import { readJsonBody } from "./userFacingError";
import i18n from "../i18n";

export async function continueChat(input: {
  sessionId: string;
  prompt: string;
  prefs: AiPreferences;
  messages: SessionMessage[];
}): Promise<{ user: SessionMessage; assistant: SessionMessage }> {
  const { data: auth } = await supabase.auth.getSession();
  const accessToken = auth.session?.access_token;
  if (!accessToken) throw new Error(i18n.t("errors.signInRequired"));

  if (!input.prefs.apiKey.trim()) {
    throw new Error(i18n.t("errors.addApiKey"));
  }
  if (!input.prefs.model.trim()) {
    throw new Error(i18n.t("errors.chooseModel"));
  }
  const baseUrl = providerBaseUrl(input.prefs.provider, input.prefs.baseUrl);
  if (!baseUrl) {
    throw new Error(i18n.t("errors.customHttps"));
  }

  const res = await fetch(mcpApiBase(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      apikey: publicEnv().VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    body: JSON.stringify({
      action: "continue_chat",
      session_id: input.sessionId,
      prompt: input.prompt,
      model: input.prefs.model.trim(),
      api_key: input.prefs.apiKey.trim(),
      provider: input.prefs.provider,
      base_url: baseUrl,
      messages: conversationMessages(input.messages)
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  const body = await readJsonBody<{
    error?: string;
    user?: SessionMessage;
    assistant?: SessionMessage;
  }>(res);
  if (!res.ok) throw new Error(body.error || i18n.t("errors.couldNotContinueChat"));
  if (!body.user || !body.assistant) throw new Error(i18n.t("errors.invalidAiResponse"));

  return { user: body.user, assistant: body.assistant };
}
