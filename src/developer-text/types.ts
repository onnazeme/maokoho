export type EditableTextKind =
  | "eventSpeaker"
  | "eventText"
  | "eventChoice"
  | "characterName"
  | "locationName"
  | "destinationLabel"
  | "functionalNpc"
  | "locationObject"
  | "bystanderSpeaker"
  | "bystanderText"
  | "uiLabel";

export type EditableTextDescriptor =
  | {
      kind: "event";
      eventId: string;
      nodeId: string;
      pageIndex: number;
      field: "speaker" | "lineText" | "runText" | "nodePages" | "choice";
      lineIndex?: number;
      runIndex?: number;
      choiceId?: string;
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
  | { kind: "ui"; source: "conversation" | "exploration"; key: string };

export interface EditableTextEntry {
  id: string;
  kind: EditableTextKind;
  label: string;
  value: string;
  descriptor: EditableTextDescriptor;
}

export interface EditableTextSaveChange {
  descriptor: EditableTextDescriptor;
  expectedValue: string;
  value: string;
}
