import * as assert from "assert";
import {
  buildPowerShellTerminalScript,
  detectTerminalLogEncoding,
  encodePowerShellScript,
  TerminalLogDecoder,
  UTF8_BOM,
} from "../src/terminalEncoding";

const script = buildPowerShellTerminalScript({
  visibleCommand: "python tools/imde/imde.py build",
  cwd: "C:\\work\\proj",
  logFile: "C:\\Temp\\imde\\command.log",
  exitFile: "C:\\Temp\\imde\\exit.code",
  pidFile: "C:\\Temp\\imde\\command.pid",
  commandLine: "python tools/imde/imde.py build",
  quote: value => `'${value.replace(/'/g, "''")}'`,
});

assert.ok(script.includes("[Console]::OutputEncoding = $__imde_utf8"));
assert.ok(script.includes("[System.Console]::OutputEncoding = $__imde_utf8"));
assert.ok(script.includes("$OutputEncoding = $__imde_utf8"));
assert.ok(script.includes("$env:PYTHONIOENCODING = 'utf-8'"));
assert.ok(script.includes("System.IO.StreamWriter"));
assert.ok(script.includes("[System.IO.StreamWriter]::new("));
assert.ok(script.includes("[Console]::Out.WriteLine($__imde_line)"));
assert.ok(script.includes("$__imde_log.WriteLine($__imde_line)"));
assert.ok(!script.includes("Tee-Object"));

const encodedScript = encodePowerShellScript(script);
assert.deepStrictEqual(encodedScript.subarray(0, 3), UTF8_BOM);
assert.ok(encodedScript.subarray(3).toString("utf8").includes("C:\\work\\proj"));

assert.strictEqual(detectTerminalLogEncoding(Buffer.from("plain utf8", "utf8")), "utf8");
assert.strictEqual(detectTerminalLogEncoding(Buffer.from([0xff, 0xfe, 0x2e, 0x00])), "utf16le");

const utf8Decoder = new TerminalLogDecoder();
const utf8Payload = Buffer.from("· bin\n✓ Build succeeded\n", "utf8");
const utf8Parts: string[] = [];
for (let offset = 0; offset < utf8Payload.length; offset += 1) {
  utf8Parts.push(utf8Decoder.write(utf8Payload.subarray(offset, offset + 1)));
}
utf8Parts.push(utf8Decoder.end());
const utf8Text = utf8Parts.join("");
assert.strictEqual(utf8Text, "· bin\n✓ Build succeeded\n");

const utf8BomDecoder = new TerminalLogDecoder();
assert.strictEqual(
  utf8BomDecoder.write(Buffer.concat([UTF8_BOM, Buffer.from("· 芯片", "utf8")])) + utf8BomDecoder.end(),
  "· 芯片",
);

const utf16Decoder = new TerminalLogDecoder();
const utf16Payload = Buffer.concat([
  Buffer.from([0xff, 0xfe]),
  Buffer.from("· bin\n✓ Build succeeded\n", "utf16le"),
]);
const utf16Parts: string[] = [];
for (let offset = 0; offset < utf16Payload.length; offset += 3) {
  utf16Parts.push(utf16Decoder.write(utf16Payload.subarray(offset, offset + 3)));
}
utf16Parts.push(utf16Decoder.end());
assert.strictEqual(utf16Parts.join(""), "· bin\n✓ Build succeeded\n");

console.log("Terminal encoding: PowerShell UTF-8 wrapper, BOM script, UTF-8 and UTF-16LE logs passed.");
