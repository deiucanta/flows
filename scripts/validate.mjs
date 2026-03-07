import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const flowsDir = path.join(rootDir, "flows");

const STAGE_FILE_RE = /^(?<prefix>\d{2,})-(?<slug>[a-z0-9][a-z0-9-]*)\.md$/;

const parseScalar = (raw) => {
  const value = raw.trim();
  if (value === "") {
    return "";
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
};

const parseFrontmatter = (source) => {
  if (!source.startsWith("---\n")) {
    throw new Error("missing frontmatter opening delimiter");
  }
  const endIndex = source.indexOf("\n---\n", 4);
  if (endIndex === -1) {
    throw new Error("missing frontmatter closing delimiter");
  }

  const header = source.slice(4, endIndex);
  const body = source.slice(endIndex + 5).trim();
  const lines = header.split("\n");
  const data = {};

  for (let index = 0; index < lines.length; index += 1) {
    const line = (lines[index] ?? "").trimEnd();
    if (!line || line.trim().startsWith("#")) {
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!match) {
      throw new Error(`invalid frontmatter line: ${line}`);
    }

    const [, key, rawValue] = match;
    if (rawValue !== "") {
      data[key] = parseScalar(rawValue);
      continue;
    }

    const items = [];
    let scan = index + 1;
    while (scan < lines.length) {
      const nextLine = lines[scan] ?? "";
      const itemMatch = nextLine.match(/^\s*-\s*(.*)$/);
      if (!itemMatch) {
        break;
      }
      items.push(parseScalar(itemMatch[1] ?? ""));
      scan += 1;
    }

    if (items.length > 0) {
      data[key] = items;
      index = scan - 1;
    } else {
      data[key] = "";
    }
  }

  return { body, data };
};

const assertString = (value, label) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${label} must be a non-empty string`);
  }
};

const assertOptionalString = (value, label) => {
  if (value === undefined || value === "") {
    return;
  }
  if (typeof value !== "string") {
    throw new Error(`${label} must be a string`);
  }
};

const assertBoolean = (value, label) => {
  if (value === undefined || value === "") {
    return;
  }
  if (typeof value !== "boolean") {
    throw new Error(`${label} must be a boolean`);
  }
};

const assertStringArray = (value, label) => {
  if (value === undefined || value === "") {
    return;
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`${label} must be string[]`);
  }
};

const validateFlowFile = (flowSlug, parsed) => {
  assertString(parsed.data.name, "flow.name");
  assertString(parsed.data.slug, "flow.slug");
  assertOptionalString(parsed.data.description, "flow.description");
  if (parsed.data.slug !== flowSlug) {
    throw new Error(
      `flow slug mismatch: folder=${flowSlug}, flow.md=${parsed.data.slug}`
    );
  }
};

const validateStageFile = (stageName, parsed) => {
  assertString(parsed.data.name, `${stageName}.name`);
  assertString(parsed.data.agentType, `${stageName}.agentType`);
  assertBoolean(parsed.data.askHumanEnabled, `${stageName}.askHumanEnabled`);
  assertOptionalString(parsed.data.askHumanPrompt, `${stageName}.askHumanPrompt`);
  assertBoolean(parsed.data.proposeEnabled, `${stageName}.proposeEnabled`);
  assertOptionalString(parsed.data.proposePrompt, `${stageName}.proposePrompt`);
  assertBoolean(parsed.data.nextEnabled, `${stageName}.nextEnabled`);
  assertOptionalString(parsed.data.nextPrompt, `${stageName}.nextPrompt`);
  assertStringArray(parsed.data.stateInputKeys, `${stageName}.stateInputKeys`);
  assertStringArray(parsed.data.stateOutputKeys, `${stageName}.stateOutputKeys`);
  if (parsed.body.trim() === "") {
    throw new Error(`${stageName} body must be non-empty`);
  }
};

const validate = async () => {
  const flowDirs = (await readdir(flowsDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  if (flowDirs.length === 0) {
    throw new Error("no flows found");
  }

  for (const flowSlug of flowDirs) {
    const dir = path.join(flowsDir, flowSlug);
    const names = await readdir(dir);

    if (!names.includes("flow.md")) {
      throw new Error(`${flowSlug}: missing flow.md`);
    }

    const flowSource = await readFile(path.join(dir, "flow.md"), "utf8");
    const flowParsed = parseFrontmatter(flowSource);
    validateFlowFile(flowSlug, flowParsed);

    const stageFiles = names
      .filter((name) => STAGE_FILE_RE.test(name))
      .sort((a, b) => {
        const left = Number.parseInt(a.match(STAGE_FILE_RE).groups.prefix, 10);
        const right = Number.parseInt(b.match(STAGE_FILE_RE).groups.prefix, 10);
        return left - right;
      });

    if (stageFiles.length === 0) {
      throw new Error(`${flowSlug}: no stage files`);
    }

    const prefixes = new Set();
    for (const fileName of stageFiles) {
      const match = fileName.match(STAGE_FILE_RE);
      const prefix = match.groups.prefix;
      if (prefixes.has(prefix)) {
        throw new Error(`${flowSlug}: duplicate stage prefix ${prefix}`);
      }
      prefixes.add(prefix);

      const stageSource = await readFile(path.join(dir, fileName), "utf8");
      const stageParsed = parseFrontmatter(stageSource);
      validateStageFile(`${flowSlug}/${fileName}`, stageParsed);
    }
  }

  console.log(`Validated ${flowDirs.length} flows successfully.`);
};

validate().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
