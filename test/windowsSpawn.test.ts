import * as assert from "assert";
import {
  buildCmdCommandLine,
  quoteCmdArgument,
  resolveSpawnCommand,
} from "../src/windowsSpawn";

assert.strictEqual(quoteCmdArgument("imde.cmd"), '"imde.cmd"');
assert.strictEqual(quoteCmdArgument("C:\\Users\\user\\My Project\\imde.cmd"), '"C:\\Users\\user\\My Project\\imde.cmd"');
assert.strictEqual(quoteCmdArgument('say "hello"'), '"say ""hello"""');
assert.strictEqual(quoteCmdArgument(""), '""');

const commandLine = buildCmdCommandLine(
  "C:\\Users\\user\\My Project\\tools\\imde\\bin\\imde.cmd",
  ["--project-dir", "C:\\Users\\user\\My Project", "select-defconfig"],
);
assert.strictEqual(
  commandLine,
  '"C:\\Users\\user\\My Project\\tools\\imde\\bin\\imde.cmd" "--project-dir" "C:\\Users\\user\\My Project" "select-defconfig"',
);

const windowsCmd = resolveSpawnCommand(
  "C:\\work\\proj\\tools\\imde\\bin\\imde.cmd",
  ["--project-dir", "C:\\work\\proj", "build"],
  "win32",
  "C:\\Windows\\System32\\cmd.exe",
);
assert.strictEqual(windowsCmd.exe, "C:\\Windows\\System32\\cmd.exe");
assert.deepStrictEqual(windowsCmd.args, [
  "/d",
  "/s",
  "/c",
  '""C:\\work\\proj\\tools\\imde\\bin\\imde.cmd" "--project-dir" "C:\\work\\proj" "build""',
]);
assert.strictEqual(windowsCmd.windowsVerbatimArguments, true);

const windowsBat = resolveSpawnCommand("C:\\work\\imde.BAT", ["doctor"], "win32");
assert.strictEqual(windowsBat.exe, "cmd.exe");
assert.deepStrictEqual(windowsBat.args, ["/d", "/s", "/c", '""C:\\work\\imde.BAT" "doctor""']);

const windowsExe = resolveSpawnCommand("C:\\work\\imde.exe", ["doctor"], "win32");
assert.deepStrictEqual(windowsExe, { exe: "C:\\work\\imde.exe", args: ["doctor"] });

const unix = resolveSpawnCommand("/work/proj/tools/imde/bin/imde", ["build"], "linux");
assert.deepStrictEqual(unix, { exe: "/work/proj/tools/imde/bin/imde", args: ["build"] });

console.log("Windows spawn: cmd.exe invocation, quoting, and non-batch compatibility passed.");
