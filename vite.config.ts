import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const runtimeProcess = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
};

export default defineConfig({
  plugins: [react()],
  base: runtimeProcess.process?.env?.GITHUB_ACTIONS ? "/maokoho/" : "/",
});
