import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { EditableTextEntry } from "./types";

interface RegistryValue {
  entries: EditableTextEntry[];
  setScope: (scopeId: string, entries: EditableTextEntry[]) => void;
  clearScope: (scopeId: string) => void;
}

const DeveloperTextRegistryContext = createContext<RegistryValue | null>(null);

function sameEntries(left: EditableTextEntry[], right: EditableTextEntry[]) {
  return left.length === right.length && left.every((entry, index) =>
    entry.id === right[index]?.id &&
    entry.value === right[index]?.value &&
    entry.label === right[index]?.label,
  );
}

export function DeveloperTextRegistryProvider({ children }: { children: ReactNode }) {
  const [scopes, setScopes] = useState<Record<string, EditableTextEntry[]>>({});
  const setScope = useCallback((scopeId: string, entries: EditableTextEntry[]) => {
    setScopes((current) => {
      if (sameEntries(current[scopeId] ?? [], entries)) return current;
      return { ...current, [scopeId]: entries };
    });
  }, []);
  const clearScope = useCallback((scopeId: string) => {
    setScopes((current) => {
      if (!(scopeId in current)) return current;
      const next = { ...current };
      delete next[scopeId];
      return next;
    });
  }, []);
  const value = useMemo<RegistryValue>(() => ({
    entries: Object.values(scopes).flat(),
    setScope,
    clearScope,
  }), [clearScope, scopes, setScope]);
  return <DeveloperTextRegistryContext.Provider value={value}>{children}</DeveloperTextRegistryContext.Provider>;
}

export function useEditableTextEntries(scopeId: string, entries: EditableTextEntry[]) {
  const registry = useContext(DeveloperTextRegistryContext);
  const setScope = registry?.setScope;
  const clearScope = registry?.clearScope;
  useEffect(() => {
    if (!setScope || !clearScope) return;
    setScope(scopeId, entries);
  }, [clearScope, entries, scopeId, setScope]);
  useEffect(() => {
    if (!clearScope) return;
    return () => clearScope(scopeId);
  }, [clearScope, scopeId]);
}

export function useDeveloperTextRegistry() {
  return useContext(DeveloperTextRegistryContext);
}

export function isLocalDeveloperTextAvailable() {
  if (!import.meta.env.DEV || typeof window === "undefined") return false;
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}
