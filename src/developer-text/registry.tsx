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
  applySavedValues: (values: Record<string, string>) => void;
  overrides: Readonly<Record<string, string>>;
}

const DeveloperTextRegistryContext = createContext<RegistryValue | null>(null);

function sameEntries(left: EditableTextEntry[], right: EditableTextEntry[]) {
  return left.length === right.length && left.every((entry, index) =>
    entry.id === right[index]?.id &&
    entry.value === right[index]?.value &&
    entry.label === right[index]?.label &&
    JSON.stringify(entry.portrait) === JSON.stringify(right[index]?.portrait),
  );
}

export function DeveloperTextRegistryProvider({ children }: { children: ReactNode }) {
  const [scopes, setScopes] = useState<Record<string, EditableTextEntry[]>>({});
  const [overrides, setOverrides] = useState<Record<string, string>>({});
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
  const applySavedValues = useCallback((values: Record<string, string>) => {
    setOverrides((current) => ({ ...current, ...values }));
  }, []);
  const value = useMemo<RegistryValue>(() => ({
    entries: Object.values(scopes).flat().map((entry) => ({
      ...entry,
      value: overrides[entry.id] ?? entry.value,
    })),
    setScope,
    clearScope,
    applySavedValues,
    overrides,
  }), [applySavedValues, clearScope, overrides, scopes, setScope]);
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

export function DeveloperTextScope({
  scopeId,
  entries,
}: {
  scopeId: string;
  entries: EditableTextEntry[];
}) {
  useEditableTextEntries(scopeId, entries);
  return null;
}

export function useDeveloperTextRegistry() {
  return useContext(DeveloperTextRegistryContext);
}

export function useDeveloperTextOverrides() {
  return useContext(DeveloperTextRegistryContext)?.overrides ?? {};
}

declare const __LOCAL_QA_PANEL__: boolean;
declare const __PHASE8_PORTRAIT_EDITOR__: boolean;

export const developerTextBuildAvailable = import.meta.env?.DEV || (typeof __LOCAL_QA_PANEL__ !== "undefined" && __LOCAL_QA_PANEL__);

export function isLocalDeveloperTextAvailable() {
  if (!developerTextBuildAvailable || typeof window === "undefined") return false;
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

export function isDeveloperPortraitEditorAvailable() {
  return import.meta.env?.DEV === true
    && typeof __PHASE8_PORTRAIT_EDITOR__ !== "undefined" && __PHASE8_PORTRAIT_EDITOR__
    && typeof window !== "undefined" && window.location.origin === "http://127.0.0.1:5238";
}
