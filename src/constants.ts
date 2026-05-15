export const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;

export const PACE_OPTIONS = [
  { id: "relaxed", label: "悠闲" },
  { id: "balanced", label: "适中" },
  { id: "packed", label: "紧凑" },
] as const;

export type PaceId = (typeof PACE_OPTIONS)[number]["id"];
