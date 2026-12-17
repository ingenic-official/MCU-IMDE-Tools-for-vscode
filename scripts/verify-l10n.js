#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const locales = ["zh-cn", "zh-tw", "tr", "es", "ko", "ja", "de", "fr", "sv"];
const packageNlsPath = path.join(root, "package.nls.json");
const packageJsonPath = path.join(root, "package.json");
const bundlePath = path.join(root, "l10n", "bundle.l10n.json");
const messagesPath = path.join(root, "src", "i18n", "messages.ts");

function fail(message) {
  console.error(`[l10n] ${message}`);
  process.exitCode = 1;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    fail(`Unable to parse ${path.relative(root, file)}: ${error.message}`);
    return null;
  }
}

function placeholders(value) {
  return Array.from(String(value).matchAll(/\{(\d+)\}/g), match => match[1]).sort().join(",");
}

function checkLocaleFile(file, source, label) {
  if (!fs.existsSync(file)) {
    fail(`Missing translation file: ${path.relative(root, file)}`);
    return;
  }
  const translated = readJson(file);
  if (!translated) return;
  const missing = Object.keys(source).filter(key => !(key in translated));
  const extra = Object.keys(translated).filter(key => !(key in source));
  if (missing.length) {
    fail(`${label}: missing ${missing.length} key(s): ${missing.slice(0, 8).join(", ")}${missing.length > 8 ? " ..." : ""}`);
  }
  if (extra.length) {
    fail(`${label}: ${extra.length} unexpected key(s): ${extra.slice(0, 8).join(", ")}`);
  }
  for (const [key, value] of Object.entries(translated)) {
    if (typeof value !== "string" || !value.trim()) {
      fail(`${label}: empty translation for ${key}`);
      continue;
    }
    if (placeholders(value) !== placeholders(source[key])) {
      fail(`${label}: placeholder mismatch for "${key}" (${placeholders(source[key])} != ${placeholders(value)})`);
    }
    if (/[\u4e00-\u9fff]/.test(source[key]) || /[\u4e00-\u9fff]/.test(value)) {
      // Chinese source keys are never expected in the English source bundle.
      if (/[\u4e00-\u9fff]/.test(source[key])) {
        fail(`${label}: source key for "${key}" still contains Chinese text`);
      }
    }
  }
}

const packageJson = readJson(packageJsonPath);
if (!packageJson || packageJson.l10n !== "./l10n") {
  fail("package.json must declare `l10n: \"./l10n\"`");
}

const packageSource = readJson(packageNlsPath);
const bundleSource = readJson(bundlePath);
if (!packageSource) fail("Missing package.nls.json");
if (!bundleSource) fail("Missing l10n/bundle.l10n.json");
if (packageSource && bundleSource) {
  for (const locale of locales) {
    checkLocaleFile(path.join(root, `package.nls.${locale}.json`), packageSource, `package.nls.${locale}.json`);
    checkLocaleFile(path.join(root, "l10n", `bundle.l10n.${locale}.json`), bundleSource, `bundle.l10n.${locale}.json`);
  }
}

if (bundleSource && fs.existsSync(messagesPath)) {
  const messagesText = fs.readFileSync(messagesPath, "utf8");
  const messageValues = [];
  for (const match of messagesText.matchAll(/^\s*"[^"]+":\s*"((?:[^"\\]|\\.)*)"/gm)) {
    try {
      const value = JSON.parse(`"${match[1]}"`);
      if (!messageValues.includes(value)) messageValues.push(value);
    } catch (error) {
      fail(`Unable to parse a string in src/i18n/messages.ts: ${error.message}`);
    }
  }
  const missing = messageValues.filter(value => !(value in bundleSource));
  if (missing.length) {
    fail(`l10n/bundle.l10n.json is out of sync with src/i18n/messages.ts; missing ${missing.length} value(s): ${missing.slice(0, 8).join(", ")}`);
  }
}

const packageText = fs.readFileSync(packageJsonPath, "utf8");
if (!packageText.includes('"%"') && !/%[A-Za-z0-9_.-]+%/.test(packageText)) {
  fail("package.json does not contain any %key% localization references");
}

function collectManifestRefs(value, refs = []) {
  if (typeof value === "string") {
    const match = /^%(.*)%$/.exec(value);
    if (match) refs.push(match[1]);
  } else if (Array.isArray(value)) {
    value.forEach(item => collectManifestRefs(item, refs));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach(item => collectManifestRefs(item, refs));
  }
  return refs;
}

if (packageJson && packageSource) {
  const refs = new Set(collectManifestRefs(packageJson.contributes));
  for (const ref of refs) {
    if (!(ref in packageSource)) fail(`package.json references missing package.nls key: ${ref}`);
  }
}
