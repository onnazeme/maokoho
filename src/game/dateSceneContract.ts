import type { EventDefinition, EventPage } from "./eventEngine";

/** Semantic date-scene data, not RPG Maker commands or numbered variable storage. */
export type DateSceneValue = string | number | boolean
  | { local: string }
  | { field: string }
  | { random: readonly [number, number] }
  | { character: string; stat: "affection" | "desire" | "submission"; legacyOffset?: boolean }
  | { character: string; trait: string }
  | { operator: string; left: DateSceneValue; right?: DateSceneValue };

export type DateSceneStep =
  | { kind: "relationship"; characterId: string; stat: "affection" | "desire" | "submission"; delta: number }
  | { kind: "characterVoice"; characterId: string; nodeId: string }
  | { kind: "branch"; when: DateSceneValue; yes: DateSceneStep[]; no: DateSceneStep[] }
  | { kind: "choices"; nodeId: string; branches: Record<string, DateSceneStep[]>; cancelIndex: number }
  | { kind: "availability"; when: DateSceneValue }
  | { kind: "page"; nodeId: string; companionSpeaker?: boolean }
  | { kind: "reactionPage"; companionSpeaker?: boolean }
  | { kind: "local"; name: string; value: DateSceneValue }
  | { kind: "narration"; nodeId: string }
  | { kind: "heat"; delta: DateSceneValue }
  | { kind: "deferredCharacterDialogue"; source: string }
  | { kind: "refreshCompanion" | "applyManner" | "comparePreference" | "compareRelationship"
      | "selectReaction" | "consume" | "time" | "returnToLocation" | "stop"
      | "consumeBathTicket" | "restoreBathOutfit" | "beginMixedBath" | "enterLiveTheater" | "leaveLiveTheater"
      | "refreshLiveTheater" | "returnFromLiveTheater" | "requestMapRefresh" };


export interface DateSceneProgram {
  activatedByWrapper: boolean;
  steps: DateSceneStep[];
}

export interface DateSceneRuntime {
  remaining: DateSceneStep[];
  locals: Record<string, string | number | boolean>;
  narrationNodeId?: string;
  selectedReaction?: EventPage[];
  preferenceMatch: boolean;
  preferenceOpposition: boolean;
  allowedChoiceIds: string[];
  choiceBranches?: Record<string, DateSceneStep[]>;
  /** Override only for sourced CE127 pages; ordinary pages remain formal event nodes. */
  reactionPages?: EventPage[];
  sceneDetail: string;
  companionSpeaker?: boolean;
  sceneId?: string;
  /** Source S26 OFF, consumed after the source event interpreter returns. */
  pendingMapRefresh?: boolean;
  voiceCharacterId?: string;
}

export interface DateSceneBinding {
  id: string;
  event: EventDefinition;
  program: DateSceneProgram;
  locationId: string;
  objectIds: readonly string[];
  usedInteractionIds: readonly string[];
  scenario?: number;
  entranceScenarios?: Readonly<Record<string, number>>;
}
