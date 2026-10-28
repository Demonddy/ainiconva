import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initI18n } from "./i18n";
import { loadRuntimeEnv } from "./lib/runtimeEnv";
import { registerServiceWorker } from "./lib/registerServiceWorker";
import "./index.css";

async function bootstrap() {
  await loadRuntimeEnv();
  await initI18n();
  registerServiceWorker();
  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap();
