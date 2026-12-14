import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type {
  BystanderConversation,
  CharacterPresence,
  Destination,
  FunctionalNpcPresence,
  LocationDefinition,
  LocationObject,
} from "../game/locations";
import { resolveDestinationDisplayLabel } from "../game/locations";
import type { GameState } from "../game/state";
import type { SearchCandidate, SearchResult } from "../game/searching";
import { canOpenCharacterSearch, SEARCH_MP_COST, SEARCH_NAME_MAX_LENGTH } from "../game/searching";
import type { TeleportAvailability, TeleportCategory, TeleportDestinationId } from "../game/teleportTargets";
import type { SaveEligibility } from "../game/saveStore";
import GameHud from "./GameHud";
import BystanderDialogue from "./BystanderDialogue";
import { useI18n } from "../i18n";
import { resolveBystanderConversations } from "../game/bystanders";
import { locationTextEntries, presenceStatusTextEntry, uiLabelEntry } from "../developer-text/entries";
import { liveValue } from "../developer-text/live";
import { useDeveloperTextOverrides, useEditableTextEntries } from "../developer-text/registry";
import DialogueChoices from "./DialogueChoices";
import { type ChoiceDefinition } from "../game/choice";
import { isDateOnlyWarehouse } from "../game/dateAdmissions";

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
  disabledDestinationIds: readonly string[];
  onFunctionalNpc: (npc: FunctionalNpcPresence) => void;
  availableDateObjectIds: readonly string[];
  onDateObject: (object: LocationObject) => void;
  onCharacter: (character: CharacterPresence) => void;
  dateCompanionId?: string;
  canEnterDateSeclusion: boolean;
  onEnterDateSeclusion: () => void;
  onOpenSearch: () => boolean;
  searchCandidates: SearchCandidate[];
  searchResult: SearchResult | "notFound" | null;
  onSearchCharacter: (characterId: string) => void;
  onSearchByName: (name: string) => void;
  onCloseSearch: () => void;
  teleportAvailability: TeleportAvailability;
  teleportCategories: TeleportCategory[];
  onTeleport: (targetId: TeleportDestinationId) => void;
  canWait: boolean;
  onWait: (turns: number) => void;
  canEndDate: boolean;
  onEndDate: () => void;
  onOpenSaveLoad: (mode: "save" | "load") => void;
  onOpenOption: () => void;
}

const magicOptions = [
  { id: "search", label: "サーチング", cost: SEARCH_MP_COST },
  { id: "teleport", label: "テレポート", cost: 1 },
] as const;

const explorationUiText = {
  magic: "魔法の使用",
  save: "セーブ",
  load: "ロード",
  option: "オプション",
  magicNone: "使わない",
  crowdPublic: "周囲の声に注意を向く",
  crowdPrivate: "話を聞く",
  wait: "時間をつぶす",
} as const;

function searchResultText(
  result: SearchResult,
  t: (key: string, japanese: string, params?: Record<string, string | number>) => string,
) {
  const name = t(`character.${result.characterId}.name`, result.name);
  switch (result.kind) {
    case "eliminated":
      return t("magic.search.eliminated", "{name}はもうこの世界に存在しない。", { name });
    case "playerHarem":
      return t("magic.search.playerHarem", "{name}は……\nハーレムにいるようだ。", { name });
    case "rivalHarem":
      return t("magic.search.rivalHarem", "{name}は……\nルイヴァのハーレムにいるようだ。", { name });
    case "trainingRoom":
      return t("magic.search.trainingRoom", "{name}は地下調教室にいる。", { name });
    case "dating":
      return t("magic.search.dating", "探知するまでもない、\n{name}は今隣にいる。", { name });
    case "location":
      return t("magic.search.location", "{name}は……\n{location}にいるようだ。", {
        name,
        location: result.locationName ?? "",
      });
    case "status": {
      const status = result.statusKey === "magic.search.status.singingHall"
        ? t("magic.search.status.singingHall", "唱館")
        : result.statusKey === "magic.search.status.workingOnShip"
          ? t("magic.search.status.workingOnShip", "船の上（仕事中）")
          : result.statusKey === "magic.search.status.otherShore"
            ? t("magic.search.status.otherShore", "海の向こう岸")
            : result.statusJapanese ?? "";
      return t("magic.search.status", "{name}は……\n{status}にいるようだ。", { name, status });
    }
    case "failure":
      return t("magic.search.failure", "……\n{name}の居場所を探知できなかった。", { name });
  }
}

function teleportCategoryLabel(category: TeleportCategory, t: (key: string, japanese: string) => string) {
  switch (category.id) {
    case "demonCastle": return t("magic.teleport.category.demonCastle", "魔王城");
    case "quingTown": return t("magic.teleport.category.quingTown", "クイング町");
    case "modanCity": return t("magic.teleport.category.modanCity", "モダンシティ");
    case "demonfolkVillage": return t("magic.teleport.category.demonfolkVillage", "魔族村");
    case "muofaVillage": return t("magic.teleport.category.muofaVillage", "ムオファ村");
    case "other": return t("magic.teleport.category.other", "その他");
  }
}

function magicOptionLabel(magicId: typeof magicOptions[number]["id"], t: (key: string, japanese: string) => string) {
  return magicId === "search" ? t("magic.search", "サーチング") : t("magic.teleport", "テレポート");
}

function teleportDestinationLabel(targetId: TeleportDestinationId, t: (key: string, japanese: string) => string) {
  switch (targetId) {
    case "haremMasterChamber": return t("magic.teleport.destination.haremMasterChamber", "ハーレム自室");
    case "quickTraining": return t("magic.teleport.destination.quickTraining", "地下調教室");
    case "castleFront": return t("magic.teleport.destination.castleFront", "魔王城前");
    case "quingTown": return t("magic.teleport.destination.quingTown", "宿屋前");
    case "quingTownResidentialDistrict": return t("magic.teleport.destination.quingTownResidentialDistrict", "住宅街");
    case "forestPark": return t("magic.teleport.destination.forestPark", "森林公園");
    case "quingTownTavernFront": return t("magic.teleport.destination.quingTownTavernFront", "酒場前");
    case "quingTownBrothelFront": return t("magic.teleport.destination.quingTownBrothelFront", "唱館前");
    case "quingCastleSecondFloorGarden": return t("magic.teleport.destination.quingCastleSecondFloorGarden", "城の庭");
    case "modanCityHotelDistrict": return t("magic.teleport.destination.modanCityHotelDistrict", "ホテル前");
    case "modanCityResidentialDistrict": return t("magic.teleport.destination.modanCityResidentialDistrict", "住宅街");
    case "modanCityShoppingStreet": return t("magic.teleport.destination.modanCityShoppingStreet", "ショッピング街");
    case "modanCityFountainPark": return t("magic.teleport.destination.modanCityFountainPark", "噴水公園");
    case "modanCityCultureDistrict": return t("magic.teleport.destination.modanCityCultureDistrict", "カルチャー街");
    case "school": return t("magic.teleport.destination.school", "学校");
    case "hospital": return t("magic.teleport.destination.hospital", "病院");
    case "demonfolkVillageSquare": return t("magic.teleport.destination.demonfolkVillageSquare", "広場");
    case "demonfolkVillageUndergroundDistrict": return t("magic.teleport.destination.demonfolkVillageUndergroundDistrict", "地下街");
    case "arenaGate": return t("magic.teleport.destination.arenaGate", "闘技場前");
    case "muofaVillage": return t("magic.teleport.destination.muofaVillage", "教会前");
    case "magicResearchInstitute": return t("magic.teleport.destination.magicResearchInstitute", "魔道研究所");
    case "beach": return t("magic.teleport.destination.beach", "海水浴場");
    case "portTown": return t("magic.teleport.destination.portTown", "港町");
    case "hotSpringVillage": return t("magic.teleport.destination.hotSpringVillage", "温泉村");
    case "summitFront": return t("magic.teleport.destination.summitFront", "山頂前");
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
  disabledDestinationIds,
  onFunctionalNpc,
  availableDateObjectIds,
  onDateObject,
  onCharacter,
  dateCompanionId,
  canEnterDateSeclusion,
  onEnterDateSeclusion,
  onOpenSearch,
  searchCandidates,
  searchResult,
  onSearchCharacter,
  onSearchByName,
  onCloseSearch,
  teleportAvailability,
  teleportCategories,
  onTeleport,
  canWait,
  onWait,
  canEndDate,
  onEndDate,
  onOpenSaveLoad,
  onOpenOption,
}: ExplorationShellProps) {
  const { t } = useI18n();
  const developerTextOverrides = useDeveloperTextOverrides();
  const [magicOpen, setMagicOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [teleportOpen, setTeleportOpen] = useState(false);
  const [teleportCategoryId, setTeleportCategoryId] = useState<TeleportCategory["id"] | null>(null);
  const [waitOpen, setWaitOpen] = useState(false);
  const [customWaitOpen, setCustomWaitOpen] = useState(false);
  const [customWaitHours, setCustomWaitHours] = useState("0");
  const [searchName, setSearchName] = useState("");
  const [observedConversation, setObservedConversation] =
    useState<BystanderConversation | null>(null);
  useEffect(() => {
    setObservedConversation(null);
  }, [location.id, gameState.world.totalTurns]);
  const travelDestinations = location.travelDestinations;
  const crowdAction = location.spaceType === "private"
    ? { key: "exploration.crowd.private", japanese: explorationUiText.crowdPrivate, label: "探索行動：私人場所の話を聞く" }
    : { key: "exploration.crowd.listen", japanese: explorationUiText.crowdPublic, label: "探索行動：周囲の声" };
  const editableEntries = useMemo(() => [
    ...locationTextEntries(location),
    ...(dateCompanionId ? [uiLabelEntry("exploration", "date.companion.status", "デート中の相手", "約會同行者狀態")] : []),
    ...(canEnterDateSeclusion ? [uiLabelEntry("exploration", "date.seclude", "{companion}を物陰に連れていく", "約會物陰入口")] : []),
    uiLabelEntry("exploration", "exploration.magic", explorationUiText.magic, "探索行動：魔法"),
    uiLabelEntry("exploration", "exploration.save", explorationUiText.save, "探索行動：存檔"),
    uiLabelEntry("exploration", "exploration.load", explorationUiText.load, "探索行動：讀檔"),
    uiLabelEntry("exploration", "menu.option", explorationUiText.option, "探索行動：選項"),
    uiLabelEntry("exploration", "exploration.wait", explorationUiText.wait, "探索行動：時間をつぶす"),
    ...(canEndDate ? [uiLabelEntry("exploration", "date.end", "デート終了", "約會：結束する") ] : []),
    ...(canEndDate ? [uiLabelEntry("exploration", "save.reason.duringDate", "デート中はセーブ／ロードできません。", "約會存讀檔提示")] : []),
    uiLabelEntry("exploration", crowdAction.key, crowdAction.japanese, crowdAction.label),
    ...(magicOpen ? [
      ...(mp < SEARCH_MP_COST ? [uiLabelEntry("exploration", "magic.search.insufficientMp", "魔力不足のため、サーチングは使用不可。", "搜尋限制")] : []),
      ...(mp < 1 ? [uiLabelEntry("exploration", "magic.teleport.insufficientMp", "魔力不足のため、テレポートは使用不可。", "傳送限制")] : []),
      ...(dateCompanionId && teleportAvailability.reason === "companionDoesNotKnow" && mp >= 1
        ? [uiLabelEntry("exploration", "magic.teleport.companionDoesNotKnow", "{companion}に正体を明かしていないため、テレポートは使用不可。", "傳送限制")] : []),
      uiLabelEntry("exploration", "exploration.magic.none", explorationUiText.magicNone, "魔法選項：不使用"),
      ...magicOptions.map((magic) => uiLabelEntry("exploration", `magic.${magic.id}`, magic.label, `魔法：${magic.id}`)),
    ] : []),
    ...(teleportOpen ? teleportCategories.flatMap((category) => [
      uiLabelEntry("exploration", category.labelKey, category.japaneseLabel, `傳送分類：${category.id}`),
      ...category.destinations.map((target) => uiLabelEntry("exploration", target.labelKey, target.japaneseLabel, `傳送目的地：${target.id}`)),
    ]).concat([uiLabelEntry("exploration", "common.back", "戻る", "傳送選項：返回")]) : []),
    ...(searchOpen ? [
      uiLabelEntry("exploration", "magic.search.namePlaceholder", "名前を入力", "搜尋：名字輸入提示"),
      uiLabelEntry("exploration", "magic.search.submit", "検索", "搜尋：執行"),
      uiLabelEntry("exploration", "common.close", "閉じる", "搜尋：關閉"),
    ] : []),
    ...(waitOpen ? [
      uiLabelEntry("exploration", "exploration.wait.15m", "１５分", "等待：15分"),
      uiLabelEntry("exploration", "exploration.wait.1h", "１時間", "等待：1小時"),
      uiLabelEntry("exploration", "exploration.wait.2h", "２時間", "等待：2小時"),
      uiLabelEntry("exploration", "exploration.wait.3h", "３時間", "等待：3小時"),
      uiLabelEntry("exploration", "exploration.wait.other", "その他", "等待：其他"),
      uiLabelEntry("exploration", "common.cancel", "やめる", "等待：取消"),
      ...(customWaitOpen ? [uiLabelEntry("exploration", "exploration.wait.confirm", "決定", "等待：確定")] : []),
    ] : []),
    ...(searchResult === "notFound" ? [uiLabelEntry("exploration", "magic.search.notFound", "その名前の人物は見つからないようだ。", "搜尋：未知名稱")] : []),
    ...(searchResult && searchResult !== "notFound" ? [
      uiLabelEntry("exploration", "magic.search.eliminated", "{name}はもうこの世界に存在しない。", "搜尋結果：消除"),
      uiLabelEntry("exploration", "magic.search.playerHarem", "{name}は……\nハーレムにいるようだ。", "搜尋結果：主角後宮"),
      uiLabelEntry("exploration", "magic.search.rivalHarem", "{name}は……\nルイヴァのハーレムにいるようだ。", "搜尋結果：對手後宮"),
      uiLabelEntry("exploration", "magic.search.trainingRoom", "{name}は地下調教室にいる。", "搜尋結果：調教室"),
      uiLabelEntry("exploration", "magic.search.dating", "探知するまでもない、\n{name}は今隣にいる。", "搜尋結果：同行"),
      uiLabelEntry("exploration", "magic.search.location", "{name}は……\n{location}にいるようだ。", "搜尋結果：地點"),
      uiLabelEntry("exploration", "magic.search.status", "{name}は……\n{status}にいるようだ。", "搜尋結果：狀態"),
      uiLabelEntry("exploration", "magic.search.failure", "……\n{name}の居場所を探知できなかった。", "搜尋結果：失敗"),
      ...(searchResult.statusKey && searchResult.statusJapanese
        ? [uiLabelEntry("exploration", searchResult.statusKey, searchResult.statusJapanese, "搜尋結果：特殊狀態")]
        : []),
    ] : []),
    ...characters.flatMap((character) =>
      character.status && character.statusKey
        ? [presenceStatusTextEntry(character.id, character.statusKey, character.status)]
        : []
    ),
  ], [characters, dateCompanionId, canEnterDateSeclusion, crowdAction.japanese, crowdAction.key, crowdAction.label, customWaitOpen, location, magicOpen, mp, teleportAvailability.reason, searchOpen, searchResult, teleportCategories, teleportOpen, waitOpen]);
  useEditableTextEntries("exploration", editableEntries);
  const companion = characters.find(character => character.id === dateCompanionId);

  const activeTeleportCategory = teleportCategories.find((category) => category.id === teleportCategoryId) ?? null;
  const magicChoices: ChoiceDefinition[] = [
    ...magicOptions.map((magic) => ({ id: magic.id, label: magic.label })),
    { id: "cancel", label: explorationUiText.magicNone },
  ];

  const chooseDestination = (destination: Destination) => {
    onCloseSearch();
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
      <div className="location-content" onClickCapture={event => {
        if (!(event.target instanceof Element) || event.target.closest(".magic-section, .search-section")) return;
        if (event.target.closest("button")) onCloseSearch();
      }}>
        <section className="destination-grid" aria-label={t("exploration.destinations", "行き先")}>
          <div className="compact-action-list">
            {travelDestinations.map((destination) => (
              <button
                key={destination.id}
                className={destination.carriage ? "carriage" : undefined}
                onClick={() => chooseDestination(destination)}
                disabled={disabledDestinationIds.includes(destination.id)}
              >
                {t(
                  destination.labelKey,
                  resolveDestinationDisplayLabel(destination, gameState),
                )}
              </button>
            ))}
          </div>
          <div className="compact-action-list">
            {location.venues.filter(destination => !destination.locationId || !isDateOnlyWarehouse(destination.locationId)).map((destination) => (
              <button
                key={destination.id}
                onClick={() => chooseDestination(destination)}
                disabled={disabledDestinationIds.includes(destination.id)}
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
              onCloseSearch();
              setSearchOpen(false);
              setSearchName("");
              setMagicOpen((current) => !current);
              onClearNotice();
            }}
          >
            <span>{t("exploration.magic", explorationUiText.magic)}</span>
            <span aria-hidden="true">{magicOpen ? "−" : "＋"}</span>
          </button>
          {magicOpen && (
            <div className="magic-menu">
              {searchResult && <p className="notice magic-search-feedback" role="status">
                {searchResult === "notFound" ? t("magic.search.notFound", "その名前の人物は見つからないようだ。") : searchResultText(searchResult, t)}
              </p>}
              <DialogueChoices
                choices={magicChoices}
                labels={magicChoices.map((choice) => {
                  if (choice.id === "cancel") return t("exploration.magic.none", explorationUiText.magicNone);
                  const magic = magicOptions.find((entry) => entry.id === choice.id)!;
                  if (mp < magic.cost) return magic.id === "search"
                    ? t("magic.search.insufficientMp", "魔力不足のため、サーチングは使用不可。")
                    : t("magic.teleport.insufficientMp", "魔力不足のため、テレポートは使用不可。");
                  if (magic.id === "teleport" && teleportAvailability.reason === "companionDoesNotKnow") {
                    const companion = characters.find(character => character.id === dateCompanionId);
                    if (companion) return t("magic.teleport.companionDoesNotKnow", "{companion}に正体を明かしていないため、テレポートは使用不可。",
                      { companion: t(`character.${companion.id}.name`, companion.name) });
                  }
                  return <span>{magicOptionLabel(magic.id, t)} <small>MP {magic.cost}</small></span>;
                })}
                isDisabled={(choice) => choice.id === "search"
                  ? !canOpenCharacterSearch(mp)
                  : choice.id === "teleport" && (mp < 1 || !teleportAvailability.allowed)}
                onChoose={(choiceId) => {
                  onCloseSearch();
                  if (choiceId === "search") {
                    if (onOpenSearch()) setSearchOpen(true);
                    return;
                  } else if (choiceId === "teleport") {
                    setTeleportOpen(true);
                    setTeleportCategoryId(null);
                  }
                  setMagicOpen(false);
                }}
              />
            </div>
          )}
        </section>

        {teleportOpen && (
          <section className="content-section teleport-section">
            <DialogueChoices
              choices={[
                ...(activeTeleportCategory
                  ? activeTeleportCategory.destinations.map((target) => ({ id: target.id, label: target.japaneseLabel, disabled: !target.implemented }))
                  : teleportCategories.map((category) => ({ id: category.id, label: category.japaneseLabel }))),
                { id: "back", label: "戻る" },
              ] as ChoiceDefinition[]}
              labels={(activeTeleportCategory
                ? activeTeleportCategory.destinations.map((target) => teleportDestinationLabel(target.id, t))
                : teleportCategories.map((category) => teleportCategoryLabel(category, t))
              ).concat([t("common.back", "戻る")])}
              onChoose={(choiceId) => {
                if (choiceId === "back") {
                  if (activeTeleportCategory) setTeleportCategoryId(null);
                  else setTeleportOpen(false);
                  return;
                }
                if (!activeTeleportCategory) {
                  setTeleportCategoryId(choiceId as TeleportCategory["id"]);
                  return;
                }
                setTeleportOpen(false);
                setTeleportCategoryId(null);
                onTeleport(choiceId as TeleportDestinationId);
              }}
            />
          </section>
        )}

        {searchOpen && (
          <section className="content-section search-section">
            <DialogueChoices
              choices={searchCandidates.map((candidate) => ({ id: candidate.characterId, label: candidate.name }))}
              labels={searchCandidates.map((candidate) => t(`character.${candidate.characterId}.name`, candidate.name))}
              onChoose={(characterId) => {
                setSearchOpen(false);
                onSearchCharacter(characterId);
              }}
            />
            <form
              className="search-name-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!canOpenCharacterSearch(mp)) return;
                setSearchOpen(false);
                onSearchByName(searchName);
                setSearchName("");
              }}
            >
              <input
                value={searchName}
                onChange={(event) => setSearchName(event.target.value)}
                maxLength={SEARCH_NAME_MAX_LENGTH}
                placeholder={t("magic.search.namePlaceholder", "名前を入力")}
              />
              <button type="submit" disabled={!canOpenCharacterSearch(mp)}>
                {mp < SEARCH_MP_COST
                  ? t("magic.search.insufficientMp", "魔力不足のため、サーチングは使用不可。")
                  : t("magic.search.submit", "検索")}
              </button>
            </form>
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

        <section className="content-section wait-section">
          {canEndDate && (
            <button className="section-toggle" onClick={onEndDate}>
              {t("date.end", "デート終了")}
            </button>
          )}
          <button
            className="section-toggle"
            disabled={!canWait}
            aria-expanded={waitOpen}
            onClick={() => {
              setWaitOpen((current) => !current);
              setCustomWaitOpen(false);
              onClearNotice();
            }}
          >
            <span>{t("exploration.wait", explorationUiText.wait)}</span>
            <span aria-hidden="true">{waitOpen ? "−" : "＋"}</span>
          </button>
          {waitOpen && (
            <div className="wait-menu">
              <DialogueChoices
                choices={[
                  { id: "1", label: "１５分" }, { id: "4", label: "１時間" },
                  { id: "8", label: "２時間" }, { id: "12", label: "３時間" },
                  { id: "other", label: "その他" }, { id: "cancel", label: "やめる" },
                ]}
                labels={[
                  t("exploration.wait.15m", "１５分"), t("exploration.wait.1h", "１時間"),
                  t("exploration.wait.2h", "２時間"), t("exploration.wait.3h", "３時間"),
                  t("exploration.wait.other", "その他"), t("common.cancel", "やめる"),
                ]}
                onChoose={(choiceId) => {
                  if (choiceId === "cancel") { setWaitOpen(false); return; }
                  if (choiceId === "other") { setCustomWaitOpen(true); return; }
                  setWaitOpen(false);
                  onWait(Number(choiceId));
                }}
              />
              {customWaitOpen && (
                <form className="search-name-form" onSubmit={(event) => {
                  event.preventDefault();
                  const hours = Math.max(0, Math.min(99, Number.parseInt(customWaitHours, 10) || 0));
                  setWaitOpen(false);
                  setCustomWaitOpen(false);
                  onWait(hours * 4);
                }}>
                  <input type="number" min="0" max="99" value={customWaitHours} onChange={(event) => setCustomWaitHours(event.target.value)} />
                  <button type="submit">{t("exploration.wait.confirm", "決定")}</button>
                </form>
              )}
            </div>
          )}
        </section>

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
                const visibleStatus = character.id === dateCompanionId ? t("date.companion.status", "デート中の相手") : statusEntry && localizedStatus
                  ? liveValue(developerTextOverrides, statusEntry.id, localizedStatus)
                  : localizedStatus;
                return (
                  <button
                    className={`portrait-card${character.id === dateCompanionId ? " date-companion-card" : ""}`}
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
            {canEnterDateSeclusion && companion && (
              <button className="section-toggle" type="button" onClick={onEnterDateSeclusion}>
                {t("date.seclude", "{companion}を物陰に連れていく", {
                  companion: t(`character.${companion.id}.name`, companion.name),
                })}
              </button>
            )}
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
                  {availableDateObjectIds.includes(object.id) ? (
                    <button onClick={() => onDateObject(object)}>{t(`location.${location.id}.object.${object.id}`, object.name)}</button>
                  ) : <span>{t(`location.${location.id}.object.${object.id}`, object.name)}</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        {notice && (
          <p className="notice" role="status">
            {notice === "save.reason.duringDate" ? t("save.reason.duringDate", "デート中はセーブ／ロードできません。") : notice}
          </p>
        )}

        <div className="save-controls" aria-label={t("exploration.saveLoad", "セーブとロード")}>
          <button
            disabled={!saveEligibility.allowed && !dateCompanionId}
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
