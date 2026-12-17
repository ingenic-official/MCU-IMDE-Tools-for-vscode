export const SUPPORTED_LOCALES = [
  "en",
  "zh-cn",
  "zh-tw",
  "tr",
  "es",
  "ko",
  "ja",
  "de",
  "fr",
  "sv",
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export function normalizeLocale(locale: string | undefined): SupportedLocale {
  const normalized = (locale || "en").toLowerCase().replace(/_/g, "-");
  if ((SUPPORTED_LOCALES as readonly string[]).includes(normalized)) {
    return normalized as SupportedLocale;
  }
  if (normalized.startsWith("zh")) {
    return normalized.includes("tw") || normalized.includes("hk") || normalized.includes("mo")
      ? "zh-tw"
      : "zh-cn";
  }
  const base = normalized.split("-")[0];
  return (SUPPORTED_LOCALES as readonly string[]).includes(base)
    ? (base as SupportedLocale)
    : "en";
}
