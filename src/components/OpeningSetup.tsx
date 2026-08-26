import { useState } from "react";
import type {
  HairColorId,
  HairLengthId,
  ProtagonistAppearance,
  SkinToneId,
} from "../game/state";
import { useI18n } from "../i18n";
import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";

const HAIR_LENGTHS: readonly HairLengthId[] = ["long", "medium", "short"];
const HAIR_COLORS: readonly HairColorId[] = [
  "black",
  "brown",
  "blonde",
  "silver",
  "purple",
  "blue",
  "red",
  "green",
  "pink",
];
const SKIN_TONES: readonly SkinToneId[] = ["light", "medium", "dark"];

interface ChoiceGroupProps<T extends string> {
  legend: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  labelFor: (value: T) => string;
}

function ChoiceGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
  labelFor,
}: ChoiceGroupProps<T>) {
  return (
    <fieldset className="setup-choice-group">
      <legend>{legend}</legend>
      <div className="setup-choice-grid">
        {options.map((option) => (
          <button
            type="button"
            key={option}
            className={value === option ? "selected" : ""}
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {labelFor(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

interface ProtagonistSetupScreenProps {
  onConfirm: (appearance: ProtagonistAppearance) => void;
}

export function ProtagonistSetupScreen({
  onConfirm,
}: ProtagonistSetupScreenProps) {
  const { t } = useI18n();
  const [hairLength, setHairLength] = useState<HairLengthId | null>(null);
  const [hairColor, setHairColor] = useState<HairColorId | null>(null);
  const [skinTone, setSkinTone] = useState<SkinToneId | null>(null);
  const [wearsGlasses, setWearsGlasses] = useState<boolean | null>(null);
  const complete =
    hairLength !== null &&
    hairColor !== null &&
    skinTone !== null &&
    wearsGlasses !== null;

  return (
    <section className="special-event-shell opening-form-shell" aria-label={t("opening.setup.title", "主人公の設定")}>
      <div className="opening-form-content">
        <h1 className="opening-form-title">{t("opening.setup.title", "主人公の設定")}</h1>
        <ChoiceGroup
          legend={t("opening.setup.hairLength", "髪の長さ")}
          options={HAIR_LENGTHS}
          value={hairLength}
          onChange={setHairLength}
          labelFor={(value) =>
            t(`appearance.hairLength.${value}`, {
              long: "ロング",
              medium: "ミディアム",
              short: "ショート",
            }[value])
          }
        />
        <ChoiceGroup
          legend={t("opening.setup.hairColor", "髪の色")}
          options={HAIR_COLORS}
          value={hairColor}
          onChange={setHairColor}
          labelFor={(value) =>
            t(`appearance.hairColor.${value}`, {
              black: "黒",
              brown: "茶",
              blonde: "金",
              silver: "銀",
              purple: "紫",
              blue: "青",
              red: "赤",
              green: "緑",
              pink: "桃",
            }[value])
          }
        />
        <ChoiceGroup
          legend={t("opening.setup.skinTone", "肌の色")}
          options={SKIN_TONES}
          value={skinTone}
          onChange={setSkinTone}
          labelFor={(value) =>
            t(`appearance.skinTone.${value}`, {
              light: "明るい",
              medium: "中間",
              dark: "濃い",
            }[value])
          }
        />
        <fieldset className="setup-choice-group">
          <legend>{t("opening.setup.glasses", "眼鏡")}</legend>
          <div className="setup-choice-grid">
            <button
              type="button"
              className={wearsGlasses === true ? "selected" : ""}
              aria-pressed={wearsGlasses === true}
              onClick={() => setWearsGlasses(true)}
            >
              {t("appearance.glasses.yes", "あり")}
            </button>
            <button
              type="button"
              className={wearsGlasses === false ? "selected" : ""}
              aria-pressed={wearsGlasses === false}
              onClick={() => setWearsGlasses(false)}
            >
              {t("appearance.glasses.no", "なし")}
            </button>
          </div>
        </fieldset>
        <button
          className="opening-primary-action"
          type="button"
          disabled={!complete}
          onClick={() =>
            complete &&
            onConfirm({ hairLength, hairColor, skinTone, wearsGlasses })
          }
        >
          {t("common.confirm", "決定")}
        </button>
      </div>
    </section>
  );
}

interface NameEntryScreenProps {
  onConfirm: (name: string) => void;
}

export function NameEntryScreen({ onConfirm }: NameEntryScreenProps) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [confirming, setConfirming] = useState(false);
  const resolvedName = name.trim() || DEFAULT_PROTAGONIST_NAME;

  return (
    <section className="special-event-shell opening-form-shell" aria-label={t("opening.name.prompt", "主人公の名前を入力してください")}>
      <div className="opening-form-content name-entry-content">
        {!confirming ? (
          <>
            <label htmlFor="protagonist-name">{t("opening.name.prompt", "主人公の名前を入力してください")}</label>
            <input
              id="protagonist-name"
              value={name}
              maxLength={7}
              autoFocus
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") setConfirming(true);
              }}
            />
            <small>{t("opening.name.limit", "7文字以内")}</small>
            <button
              className="opening-primary-action"
              type="button"
              onClick={() => setConfirming(true)}
            >
              {t("common.confirm", "決定")}
            </button>
          </>
        ) : (
          <>
            <p>{t("opening.name.confirm", "「{name}」でよろしいですか？", { name: resolvedName })}</p>
            <div className="opening-confirm-actions">
              <button
                className="opening-primary-action"
                type="button"
                onClick={() => onConfirm(name.trim() || DEFAULT_PROTAGONIST_NAME)}
              >
                {t("common.yes", "はい")}
              </button>
              <button type="button" onClick={() => setConfirming(false)}>
                {t("common.no", "いいえ")}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

interface PrologueChoiceScreenProps {
  onWatch: () => void;
  onSkip: () => void;
}

export function PrologueChoiceScreen({
  onWatch,
  onSkip,
}: PrologueChoiceScreenProps) {
  const { t } = useI18n();
  return (
    <section className="special-event-shell opening-form-shell" aria-label={t("opening.prologue.title", "プロローグ")}>
      <div className="opening-form-content prologue-choice-content">
        <h1 className="opening-form-title">{t("opening.prologue.title", "プロローグ")}</h1>
        <p>{t("opening.prologue.prompt", "プロローグを見ますか？")}</p>
        <div className="opening-confirm-actions">
          <button className="opening-primary-action" type="button" onClick={onWatch}>
            {t("opening.prologue.watch", "プロローグを見る")}
          </button>
          <button type="button" onClick={onSkip}>
            {t("opening.prologue.skip", "プロローグをスキップ")}
          </button>
        </div>
      </div>
    </section>
  );
}
