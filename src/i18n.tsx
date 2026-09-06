import {
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";

export type Locale = "ja" | "zh-TW";
export type TranslationParams = Record<string, string | number>;

const LOCALE_STORAGE_KEY = "onnanushiseme.locale.v1";

const zhTW: Record<string, string> = {
  "language.ja": "日本語",
  "language.zh-TW": "繁體中文",
  "menu.newGame": "開始遊戲",
  "menu.continue": "繼續遊戲",
  "menu.option": "選項",
  "option.title": "選項",
  "option.language": "語言",
  "option.debug.open": "DEBUG",
  "option.debug.title": "DEBUG",
  "option.debug.atmosphere.open": "氣氛設定",
  "option.debug.atmosphere.title": "氣氛設定",
  "option.debug.atmosphere.legend": "氣氛",
  "atmosphere.normal": "普通",
  "atmosphere.happy": "喜悅",
  "atmosphere.romantic": "戀愛",
  "atmosphere.desire": "慾望",
  "atmosphere.sad": "悲傷",
  "atmosphere.awkward": "尷尬",
  "atmosphere.fear": "恐懼",
  "option.returnToTitle": "返回標題",
  "developerText.open": "開發用編輯監測",
  "option.returnToTitle.confirm": "尚未存檔的進度將會消失。要返回標題嗎？",
  "loading.label": "載入中",
  "common.close": "關閉",
  "common.back": "返回",
  "common.confirm": "決定",
  "common.yes": "是",
  "common.no": "否",
  "common.cancel": "取消",
  "game.title": "女攻魔王試驗",
  "game.screen": "遊戲畫面",
  "menu.title": "標題選單",
  "protagonist.defaultName": "主角",
  "opening.setup.title": "主角設定",
  "opening.setup.hairLength": "髮長",
  "opening.setup.hairColor": "髮色",
  "opening.setup.skinTone": "膚色",
  "opening.setup.glasses": "眼鏡",
  "appearance.hairLength.long": "長髮",
  "appearance.hairLength.medium": "中長髮",
  "appearance.hairLength.short": "短髮",
  "appearance.hairColor.black": "黑色",
  "appearance.hairColor.brown": "棕色",
  "appearance.hairColor.blonde": "金色",
  "appearance.hairColor.silver": "銀色",
  "appearance.hairColor.purple": "紫色",
  "appearance.hairColor.blue": "藍色",
  "appearance.hairColor.red": "紅色",
  "appearance.hairColor.green": "綠色",
  "appearance.hairColor.pink": "粉紅色",
  "appearance.skinTone.light": "明亮",
  "appearance.skinTone.medium": "中等",
  "appearance.skinTone.dark": "深色",
  "appearance.glasses.yes": "有",
  "appearance.glasses.no": "無",
  "opening.name.prompt": "請輸入主角的名字",
  "opening.name.limit": "最多 7 個字",
  "opening.name.confirm": "要使用「{name}」這個名字嗎？",
  "opening.prologue.title": "序章",
  "opening.prologue.prompt": "要觀看序章嗎？",
  "opening.prologue.watch": "觀看序章",
  "opening.prologue.skip": "跳過序章",
  "event.backToExploration": "返回探索",
  "event.cancel": "中止事件",
  "event.special": "特殊事件",
  "event.normal": "事件",
  "event.narrative": "故事",
  "event.error.missingDisplay": "找不到事件顯示資料。",
  "event.error.safeMode": "目前的模式無法安全顯示。",
  "event.notice.cancelled": "已中止事件。",
  "event.notice.ineligible": "目前無法執行這個事件。",
  "event.notice.noChoice": "因為沒有可選擇的行動，事件已結束。",
  "event.notice.recovered": "已捨棄執行中的狀態並返回探索。",
  "event.notice.startFailed": "無法開始事件。",
  "opening.notice.startFailed": "無法開始開場。",
  "exploration.currentLocation": "目前地點",
  "exploration.magic": "使用魔法",
  "exploration.magic.none": "不使用",
  "exploration.crowd.listen": "留意周圍的聲音",
  "exploration.crowd.noOthers": "這裡沒有其他人",
  "exploration.crowd.empty": "沒有看到任何人",
  "exploration.save": "存檔",
  "exploration.load": "讀檔",
  "exploration.destinations": "移動地點",
  "exploration.saveLoad": "存檔與讀檔",
  "exploration.notice.destinationUnavailable": "這個移動地點仍在準備中。",
  "exploration.notice.eventPreparing": "這個事件仍在準備中。",
  "conversation.talk": "聊天",
  "conversation.invite": "邀請",
  "conversation.approach": "接近",
  "conversation.end": "結束對話",
  "conversation.screen": "對話",
  "magic.search": "搜尋",
  "magic.teleport": "傳送",
  "magic.error.invalidCost": "魔法的 MP 消耗值不正確。",
  "magic.error.insufficientMp": "MP 不足。",
  "magic.notice.used.search": "使用了搜尋。",
  "magic.notice.used.teleport": "使用了傳送。",
  "magic.search.namePlaceholder": "輸入名字",
  "magic.search.submit": "搜尋",
  "magic.search.result": "{sentence}",
  "magic.search.eliminated": "{name}似乎已不在人世。",
  "magic.search.playerHarem": "{name}似乎在後宮裡。",
  "magic.search.rivalHarem": "{name}似乎在路易瓦的後宮裡。",
  "magic.search.trainingRoom": "{name}似乎在調教室裡。",
  "magic.search.dating": "{name}似乎正在約會。",
  "magic.search.location": "{name}似乎在{location}。",
  "magic.search.unavailable": "似乎無法搜尋那個人的目前位置。",
  "magic.search.notFound": "似乎找不到那個名字的人。",
  "save.title.save": "存檔",
  "save.title.load": "讀檔",
  "save.slot": "欄位 {slot}",
  "save.empty": "空白",
  "save.export": "匯出存檔資料",
  "save.import": "匯入存檔資料",
  "save.confirm.overwrite": "要覆寫欄位 {slot} 嗎？",
  "save.confirm.load": "要讀取欄位 {slot} 嗎？",
  "save.confirm.import": "要取代目前的 10 個存檔欄位嗎？",
  "save.notice.saved": "已儲存至欄位 {slot}。",
  "save.notice.exported": "已匯出 10 個存檔欄位。",
  "save.notice.imported": "已匯入存檔資料。",
  "save.error.read": "無法讀取存檔資料。",
  "save.error.save": "存檔失敗。",
  "save.error.import": "匯入失敗。",
  "save.error.open": "無法開啟。",
  "save.reason.explorationOnly": "只有在自由探索中才能存檔。",
  "save.reason.aloneOnly": "只有單獨行動時才能存檔。",
  "save.reason.eventActive": "事件進行中無法存檔。",
  "location.castleFront.destination.to-quing": "前往昆格鎮",
  "location.castleFront.destination.castle-entrance": "進入魔王城",
  "location.castleEntrance.destination.leave-castle": "前往城外",
  "location.quingTown.destination.to-castle": "前往魔王城前",
  "location.quingTown.destination.to-park": "前往森林公園",
  "location.quingTown.destination.carriage": "搭乘馬車",
  "location.quingTown.destination.enter-inn": "進入旅店",
  "location.forestPark.destination.back-to-town": "前往旅店前",
  "destination.secluded-place": "前往不引人注意的地方",
  "location.castleEntrance.npc.guide.name": "城堡嚮導",
  "location.castleEntrance.npc.guide.action": "與嚮導交談",
  "location.castleEntrance.object.castle-pillar": "大廳的柱子",
  "location.quingTown.object.hero-statue": "勇者像",
  "location.quingTown.object.fountain": "噴水池",
  "location.forestPark.object.small-waterfall": "小瀑布",
  "location.forestPark.object.small-waterfall.icon": "瀑",
  "location.forestPark.object.park-bench": "樹蔭下的長椅",
  "character.03.name": "麥特",
  "event.castle-guide-sample.greeting.line.0.speaker": "嚮導",
  "event.castle-guide-sample.greeting.line.0.text": "歡迎來到魔王城。",
  "event.castle-guide-sample.greeting.line.1.speaker": "嚮導",
  "event.castle-guide-sample.greeting.line.1.text": "請問有什麼需要嗎？",
  "event.castle-guide-sample.greeting.choice.ask-castle": "詢問城內情況",
  "event.castle-guide-sample.greeting.choice.leave": "結束對話",
  "event.castle-guide-sample.castle-info.line.0.speaker": "嚮導",
  "event.castle-guide-sample.castle-info.line.0.text": "正面的階梯通往謁見廳。",
  "event.castle-guide-sample.castle-info.line.1.speaker": "嚮導",
  "event.castle-guide-sample.castle-info.line.1.text": "請一路小心。",
  "scene.openingWorld": "世界觀",
  "scene.tournament": "魔王決定鬥技大會",
  "scene.throneRoom": "魔王城・謁見廳",
  "scene.castleEntrance": "魔王城・入口大廳",
  "event.opening-world-introduction.world.line.0.text": "這是一個\n性別刻板印象完全顛倒的世界",
  "event.opening-world-introduction.world.line.1.text": "這是一個能生育子女的「女人」被視為強者的世界\n也是「女男」的歷史徹底顛倒的世界",
  "event.opening-world-introduction.world.line.2.text": "在這個世界的史前時代，強壯的「女人」終年外出狩獵\n而照顧孩子的是柔弱的「男人」",
  "event.opening-world-introduction.world.line.3.text": "「女人」讓「男人」吃獵物的殘餘\n數千年來使「男人」挨餓，男人的身體因而變得纖細",
  "event.opening-world-introduction.world.line.4.text": "在這個世界，「女人」穿上裙子\n會被嘲笑是在「男裝」",
  "event.opening-world-introduction.world.line.5.text": "這個世界所使用的語言\n並不是我們熟悉的語言",
  "event.opening-world-introduction.world.line.6.text": "「少年」一詞指的是年輕的「女人」\n這裡有「少男」一詞，卻不存在「少女」一詞",
  "event.opening-world-introduction.world.line.7.text": "這裡有「男王」，卻不存在「女王」\n這裡有「淑男」，卻不存在「淑女」",
  "event.opening-world-introduction.world.line.8.text": "這個世界所使用的文字\n也不是如今映入我們眼中的文字",
  "event.opening-world-introduction.world.line.9.text": "表示耕作的「男」字\n以及描繪手持石斧身姿的「父」字",
  "event.opening-world-introduction.world.line.10.text": "奴、娼、妾、姦、嫉等帶有女字旁的字\n在這個世界從一開始就不存在",
  "event.opening-world-introduction.world.line.11.text": "這是一個\n性別刻板印象完全顛倒的世界",
};

const translations: Record<Locale, Record<string, string>> = {
  ja: {},
  "zh-TW": zhTW,
};

function interpolate(template: string, params: TranslationParams = {}) {
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name)
      ? String(params[name])
      : match,
  );
}

function readInitialLocale(): Locale {
  try {
    return window.localStorage.getItem(LOCALE_STORAGE_KEY) === "zh-TW"
      ? "zh-TW"
      : "ja";
  } catch {
    return "ja";
  }
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, japanese: string, params?: TranslationParams) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const value = useMemo<I18nContextValue>(() => {
    const setLocale = (nextLocale: Locale) => {
      setLocaleState(nextLocale);
      document.documentElement.lang = nextLocale;
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      } catch {
        // The selected locale still applies for this session.
      }
    };
    return {
      locale,
      setLocale,
      t(key, japanese, params) {
        return interpolate(translations[locale][key] ?? japanese, params);
      },
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}

export function eventLineKey(
  eventId: string,
  nodeId: string,
  lineIndex: number,
  field: "speaker" | "text",
) {
  return `event.${eventId}.${nodeId}.line.${lineIndex}.${field}`;
}

export function eventPageLineKey(
  eventId: string,
  nodeId: string,
  pageIndex: number,
  lineIndex: number,
  runIndex: number,
) {
  return `event.${eventId}.${nodeId}.page.${pageIndex}.line.${lineIndex}.run.${runIndex}`;
}

export function eventChoiceKey(
  eventId: string,
  nodeId: string,
  choiceId: string,
) {
  return `event.${eventId}.${nodeId}.choice.${choiceId}`;
}
