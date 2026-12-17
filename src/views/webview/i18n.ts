/**
 * Webview-side i18n shim.
 *
 * VS Code owns locale selection in the extension host. The host resolves the
 * active `vscode.l10n` bundle and injects it as `window.__IMDE_I18N__` before
 * the webview script starts. This module only reads that injected data and
 * performs positional argument substitution; it intentionally does not read
 * `navigator.language`.
 */
export type FrontendI18nKeys = string;

interface InjectedI18n {
  locale?: string;
  translations?: Record<string, string>;
}

declare global {
  interface Window {
    __IMDE_I18N__?: InjectedI18n;
  }
}

function currentInjected(): InjectedI18n {
  return typeof window !== "undefined" ? (window.__IMDE_I18N__ || {}) : {};
}

export function getCurrentLocale(): string {
  return currentInjected().locale || "en";
}

export function t(key: string, ...args: Array<string | number | boolean>): string {
  let text = currentInjected().translations?.[key] || key;
  args.forEach((arg, index) => {
    text = text.replace(new RegExp(`\\{${index}\\}`, "g"), String(arg));
  });
  return text;
}

export default t;
