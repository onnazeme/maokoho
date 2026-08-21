export function assetUrl(path: string) {
  const runtimeImportMeta = import.meta as ImportMeta & {
    env?: { BASE_URL?: string };
  };
  const base = runtimeImportMeta.env?.BASE_URL ?? "/";
  return `${base}${path.replace(/^\/+/, "")}`;
}
