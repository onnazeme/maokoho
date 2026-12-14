/** Shared player-choice skeleton used by every dialogue and event flow. */
export interface ChoiceDefinition {
  readonly id: string;
  readonly label: string;
  /** Visible but intentionally unavailable until its linked condition is met. */
  readonly disabled?: boolean;
  /** Keep an authored multiline label legible within its existing grid cell. */
  readonly fitLabel?: boolean;
  /** Formal text routing is shared by choices on every UI surface. */
  readonly developerTextSource?: import("./dialogue").DialogueTextSource;
}

export function commonSourceChoice<T extends ChoiceDefinition>(choice:T,exportName:string,path:Array<string|number>):T&ChoiceDefinition {
  return {...choice,developerTextSource:{kind:"commonDialogue",exportName,path,lines:[choice.label]}};
}
