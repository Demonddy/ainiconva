import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initI18n } from "./i18n";
import { loadRuntimeEnv } from "./lib/runtimeEnv";
import { registerServiceWorker } from "./lib/registerServiceWorker";
import "./index.css";

/** Vite injects this in an inline script. Some embedded browsers skip inline scripts, and then every JSX module throws before paint. */
async function ensureReactPreamble() {
  if (!import.meta.env.DEV) return;
  const win = window as Window & {
    __vite_plugin_react_preamble_installed__?: boolean;
    $RefreshReg$?: () => void;
    $RefreshSig$?: () => (type: unknown) => unknown;
  };
  if (win.__vite_plugin_react_preamble_installed__) return;
  const specifier = "/@react-refresh";
  const runtime = (await import(/* @vite-ignore */ specifier)) as {
    default: { injectIntoGlobalHook: (target: Window) => void };
  };
  runtime.default.injectIntoGlobalHook(window);
  win.$RefreshReg$ = () => {};
  win.$RefreshSig$ = () => (type) => type;
  win.__vite_plugin_react_preamble_installed__ = true;
}

async function bootstrap() {
  await loadRuntimeEnv();
  await initI18n();
  await ensureReactPreamble();
  registerServiceWorker();
  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap().catch((error: unknown) => {
  const root = document.getElementById("root");
  if (!root) return;
  const message = error instanceof Error ? error.message : String(error);
  root.replaceChildren(Object.assign(document.createElement("pre"), { textContent: message }));
});
