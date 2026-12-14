import type { CharacterConversationDialogue } from "../../game/conversation";
import type { CharacterDepartureDialogue } from "../../game/departure";
import type { CharacterGreetingDialogue } from "../../game/dialogue";
import type { EventPage } from "../../game/eventEngine";

export const CharacterDialogueKeys = [
  "GreetingDialogue",
  "ConversationDialogue",
  "DepartureDialogue",
  "ContactDialogue",
] as const;

export type CharacterDialogueKey = (typeof CharacterDialogueKeys)[number];

export interface CharacterContactDialogueContent {
  eventId: string;
  busyEventId?: string;
  avoidingEventId?: string;
  unknown: EventPage;
  acceptedPreferred: EventPage;
  acceptedNeutral: EventPage;
  acceptedDisliked: EventPage;
  acceptedAfterRefusal: EventPage;
  impression: Readonly<Record<"excellent" | "good" | "terrible" | "bad" | "ordinary", EventPage>>;
  acquainted: EventPage;
  profile: readonly EventPage[];
  rejected: EventPage;
  repeatedRejected: EventPage;
  rejectedHomeOrSleep: EventPage;
  repeatedRejectedHomeOrSleep: EventPage;
  secondRejected: EventPage;
  busy?: { accepted: EventPage; refused: EventPage; repeatedRefused: EventPage };
  trainingOpening?: Readonly<Record<string, readonly string[]>>;
  trainingOpeningExpressions?: Readonly<Partial<Record<string, import("../../game/state").ExpressionId>>>;
  /** CE116 character-only lines; CE115 conditions, choices, and effects stay common. */
  avoiding?: Readonly<
    Record<
      "harassment" | "awkward" | "resentment",
      {
        awake: readonly string[];
        sleeping: readonly string[];
      }
    >
  >;
  /** CE2/66: conditions/effects belong to the shared sleep-contact resolver. */
  sleep?: {
    sleeping: EventPage;
    unknown: EventPage;
    refused: EventPage;
    apologized: EventPage;
    accepted: readonly string[];
  };
}

export interface CharacterDialogueModule {
  CharacterId: string;
  GreetingDialogue: CharacterGreetingDialogue;
  ConversationDialogue: CharacterConversationDialogue;
  DepartureDialogue: CharacterDepartureDialogue;
  ContactDialogue: CharacterContactDialogueContent;
}
