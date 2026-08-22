import { useEffect, useMemo, useState } from "react";
import { useDeveloperTextRegistry } from "./registry";
import type { EditableTextEntry, EditableTextSaveChange } from "./types";

interface DeveloperTextEditorProps {
  onClose: () => void;
}

function encodeEditorText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\f/g, "\\f").replace(/\n/g, "\\n");
}

function decodeEditorText(value: string) {
  let decoded = "";
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== "\\" || index === value.length - 1) {
      decoded += value[index];
      continue;
    }
    const escaped = value[index + 1];
    if (escaped === "n") decoded += "\n";
    else if (escaped === "f") decoded += "\f";
    else if (escaped === "\\") decoded += "\\";
    else decoded += `\\${escaped}`;
    index += 1;
  }
  return decoded;
}

function isPagedDialogue(entry: EditableTextEntry) {
  return entry.descriptor.kind === "event"
    && entry.descriptor.field === "nodePages"
    && entry.value.includes("\f");
}

async function saveChanges(changes: EditableTextSaveChange[]) {
  const response = await fetch("/__developer-text/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ changes }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "保存に失敗しました。");
}

export default function DeveloperTextEditor({ onClose }: DeveloperTextEditorProps) {
  const registry = useDeveloperTextRegistry();
  const entries = registry?.entries ?? [];
  const entryById = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savedValues, setSavedValues] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    setDrafts((current) => Object.fromEntries(
      Object.entries(current).filter(([id]) => entryById.has(id)),
    ));
  }, [entryById]);

  const effectiveEntries = entries.map((entry) => ({
    ...entry,
    value: savedValues[entry.id] ?? entry.value,
  }));
  const dirtyEntries = effectiveEntries.filter((entry) =>
    drafts[entry.id] !== undefined && decodeEditorText(drafts[entry.id]) !== entry.value,
  );

  const save = async () => {
    if (dirtyEntries.length === 0) return;
    setStatus("saving");
    setError("");
    try {
      await saveChanges(dirtyEntries.map((entry) => ({
        descriptor: entry.descriptor,
        expectedValue: entry.value,
        value: decodeEditorText(drafts[entry.id]),
      })));
      setSavedValues((current) => ({
        ...current,
        ...Object.fromEntries(dirtyEntries.map((entry) => [entry.id, decodeEditorText(drafts[entry.id])])),
      }));
      setStatus("saved");
      setDrafts({});
    } catch (saveError) {
      setStatus("error");
      setError(saveError instanceof Error ? saveError.message : "保存に失敗しました。");
    }
  };

  return (
    <aside className="developer-text-editor" aria-label="開発用テキスト編集">
      <header className="developer-text-editor-header">
        <div>
          <h2>開発用テキスト編集</h2>
          <p>日本語の元テキストを編集します。ページは自動的に分かれて表示されます。<code>\n</code> は同じページ内の改行、<code>\color[red]&#123;…&#125;</code> は赤字、<code>\style[narration]&#123;…&#125;</code> は旁白、<code>\size[1.2]&#123;…&#125;</code> は拡大です。</p>
        </div>
        <button type="button" onClick={onClose} aria-label="閉じる">×</button>
      </header>
      <div className="developer-text-editor-list">
        {entries.length === 0 ? (
          <p className="developer-text-empty">この画面に編集できるテキストはありません。</p>
        ) : effectiveEntries.flatMap((entry: EditableTextEntry) => {
          const sourceValue = drafts[entry.id] !== undefined
            ? decodeEditorText(drafts[entry.id])
            : entry.value;
          const pages = isPagedDialogue(entry) ? sourceValue.split("\f") : [sourceValue];
          return pages.map((page, pageIndex) => (
            <label className="developer-text-entry" key={`${entry.id}:page:${pageIndex}`}>
              <span>{isPagedDialogue(entry) ? `${entry.label}（第 ${pageIndex + 1} 頁）` : entry.label}</span>
              <textarea
                rows={page.includes("\n") ? 6 : 2}
                value={encodeEditorText(page)}
                onChange={(event) => {
                  setStatus("idle");
                  setDrafts((current) => {
                    const nextPages = pages.slice();
                    nextPages[pageIndex] = decodeEditorText(event.target.value);
                    return { ...current, [entry.id]: encodeEditorText(nextPages.join("\f")) };
                  });
                }}
              />
            </label>
          ));
        })}
      </div>
      <footer className="developer-text-editor-footer">
        <span role="status">
          {status === "saving" && "保存中…"}
          {status === "saved" && "保存しました。Vite の更新を待っています。"}
          {status === "error" && error}
          {status === "idle" && dirtyEntries.length > 0 && `${dirtyEntries.length} 件の未保存変更`}
        </span>
        <button type="button" disabled={status === "saving" || dirtyEntries.length === 0} onClick={save}>
          保存
        </button>
      </footer>
    </aside>
  );
}
