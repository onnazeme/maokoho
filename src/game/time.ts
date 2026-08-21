import type { GameState } from "./state";

export const TURNS_PER_HOUR = 4;
export const TURNS_PER_DAY = 96;
export const MINUTES_PER_DAY = 1440;

export type TimeBandId =
  | "00-06"
  | "06-09"
  | "09-12"
  | "12-15"
  | "15-18"
  | "18-21"
  | "21-24";

const TIME_BAND_START_TURNS: readonly [number, TimeBandId][] = [
  [24, "06-09"],
  [36, "09-12"],
  [48, "12-15"],
  [60, "15-18"],
  [72, "18-21"],
  [84, "21-24"],
];

export interface WorldClock {
  day: number;
  weekdayIndex: number;
  weekdayId: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
  turnOfDay: number;
  hour: number;
  minute: number;
  timeBand: TimeBandId;
  totalMinutes: number;
}

const weekdays: WorldClock["weekdayId"][] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
];

export function getWorldClock(totalTurns: number): WorldClock {
  if (!Number.isInteger(totalTurns) || totalTurns < 0) {
    throw new Error("世界時間必須是0以上的整數回合。");
  }
  const day = Math.floor(totalTurns / TURNS_PER_DAY) + 1;
  const turnOfDay = totalTurns % TURNS_PER_DAY;
  const band = [...TIME_BAND_START_TURNS]
    .reverse()
    .find(([start]) => turnOfDay >= start)?.[1] ?? "00-06";
  const totalMinutes = totalTurns * 15;
  const minuteOfDay = (turnOfDay * 15) % MINUTES_PER_DAY;
  const weekdayIndex = (day - 1) % weekdays.length;

  return {
    day,
    weekdayIndex,
    weekdayId: weekdays[weekdayIndex],
    turnOfDay,
    hour: Math.floor(minuteOfDay / 60),
    minute: minuteOfDay % 60,
    timeBand: band,
    totalMinutes,
  };
}

export function getTimeBandStartTurn(timeBand: TimeBandId) {
  if (timeBand === "00-06") return 0;
  return TIME_BAND_START_TURNS.find(([, band]) => band === timeBand)?.[0] ?? 0;
}

export function getWorldClockFromState(gameState: GameState) {
  return getWorldClock(gameState.world.totalTurns);
}
