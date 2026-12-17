export const STATUS_BAR_ITEM_IDS = [
  "environment",
  "configure",
  "selectDefconfig",
  "pinmux",
  "guiConfig",
  "build",
  "clean",
  "fullClean",
  "viewMap",
] as const;

export type StatusBarItemId = (typeof STATUS_BAR_ITEM_IDS)[number];

export const DEFAULT_STATUS_BAR_ITEMS: StatusBarItemId[] = [
  "environment",
  "selectDefconfig",
  "pinmux",
  "guiConfig",
  "build",
  "fullClean",
  "viewMap",
];

const SUPPORTED = new Set<string>(STATUS_BAR_ITEM_IDS);

export function normalizeStatusBarItems(value: unknown): StatusBarItemId[] {
  if (!Array.isArray(value)) {
    return [...DEFAULT_STATUS_BAR_ITEMS];
  }
  const seen = new Set<StatusBarItemId>();
  const result: StatusBarItemId[] = [];
  for (const raw of value) {
    if (typeof raw !== "string") continue;
    const id = raw.trim() as StatusBarItemId;
    if (!SUPPORTED.has(id) || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}
