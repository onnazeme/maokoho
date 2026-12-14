import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {
  isLoopbackAddress,
  readDeveloperPortrait,
  saveBystanderLocationCatalog,
  saveDestinationLayout,
  saveDeveloperTextChanges,
  saveDeveloperPortrait,
} from "./tools/developer-text-writer.mjs";

const runtimeProcess = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
};
const phase8AuthorEditor = runtimeProcess.process?.env?.PHASE8_AUTHOR_EDITOR === "1";

function isSameOriginLoopback(request: {
  headers: { origin?: string; host?: string };
  socket: { remoteAddress?: string; localAddress?: string };
}) {
  const { origin, host } = request.headers;
  if (!origin || !host || origin !== `http://${host}`) return false;
  if (!isLoopbackAddress(request.socket.remoteAddress) || !isLoopbackAddress(request.socket.localAddress)) return false;
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/u.test(host);
}

export default defineConfig({
  server: phase8AuthorEditor ? { host: "127.0.0.1", port: 5238, strictPort: true } : undefined,
  define: {
    __LOCAL_QA_PANEL__: JSON.stringify(runtimeProcess.process?.env?.PHASE7_LOCAL_QA_PANEL === "1"),
    __PHASE8_PORTRAIT_EDITOR__: JSON.stringify(phase8AuthorEditor),
  },
  plugins: [
    react(),
    {
      name: "developer-text-editor",
      apply: "serve",
      configureServer(server) {
        if (phase8AuthorEditor) server.middlewares.use((incoming, response, next) => {
          const request = incoming as unknown as {
            url?: string;
            method?: string;
            headers: { host?: string };
            socket: { remoteAddress?: string; localAddress?: string };
          };
          if (request.url !== "/seed" || request.method !== "GET") return next();
          if (request.headers.host !== "127.0.0.1:5238"
            || !isLoopbackAddress(request.socket.remoteAddress)
            || !isLoopbackAddress(request.socket.localAddress)) {
            response.statusCode = 403;
            response.end();
            return;
          }
          response.setHeader("Content-Type", "text/html; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(`<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
            <title>Phase 8 作者驗收</title><h1>Phase 8 作者驗收</h1>
            <p>此頁只會在這個本機來源完全沒有存檔資料時建立合成槽位。</p>
            <button id="seed" disabled>建立合成存檔</button>
            <p id="seed-status" role="status"></p><p><a href="/">開啟遊戲</a></p>
            <script type="module" src="/scripts/phase8-local-seed.ts"></script></html>`);
        });
        if (phase8AuthorEditor) server.middlewares.use("/__developer-portrait", async (incoming, response, next) => {
          const request = incoming as unknown as Parameters<typeof isSameOriginLoopback>[0] & AsyncIterable<Uint8Array> & { method?: string };
          if (request.method !== "POST") return next();
          response.setHeader("Content-Type", "application/json");
          if (request.headers.host !== "127.0.0.1:5238" || !isSameOriginLoopback(request)) {
            response.statusCode = 403;
            response.end(JSON.stringify({ error: "作者用のローカル画面からのみ利用できます。" }));
            return;
          }
          try {
            let body = "";
            for await (const chunk of request) {
              body += String(chunk);
              if (body.length > 8192) throw new Error("表情のリクエストが大きすぎます。");
            }
            const payload = JSON.parse(body);
            if (payload?.action !== "read" && payload?.action !== "save") throw new Error("表情の操作が不正です。");
            const result = await (payload.action === "read" ? readDeveloperPortrait(payload) : saveDeveloperPortrait(payload));
            response.end(JSON.stringify(result));
          } catch (error) {
            response.statusCode = 400;
            response.end(JSON.stringify({ error: error instanceof Error ? error.message : "表情を読み書きできませんでした。" }));
          }
        });
        server.middlewares.use("/__developer-destinations/save", (request, response, next) => {
          const developerRequest = request as unknown as {
            method?: string;
            headers: { origin?: string; host?: string };
            socket: { remoteAddress?: string; localAddress?: string };
            on: (event: string, listener: (value?: string | Uint8Array) => void) => void;
          };
          if (developerRequest.method !== "POST") return next();
          if (!isSameOriginLoopback(developerRequest)) {
            response.statusCode = 403;
            response.end(JSON.stringify({ error: "ローカル PC からのみ保存できます。" }));
            return;
          }
          let body = "";
          developerRequest.on("data", (chunk) => { body += String(chunk); });
          developerRequest.on("end", async () => {
            try {
              await saveDestinationLayout(JSON.parse(body));
              response.setHeader("content-type", "application/json");
              response.end(JSON.stringify({ ok: true }));
            } catch (error) {
              response.statusCode = 400;
              response.setHeader("content-type", "application/json");
              response.end(JSON.stringify({ error: error instanceof Error ? error.message : "保存に失敗しました。" }));
            }
          });
        });
        server.middlewares.use("/__developer-bystanders/save", (request, response, next) => {
          const developerRequest = request as unknown as {
            method?: string;
            headers: { origin?: string; host?: string };
            socket: { remoteAddress?: string; localAddress?: string };
            on: (event: string, listener: (value?: string | Uint8Array) => void) => void;
          };
          if (developerRequest.method !== "POST") return next();
          if (!isSameOriginLoopback(developerRequest)) {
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
            headers: { origin?: string; host?: string };
            socket: { remoteAddress?: string; localAddress?: string };
            on: (event: string, listener: (value?: string | Uint8Array) => void) => void;
          };
          if (developerRequest.method !== "POST") return next();
          if (!isSameOriginLoopback(developerRequest)) {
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
