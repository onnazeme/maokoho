import { useEffect, useId, useState } from "react";
import { dialoguePortraitImage, portraitEditorEntryId } from "../game/dialoguePortrait";
import type { EditablePortrait } from "./types";

const expressionLabels = ["普通", "喜び", "困り顔", "怯え", "すね顔", "照れ", "表情 6", "表情 7"];

async function requestPortrait(portrait: EditablePortrait, value?: number, signal?: AbortSignal) {
  const response = await fetch("/__developer-portrait", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      action: value === undefined ? "read" : "save",
      source: portrait.source, variant: portrait.variant, expected: portrait.stored,
      expectedLines: portrait.sourceLines, value,
    }),
    signal,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "表情を読み書きできませんでした。");
  return result as { choices?: number[]; stored: number | null };
}

export default function PortraitExpressionEditor({
  portrait,
  onSaved,
}: {
  portrait: EditablePortrait;
  onSaved: (values: Record<string, string>) => void;
}) {
  const selectId = useId();
  const [choices, setChoices] = useState<number[] | null>(null);
  const [selected, setSelected] = useState(portrait.expression);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setChoices(null);
    setSelected(portrait.expression);
    setError("");
    requestPortrait(portrait, undefined, controller.signal).then(({ choices }) => {
      if (!controller.signal.aborted) setChoices(choices ?? []);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "表情を読み込めませんでした。");
    });
    return () => controller.abort();
  }, [portrait]);

  const save = async () => {
    setSaving(true);
    setStatus("");
    setError("");
    try {
      const result = await requestPortrait(portrait, selected);
      if (result.stored !== selected) throw new Error("保存した表情を確認できませんでした。");
      onSaved({ [portraitEditorEntryId(portrait.source)]: String(result.stored) });
      setStatus("表情を保存しました。");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "表情を保存できませんでした。");
    } finally {
      setSaving(false);
    }
  };

  const image = (expression: number) => dialoguePortraitImage(portrait.source.characterId, portrait.variant, expression);
  const available = (choices?.length ?? 0) > 0;
  const canSave = choices?.includes(selected) === true && selected !== portrait.expression && !saving && !error;

  return (
    <div className="developer-portrait-fields">
      <div className="developer-portrait-previews">
        <figure>
          {choices?.includes(portrait.expression) && <img src={image(portrait.expression)} alt="" />}
          <figcaption>現在の表情 {portrait.expression}</figcaption>
        </figure>
        {choices?.includes(selected) && selected !== portrait.expression && (
          <figure>
            <img src={image(selected)} alt="" />
            <figcaption>プレビュー {selected}</figcaption>
          </figure>
        )}
      </div>
      {available ? (
        <div className="developer-portrait-controls">
          <label htmlFor={selectId}>表情</label>
          <select id={selectId} value={selected} disabled={saving || !!error} onChange={event => {
            setSelected(Number(event.target.value));
            setStatus("");
          }}>
            {!choices?.includes(portrait.expression) && <option value={portrait.expression} disabled>現在の画像なし</option>}
            {choices?.map(expression => (
              <option value={expression} key={expression}>{expression}　{expressionLabels[expression]}</option>
            ))}
          </select>
          <button type="button" disabled={!canSave} onClick={save}>表情を保存</button>
        </div>
      ) : !error && (
        <small>{choices ? "この服装で使える表情画像がありません。" : "表情を読み込み中…"}</small>
      )}
      {status && <small role="status">{status}</small>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
