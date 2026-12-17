import * as assert from "assert";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  discoverImdeProjectRoot,
  findImdeProjectRoot,
  isImdeProjectRoot,
  MAX_PROJECT_SEARCH_DEPTH,
} from "../src/projectDiscovery";

let passed = 0;
let failed = 0;

function check(condition: boolean, message: string): void {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error("  FAIL:", message);
  }
}

function withTempTree(run: (root: string) => void): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "imde-project-discovery-"));
  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function writeFile(filePath: string, content = ""): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

withTempTree(root => {
  const sdk = path.join(root, "sdk");
  writeFile(path.join(sdk, "imde.json"), "{}");
  check(isImdeProjectRoot(sdk), "imde.json identifies a project root with any directory name");
  check(findImdeProjectRoot(root) === sdk, "finds a child project root from a parent workspace");
  check(findImdeProjectRoot(sdk) === sdk, "finds the project root from the project itself");

  const nested = path.join(sdk, "app", "entry");
  fs.mkdirSync(nested, { recursive: true });
  check(findImdeProjectRoot(nested) === sdk, "walks upward to an ancestor project root");
});

withTempTree(root => {
  const deep = path.join(root, "a", "b", "c");
  writeFile(path.join(deep, "imde.json"), "{}");
  check(findImdeProjectRoot(root) === deep, "discovers a renamed SDK project exactly 3 levels below the workspace");
});

withTempTree(root => {
  const tooDeep = path.join(root, "a", "b", "c", "d", "imde-project");
  writeFile(path.join(tooDeep, "imde.json"), "{}");
  check(findImdeProjectRoot(root) === null, `does not search beyond ${MAX_PROJECT_SEARCH_DEPTH} levels`);
});

withTempTree(root => {
  const ignored = path.join(root, "node_modules", "fake-sdk");
  writeFile(path.join(ignored, "imde.json"), "{}");
  check(findImdeProjectRoot(root) === null, "ignores dependency/build directories during discovery");
});

withTempTree(root => {
  const project = path.join(root, "custom", "renamed-project");
  writeFile(path.join(project, "imde.json"), "{}");
  const other = path.join(root, "other");
  fs.mkdirSync(other, { recursive: true });

  const configured = discoverImdeProjectRoot({
    configuredProjectDir: project,
    workspaceFolders: [other],
  });
  check(configured.root === project, "explicit projectDir overrides workspace discovery");

  const relative = discoverImdeProjectRoot({
    configuredProjectDir: "../custom/renamed-project",
    workspaceFolders: [path.join(root, "other")],
  });
  check(relative.root === project, "relative projectDir resolves against the workspace folder");
});

withTempTree(root => {
  const project = path.join(root, "legacy-sdk");
  writeFile(path.join(project, "tools", "imde", "imde.py"), "# cli\n");
  writeFile(path.join(project, "Kconfig"), "mainmenu \"Legacy\"\n");
  check(isImdeProjectRoot(project), "legacy SDK without imde.json is identified by CLI and Kconfig");
});

console.log(`Project discovery: ${passed} passed, ${failed} failed.`);
assert.strictEqual(failed, 0);
