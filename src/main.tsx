import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { loadRuntimeEnv } from "./lib/runtimeEnv";
import "./index.css";

async function bootstrap() {
  await loadRuntimeEnv();
  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap();
