import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type {
  BystanderConversation,
  CharacterPresence,
  Destination,
  FunctionalNpcPresence,
  LocationDefinition,
} from "../game/locations";
import { resolveDestinationDisplayLabel } from "../game/locations";
import type { GameState } from "../game/state";
import type { SearchCandidate, SearchResult } from "../game/searching";
import type { SaveEligibility } from "../game/saveStore";
import GameHud from "./GameHud";
import BystanderDialogue from "./BystanderDialogue";
import { useI18n } from "../i18n";
import { resolveBystanderConversations } from "../game/bystanders";
import { locationTextEntries, presenceStatusTextEntry, uiLabelEntry } from "../developer-text/entries";
import { liveValue } from "../developer-text/live";
import { useDeveloperTextOverrides, useEditableTextEntries } from "../developer-text/registry";

interface ExplorationShellProps {
  location: LocationDefinition;
  gameState: GameState;
  characters: CharacterPresence[];
  day: number;
  time: string;
  mp: number;
  notice: string;
  saveEligibility: SaveEligibility;
  onClearNotice: () => void;
  onBystander: () => BystanderConversation | null;
  onDestination: (destination: Destination) => void;
  onFunctionalNpc: (npc: FunctionalNpcPresence) => void;
  onCharacter: (character: CharacterPresence) => void;
  onMagic: (magicId: string, cost: number) => void;
  onOpenSearch: () => void;
  searchCandidates: SearchCandidate[];
  searchResult: SearchResult | null;
  onSearchCharacter: (characterId: string) => void;
  onSearchByName: (name: string) => void;
  onCloseSearch: () => void;
  onOpenSaveLoad: (mode: "save" | "load") => void;
  onOpenOption: () => void;
}

const magicOptions = [
  { id: "search", label: "サーチング", cost: 5 },
  { id: "teleport", label: "テレポート", cost: 10 },
];

const explorationUiText = {
  magic: "魔法の使用",
  save: "セーブ",
  load: "ロード",
  option: "オプション",
  magicNone: "使わない",
  crowdPublic: "周囲の声に注意を向く",
  crowdPrivate: "話を聞く",
} as const;

function searchResultText(
  result: SearchResult,
  t: (key: string, japanese: string, params?: Record<string, string | number>) => string,
) {
  const name = t(`character.${result.characterId}.name`, result.name);
  switch (result.kind) {
    case "eliminated":
      return t("magic.search.eliminated", "{name}は、もうこの世にいないようだ。", { name });
    case "playerHarem":
      return t("magic.search.playerHarem", "{name}はハーレムにいるようだ。", { name });
    case "rivalHarem":
      return t("magic.search.rivalHarem", "{name}はルイヴァのハーレムにいるようだ。", { name });
    case "trainingRoom":
      return t("magic.search.trainingRoom", "{name}は調教室にいるようだ。", { name });
    case "dating":
      return t("magic.search.dating", "{name}はデート中のようだ。", { name });
    case "location":
      return t("magic.search.location", "{name}は{location}にいるようだ。", {
        name,
        location: result.locationName ?? "",
      });
  }
}

function portraitStyle(character: {
  portraitImage?: string;
}): CSSProperties {
  return character.portraitImage
    ? {
        backgroundImage: `url(${character.portraitImage})`,
        backgroundPosition: "center",
        backgroundSize: "cover",
      }
    : {};
}

export default function ExplorationShell({
  location,
  gameState,
  characters,
  day,
  time,
  mp,
  notice,
  saveEligibility,
  onClearNotice,
  onBystander,
  onDestination,
  onFunctionalNpc,
  onCharacter,
  onMagic,
  onOpenSearch,
  searchCandidates,
  searchResult,
  onSearchCharacter,
  onSearchByName,
  onCloseSearch,
  onOpenSaveLoad,
  onOpenOption,
}: ExplorationShellProps) {
  const { t } = useI18n();
  const developerTextOverrides = useDeveloperTextOverrides();
  const [magicOpen, setMagicOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchName, setSearchName] = useState("");
  const [observedConversation, setObservedConversation] =
    useState<BystanderConversation | null>(null);
  useEffect(() => {
    setObservedConversation(null);
  }, [location.id, gameState.world.totalTurns]);
  const travelDestinations = [...location.travelDestinations].sort(
    (left, right) => Number(Boolean(left.carriage)) - Number(Boolean(right.carriage)),
  );
  const crowdAction = location.spaceType === "private"
    ? { key: "exploration.crowd.private", japanese: explorationUiText.crowdPrivate, label: "探索行動：私人場所の話を聞く" }
    : { key: "exploration.crowd.listen", japanese: explorationUiText.crowdPublic, label: "探索行動：周囲の声" };
  const editableEntries = useMemo(() => [
    ...locationTextEntries(location),
    uiLabelEntry("exploration", "exploration.magic", explorationUiText.magic, "探索行動：魔法"),
    uiLabelEntry("exploration", "exploration.save", explorationUiText.save, "探索行動：存檔"),
    uiLabelEntry("exploration", "exploration.load", explorationUiText.load, "探索行動：讀檔"),
    uiLabelEntry("exploration", "menu.option", explorationUiText.option, "探索行動：選項"),
    uiLabelEntry("exploration", crowdAction.key, crowdAction.japanese, crowdAction.label),
    ...(magicOpen ? [
      uiLabelEntry("exploration", "exploration.magic.none", explorationUiText.magicNone, "魔法選項：不使用"),
    ] : []),
    ...characters.flatMap((character) =>
      character.status && character.statusKey
        ? [presenceStatusTextEntry(character.id, character.statusKey, character.status)]
        : []
    ),
  ], [characters, crowdAction.japanese, crowdAction.key, crowdAction.label, location, magicOpen]);
  useEditableTextEntries("exploration", editableEntries);

  const chooseDestination = (destination: Destination) => {
    setMagicOpen(false);
    setObservedConversation(null);
    onDestination(destination);
  };

  const crowd = () => {
    const conversations = resolveBystanderConversations(location, gameState);
    if (conversations.length === 0) {
      return (
        <p className="empty-state compact">
          {characters.length > 0
            ? t("exploration.crowd.noOthers", "ここには他に誰も居ない")
            : t("exploration.crowd.empty", "誰も見当たらない")}
        </p>
      );
    }
    return (
      <>
        <button
          className="secondary-action"
          onClick={() => {
            setObservedConversation(onBystander());
            onClearNotice();
          }}
        >
          {t(crowdAction.key, crowdAction.japanese)}
        </button>
        {observedConversation && (
          <BystanderDialogue conversation={observedConversation} />
        )}
      </>
    );
  };

  return (
    <>
      <GameHud location={location} gameState={gameState} day={day} time={time} mp={mp} />
      <div className="location-content">
        <section className="destination-grid" aria-label={t("exploration.destinations", "行き先")}>
          <div className="compact-action-list">
            {travelDestinations.map((destination) => (
              <button
                key={destination.id}
                className={destination.carriage ? "carriage" : undefined}
                onClick={() => chooseDestination(destination)}
              >
                {t(
                  destination.labelKey,
                  resolveDestinationDisplayLabel(destination, gameState),
                )}
              </button>
            ))}
          </div>
          <div className="compact-action-list">
            {location.venues.map((destination) => (
              <button
                key={destination.id}
                onClick={() => chooseDestination(destination)}
              >
                {t(
                  destination.labelKey,
                  resolveDestinationDisplayLabel(destination, gameState),
                )}
              </button>
            ))}
          </div>
        </section>

        <section className="content-section magic-section">
          <button
            className="section-toggle"
            aria-expanded={magicOpen}
            onClick={() => {
              setMagicOpen((current) => !current);
              onClearNotice();
            }}
          >
            <span>{t("exploration.magic", explorationUiText.magic)}</span>
            <span aria-hidden="true">{magicOpen ? "−" : "＋"}</span>
          </button>
          {magicOpen && (
            <div className="magic-menu">
              {magicOptions.map((magic) => (
                <button
                  key={magic.id}
                  onClick={() => {
                    if (magic.id === "search") {
                      setSearchOpen(true);
                      onOpenSearch();
                    } else {
                      onMagic(magic.id, magic.cost);
                    }
                    setMagicOpen(false);
                  }}
                >
                  <span>{t(`magic.${magic.id}`, magic.label)}</span>
                  <small>MP {magic.cost}</small>
                </button>
              ))}
              <button className="cancel" onClick={() => setMagicOpen(false)}>
                {t("exploration.magic.none", explorationUiText.magicNone)}
              </button>
            </div>
          )}
        </section>

        {searchOpen && (
          <section className="content-section search-section">
            <div className="search-candidate-list">
              {searchCandidates.map((candidate) => (
                <button
                  key={candidate.characterId}
                  onClick={() => onSearchCharacter(candidate.characterId)}
                >
                  {t(`character.${candidate.characterId}.name`, candidate.name)}
                </button>
              ))}
            </div>
            <form
              className="search-name-form"
              onSubmit={(event) => {
                event.preventDefault();
                onSearchByName(searchName);
              }}
            >
              <input
                value={searchName}
                onChange={(event) => setSearchName(event.target.value)}
                placeholder={t("magic.search.namePlaceholder", "名前を入力")}
              />
              <button type="submit">{t("magic.search.submit", "検索")}</button>
            </form>
            {searchResult && (
              <p className="notice" role="status">
                {searchResultText(searchResult, t)}
              </p>
            )}
            <button
              className="cancel"
              onClick={() => {
                setSearchOpen(false);
                setSearchName("");
                onCloseSearch();
              }}
            >
              {t("common.close", "閉じる")}
            </button>
          </section>
        )}

        {characters.length > 0 && (
          <section className="content-section">
            <div className="portrait-list">
              {characters.map((character) => {
                const name = t(`character.${character.id}.name`, character.name);
                const statusEntry = character.status && character.statusKey
                  ? presenceStatusTextEntry(character.id, character.statusKey, character.status)
                  : null;
                const localizedStatus = character.status
                  ? t(
                      character.statusKey ??
                        `location.${location.id}.character.${character.id}.status`,
                      character.status,
                    )
                  : null;
                const visibleStatus = statusEntry && localizedStatus
                  ? liveValue(developerTextOverrides, statusEntry.id, localizedStatus)
                  : localizedStatus;
                return (
                  <button
                    className="portrait-card"
                    key={character.id}
                    aria-label={visibleStatus ? `${name}：${visibleStatus}` : name}
                    onClick={() => onCharacter(character)}
                  >
                    <span
                      className={`portrait-image ${character.portraitImage ? "has-image" : ""}`}
                      style={portraitStyle(character)}
                      aria-hidden="true"
                    >
                      {!character.portraitImage && character.portraitLabel}
                    </span>
                    {visibleStatus && <small>{visibleStatus}</small>}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {location.functionalNpcs.length > 0 && (
          <section className="content-section functional-npc-section">
            {location.functionalNpcs.map((npc) =>
              npc.presentation === "portrait" ? (
                <button
                  className="portrait-card functional-npc-portrait"
                  key={npc.id}
                  aria-label={`${t(`location.${location.id}.npc.${npc.id}.name`, npc.name)}：${t(`location.${location.id}.npc.${npc.id}.${npc.status ? "status" : "action"}`, npc.status ?? npc.actionLabel)}`}
                  onClick={() => onFunctionalNpc(npc)}
                >
                  <span
                    className={`portrait-image ${npc.portraitImage ? "has-image" : ""}`}
                    style={portraitStyle(npc)}
                    aria-hidden="true"
                  >
                    {!npc.portraitImage && npc.portraitLabel}
                  </span>
                  <small>{t(`location.${location.id}.npc.${npc.id}.${npc.status ? "status" : "name"}`, npc.status ?? npc.name)}</small>
                </button>
              ) : (
                <button
                  className="functional-npc-action"
                  key={npc.id}
                  onClick={() => onFunctionalNpc(npc)}
                >
                  {t(`location.${location.id}.npc.${npc.id}.action`, npc.actionLabel)}
                </button>
              ),
            )}
          </section>
        )}

        <section className="content-section">{crowd()}</section>

        {location.objects.length > 0 && (
          <section className="content-section">
            <div className="object-list">
              {location.objects.map((object) => (
                <div className="object-card" key={object.id}>
                  <span className="object-icon" aria-hidden="true">
                    {t(`location.${location.id}.object.${object.id}.icon`, object.icon)}
                  </span>
                  <span>{t(`location.${location.id}.object.${object.id}`, object.name)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}

        <div className="save-controls" aria-label={t("exploration.saveLoad", "セーブとロード")}>
          <button
            disabled={!saveEligibility.allowed}
            title={saveEligibility.reasonKey ? t(saveEligibility.reasonKey, "現在はセーブできません。") : undefined}
            onClick={() => onOpenSaveLoad("save")}
          >
            {t("exploration.save", explorationUiText.save)}
          </button>
          <button onClick={() => onOpenSaveLoad("load")}>{t("exploration.load", explorationUiText.load)}</button>
          <button className="option-action" onClick={onOpenOption}>
            {t("menu.option", explorationUiText.option)}
          </button>
        </div>
      </div>
    </>
  );
}
