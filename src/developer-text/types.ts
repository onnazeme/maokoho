import type { CharacterPortraitEntry } from "../game/dialoguePortrait";

export type EditablePortrait = CharacterPortraitEntry & {
  variant: string;
  expression: number;
};

export type EditableTextKind =
  | "eventSpeaker"
  | "eventText"
  | "choice"
  | "characterName"
  | "locationName"
  | "destinationLabel"
  | "functionalNpc"
  | "locationObject"
  | "bystanderSpeaker"
  | "bystanderText"
  | "conversationText"
  | "presenceStatus"
  | "uiLabel";

export type EditableTextDescriptor =
  | {
      kind: "event";
      eventId: string;
      nodeId: string;
      pageIndex: number;
      field: "speaker" | "lineText" | "runText" | "nodePages" | "pageText" | "choice";
      lineIndex?: number;
      runIndex?: number;
      choiceId?: string;
      /** Identifies a generated character page when its speaker is edited. */
      pageText?: string;
      sourceCharacterId?: string;
      sourceChoiceGroup?: "contactApproaches";
      sourceCharacterEventId?: string;
      sourceEventRootKind?: "factory" | "variable";
      sourceEventRootName?: string;
    }
  | { kind: "character"; characterId: string }
  | {
      kind: "location";
      locationId: string;
      field: "name" | "destination" | "functionalNpcName" | "functionalNpcAction" | "objectName" | "objectIcon";
      itemId?: string;
    }
  | {
      kind: "bystander";
      conversationId: string;
      turnIndex: number;
      field: "speaker" | "text";
    }
  | {
      kind: "conversation";
      source: "character";
      characterId: string;
      field: "pageText" | "choice";
      exportName: string;
      path: Array<string | number>;
      lineEmphasis?: Array<"redBold" | "goldBold" | "narration" | undefined>;
    }
  | {
      kind: "conversation";
      source: "common";
      field: "pageText" | "choice";
      exportName: string;
      path: Array<string | number>;
      lineEmphasis?: Array<"redBold" | "goldBold" | "narration" | undefined>;
    }
  | { kind: "scheduleStatus"; characterId: string; statusKey: string }
  | { kind: "ui"; source: "conversation" | "exploration"; key: string };

export interface EditableTextEntry {
  id: string;
  kind: EditableTextKind;
  label: string;
  value: string;
  descriptor: EditableTextDescriptor;
  portrait?: EditablePortrait;
}

export interface EditableTextSaveChange {
  descriptor: EditableTextDescriptor;
  expectedValue: string;
  value: string;
}
