import { normalizeLocale, SupportedLocale } from "./locales";
import { MESSAGES, MessageKey, localize } from "./messages";

export { normalizeLocale, SupportedLocale } from "./locales";
export { MESSAGES, message, localize } from "./messages";
export type { MessageKey, MessageText } from "./messages";

/** Webview message keys are the same English source strings used by VS Code l10n. */
export type WebviewKey = MessageKey;

export const WEBVIEW_KEYS = Object.keys(MESSAGES) as WebviewKey[];

export function getWebviewDictionary(): Record<string, string> {
  const vscode = loadVscode();
  const bundle: Record<string, string> = vscode?.l10n?.bundle || {};
  const result: Record<string, string> = {};
  for (const key of WEBVIEW_KEYS) {
    const source = MESSAGES[key];
    const translated = bundle[source] || localize(source);
    result[key] = translated;
    result[source] = translated;
  }
  return result;
}

export function getWebviewLocale(): SupportedLocale {
  return normalizeLocale(loadVscode()?.env?.language as string | undefined);
}

export function getWebviewI18nPayload(): {
  locale: SupportedLocale;
  translations: Record<string, string>;
} {
  return {
    locale: getWebviewLocale(),
    translations: getWebviewDictionary(),
  };
}

export function t(key: WebviewKey, ...args: Array<string | number | boolean>): string {
  return localize(MESSAGES[key], ...args);
}

export default t;

function loadVscode(): {
  env?: { language?: string };
  l10n?: {
    bundle?: Record<string, string>;
    t: (message: string, ...args: Array<string | number | boolean>) => string;
  };
} | undefined {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require("vscode");
  } catch {
    return undefined;
  }
}
