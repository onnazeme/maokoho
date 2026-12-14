import { useEffect, useMemo, useState } from "react";
import type { Destination, LocationDefinition } from "../game/locations";

type DestinationColumn = "travel" | "venue";

interface DestinationLayoutItem {
  id: string;
  label: string;
  column: DestinationColumn;
}

interface Props {
  location: LocationDefinition;
}

function layoutItems(location: LocationDefinition): DestinationLayoutItem[] {
  return [
    ...location.travelDestinations.map((destination) => ({
      id: destination.id,
      label: destination.label,
      column: "travel" as const,
    })),
    ...location.venues.map((destination) => ({
      id: destination.id,
      label: destination.label,
      column: "venue" as const,
    })),
  ];
}

async function saveDestinationLayout(
  locationId: string,
  expectedItems: DestinationLayoutItem[],
  items: DestinationLayoutItem[],
) {
  const response = await fetch("/__developer-destinations/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ locationId, expectedItems, items }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "保存に失敗しました。");
}

function destinationById(location: LocationDefinition) {
  return new Map<string, Destination>(
    [...location.travelDestinations, ...location.venues].map((destination) => [destination.id, destination]),
  );
}

export default function DestinationLayoutEditor({ location }: Props) {
  const sourceItems = useMemo(() => layoutItems(location), [location]);
  const sourceSignature = JSON.stringify(sourceItems);
  const destinations = useMemo(() => destinationById(location), [location]);
  const [expectedItems, setExpectedItems] = useState(sourceItems);
  const [items, setItems] = useState(sourceItems);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    setExpectedItems(sourceItems);
    setItems(sourceItems);
    setStatus("idle");
    setError("");
  }, [location.id, sourceSignature]);

  const dirty = JSON.stringify(items) !== JSON.stringify(expectedItems);

  const updateItem = (id: string, update: Partial<DestinationLayoutItem>) => {
    setStatus("idle");
    setItems((current) => current.map((item) => item.id === id ? { ...item, ...update } : item));
  };

  const moveItem = (id: string, direction: -1 | 1) => {
    setStatus("idle");
    setItems((current) => {
      const item = current.find((candidate) => candidate.id === id);
      if (!item) return current;
      const columnItems = current.filter((candidate) => candidate.column === item.column);
      const index = columnItems.findIndex((candidate) => candidate.id === id);
      const other = columnItems[index + direction];
      if (!other) return current;
      const firstIndex = current.findIndex((candidate) => candidate.id === id);
      const secondIndex = current.findIndex((candidate) => candidate.id === other.id);
      const next = current.slice();
      [next[firstIndex], next[secondIndex]] = [next[secondIndex], next[firstIndex]];
      return next;
    });
  };

  const changeColumn = (id: string, column: DestinationColumn) => {
    setStatus("idle");
    setItems((current) => {
      const item = current.find((candidate) => candidate.id === id);
      if (!item || item.column === column) return current;
      return [...current.filter((candidate) => candidate.id !== id), { ...item, column }];
    });
  };

  const save = async () => {
    if (!dirty) return;
    setStatus("saving");
    setError("");
    try {
      await saveDestinationLayout(location.id, expectedItems, items);
      setExpectedItems(items);
      setStatus("saved");
    } catch (saveError) {
      setStatus("error");
      setError(saveError instanceof Error ? saveError.message : "保存に失敗しました。");
    }
  };

  return (
    <div className="developer-destination-editor">
      <header>
        <h3>{location.name}</h3>
        <p>名前、左右の列、列内の順番を変更できます。</p>
      </header>
      <div className="developer-destination-columns">
        {(["travel", "venue"] as const).map((column) => {
          const columnItems = items.filter((item) => item.column === column);
          return (
            <section key={column}>
              <h4>{column === "travel" ? "左側" : "右側"}</h4>
              {columnItems.length === 0 ? (
                <p className="developer-text-empty">項目がありません。</p>
              ) : columnItems.map((item, index) => (
                <div className="developer-destination-item" key={item.id}>
                  <label>
                    <span>{item.id}</span>
                    <input
                      type="text"
                      value={item.label}
                      disabled={item.id === "secluded-place"}
                      title={item.id === "secluded-place" ? "全地點共通ラベルはテキスト分頁で編集してください。" : undefined}
                      onChange={(event) => updateItem(item.id, { label: event.target.value })}
                    />
                  </label>
                  <div className="developer-destination-controls">
                    <select value={item.column} onChange={(event) => changeColumn(item.id, event.target.value as DestinationColumn)}>
                      <option value="travel">左側</option>
                      <option value="venue">右側</option>
                    </select>
                    <button type="button" aria-label={`${item.label}を上へ`} disabled={index === 0} onClick={() => moveItem(item.id, -1)}>↑</button>
                    <button type="button" aria-label={`${item.label}を下へ`} disabled={index === columnItems.length - 1} onClick={() => moveItem(item.id, 1)}>↓</button>
                  </div>
                  {destinations.get(item.id)?.locationId && <small>移動先：{destinations.get(item.id)?.locationId}</small>}
                </div>
              ))}
            </section>
          );
        })}
      </div>
      <footer className="developer-text-editor-footer">
        <span role="status">
          {status === "saving" && "保存中…"}
          {status === "saved" && "保存しました。画面にも反映されます。"}
          {status === "error" && error}
          {status === "idle" && dirty && "未保存の変更があります。"}
        </span>
        <button type="button" disabled={status === "saving" || !dirty || items.some((item) => !item.label.trim())} onClick={save}>保存</button>
      </footer>
    </div>
  );
}
