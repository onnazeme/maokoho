import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {
  isLoopbackAddress,
  saveBystanderLocationCatalog,
  saveDeveloperTextChanges,
} from "./tools/developer-text-writer.mjs";

const runtimeProcess = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: "developer-text-editor",
      apply: "serve",
      configureServer(server) {
        server.middlewares.use("/__developer-bystanders/save", (request, response, next) => {
          const developerRequest = request as unknown as {
            method?: string;
            socket: { remoteAddress?: string };
            on: (event: string, listener: (value?: string | Uint8Array) => void) => void;
          };
          if (developerRequest.method !== "POST") return next();
          if (!isLoopbackAddress(developerRequest.socket.remoteAddress)) {
            response.statusCode = 403;
            response.end(JSON.stringify({ error: "ローカル PC からのみ保存できます。" }));
            return;
          }
          let body = "";
          developerRequest.on("data", (chunk) => { body += String(chunk); });
          developerRequest.on("end", async () => {
            try {
              await saveBystanderLocationCatalog(JSON.parse(body));
              response.setHeader("content-type", "application/json");
              response.end(JSON.stringify({ ok: true }));
            } catch (error) {
              response.statusCode = 400;
              response.setHeader("content-type", "application/json");
              response.end(JSON.stringify({ error: error instanceof Error ? error.message : "保存に失敗しました。" }));
            }
          });
        });
        server.middlewares.use("/__developer-text/save", (request, response, next) => {
          const developerRequest = request as unknown as {
            method?: string;
            socket: { remoteAddress?: string };
            on: (event: string, listener: (value?: string | Uint8Array) => void) => void;
          };
          if (developerRequest.method !== "POST") return next();
          if (!isLoopbackAddress(developerRequest.socket.remoteAddress)) {
            response.statusCode = 403;
            response.end(JSON.stringify({ error: "ローカル PC からのみ保存できます。" }));
            return;
          }
          let body = "";
          developerRequest.on("data", (chunk) => { body += String(chunk); });
          developerRequest.on("end", async () => {
            try {
              const payload = JSON.parse(body);
              await saveDeveloperTextChanges(payload.changes);
              response.setHeader("content-type", "application/json");
              response.end(JSON.stringify({ ok: true }));
            } catch (error) {
              response.statusCode = 400;
              response.setHeader("content-type", "application/json");
              response.end(JSON.stringify({ error: error instanceof Error ? error.message : "保存に失敗しました。" }));
            }
          });
        });
      },
    },
  ],
  base: runtimeProcess.process?.env?.GITHUB_ACTIONS ? "/maokoho/" : "/",
});
