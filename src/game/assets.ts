declare global {
  interface ImportMeta {
    readonly env: {
      readonly BASE_URL: string;
      readonly DEV: boolean;
    };
  }
}

export function assetUrl(path: string) {
  let base = "/";
  try {
    base = import.meta.env.BASE_URL;
  } catch {
    // Node-based content validation does not provide Vite's import.meta.env.
  }
  return `${base}${path.replace(/^\/+/, "")}`;
}
