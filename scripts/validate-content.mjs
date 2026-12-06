#!/usr/bin/env node
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const RISKS = new Set(["critical", "medium", "lower"]);
const SCRIPT_STATUSES = new Set(["experimental", "reviewed", "tested"]);
const EXAMPLE_STATUSES = new Set(["none", ...SCRIPT_STATUSES]);
const STATUS_RANK = { experimental: 0, reviewed: 1, tested: 2 };
const DAY_MS = 24 * 60 * 60 * 1000;

function isIsoDate(value) {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function todayUtc() {
  const override = process.env.CONTENT_VALIDATION_TODAY;
  if (override && isIsoDate(override)) return override;
  return new Date().toISOString().slice(0, 10);
}

function parseScalar(raw) {
  const value = raw.trim();
  if (value.startsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'");
  }
  return value;
}

function parseFrontmatter(text, relativePath) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    fail(`${relativePath} must start with YAML frontmatter`);
    return null;
  }
  const data = {};
  const seen = new Set();
  for (const [index, line] of match[1].split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const field = line.match(/^([A-Za-z_][A-Za-z0-9_]*):(?:\s+(.*))?$/);
    if (!field) {
      fail(`${relativePath} frontmatter line ${index + 1} is not a simple key/value scalar`);
      continue;
    }
    const [, key, raw = ""] = field;
    if (seen.has(key)) fail(`${relativePath} frontmatter repeats ${key}`);
    seen.add(key);
    data[key] = parseScalar(raw);
  }
  return data;
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateJsonSchema(schema, value, location, schemaErrors) {
  const type = schema.type;
  if (type === "object" && !isPlainObject(value)) {
    schemaErrors.push(`${location} must be an object`);
    return;
  }
  if (type === "array" && !Array.isArray(value)) {
    schemaErrors.push(`${location} must be an array`);
    return;
  }
  if (type === "string" && typeof value !== "string") {
    schemaErrors.push(`${location} must be a string`);
    return;
  }

  if (schema.enum && !schema.enum.includes(value)) {
    schemaErrors.push(`${location} must be one of ${schema.enum.join(", ")}`);
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      schemaErrors.push(`${location} must be at least ${schema.minLength} characters`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      schemaErrors.push(`${location} must be at most ${schema.maxLength} characters`);
    }
    if (schema.format === "uri") {
      try {
        new URL(value);
      } catch {
        schemaErrors.push(`${location} must be a URI`);
      }
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      schemaErrors.push(`${location} must contain at least ${schema.minItems} item(s)`);
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      schemaErrors.push(`${location} must contain at most ${schema.maxItems} item(s)`);
    }
    if (schema.items) {
      value.forEach((item, index) => validateJsonSchema(schema.items, item, `${location}[${index}]`, schemaErrors));
    }
  }
  if (isPlainObject(value)) {
    for (const required of schema.required ?? []) {
      if (!(required in value)) schemaErrors.push(`${location} is missing required property ${required}`);
    }
    if (schema.additionalProperties === false) {
      const allowed = new Set(Object.keys(schema.properties ?? {}));
      for (const key of Object.keys(value)) {
        if (!allowed.has(key)) schemaErrors.push(`${location} has unexpected property ${key}`);
      }
    }
    for (const [key, propertySchema] of Object.entries(schema.properties ?? {})) {
      if (key in value) validateJsonSchema(propertySchema, value[key], `${location}.${key}`, schemaErrors);
    }
  }
}

async function readJson(relativePath) {
  try {
    return JSON.parse(await readFile(path.join(root, relativePath), "utf8"));
  } catch (error) {
    fail(`${relativePath} is not readable valid JSON: ${error.message}`);
    return null;
  }
}

function validateCatalog(catalog) {
  if (!isPlainObject(catalog)) return;
  if (catalog.schema_version !== 1) fail("catalog.json schema_version must be 1");
  if (!Array.isArray(catalog.groups) || catalog.groups.length === 0) fail("catalog.json needs a nonempty groups array");
  if (!Array.isArray(catalog.skills) || catalog.skills.length === 0) fail("catalog.json needs a nonempty skills array");

  const slugs = new Set();
  for (const [skillIndex, skill] of (catalog.skills ?? []).entries()) {
    const where = `catalog skill[${skillIndex}] (${skill?.slug ?? "missing slug"})`;
    if (!isPlainObject(skill)) {
      fail(`${where} must be an object`);
      continue;
    }
    for (const field of ["slug", "title", "oneLiner", "displayTitle", "overview"]) {
      if (typeof skill[field] !== "string" || !skill[field].trim()) fail(`${where} needs a nonempty ${field}`);
    }
    if (!/^roblox(?:-[a-z0-9]+)*$/.test(skill.slug ?? "")) fail(`${where} slug must be roblox or roblox-* kebab-case`);
    if (slugs.has(skill.slug)) fail(`${where} duplicates slug ${skill.slug}`);
    slugs.add(skill.slug);
    if (skill.hub !== undefined && typeof skill.hub !== "boolean") fail(`${where} hub must be boolean when present`);
    if (!RISKS.has(skill.risk)) fail(`${where} risk must be critical, medium, or lower`);
    for (const field of ["created_at", "last_changed_at"]) {
      if (!isIsoDate(skill[field] ?? "")) fail(`${where} ${field} must be a real YYYY-MM-DD date`);
    }
    if (!Array.isArray(skill.covers) || skill.covers.length === 0 || skill.covers.some((cover) => typeof cover !== "string" || !cover.trim())) {
      fail(`${where} needs nonempty string covers entries`);
    }
    if (!Array.isArray(skill.sources) || skill.sources.length === 0) {
      fail(`${where} needs at least one source`);
    } else {
      const sourceLabels = new Set();
      for (const [sourceIndex, source] of skill.sources.entries()) {
        const sourceWhere = `${where} source[${sourceIndex}]`;
        if (!isPlainObject(source)) {
          fail(`${sourceWhere} must be an object`);
          continue;
        }
        if (typeof source.label !== "string" || !source.label.trim()) fail(`${sourceWhere} needs a nonempty label`);
        if (sourceLabels.has(source.label)) fail(`${sourceWhere} duplicates label ${source.label}`);
        sourceLabels.add(source.label);
        if (!/^https:\/\//.test(source.url ?? "")) fail(`${sourceWhere} url must use https`);
        if (!isIsoDate(source.verified_at ?? "")) fail(`${sourceWhere} verified_at must be a real YYYY-MM-DD date`);
      }
      if (!Array.isArray(skill.cover_sources) || skill.cover_sources.length !== skill.covers?.length) {
        fail(`${where} cover_sources must cite every covers entry exactly once`);
      } else {
        for (const [coverIndex, citations] of skill.cover_sources.entries()) {
          if (!Array.isArray(citations) || citations.length === 0) {
            fail(`${where} cover_sources[${coverIndex}] must be a nonempty array`);
            continue;
          }
          for (const citation of citations) {
            if (!Number.isInteger(citation) || citation < 1 || citation > skill.sources.length) {
              fail(`${where} cover_sources[${coverIndex}] has invalid 1-based source index ${citation}`);
            }
          }
        }
      }
    }

    if (!isPlainObject(skill.examples)) {
      fail(`${where} examples must be an object`);
    } else {
      if (!EXAMPLE_STATUSES.has(skill.examples.status)) {
        fail(`${where} examples.status must be none, experimental, reviewed, or tested`);
      }
      if (!Array.isArray(skill.examples.files)) {
        fail(`${where} examples.files must be an array`);
      } else {
        const scriptPaths = new Set();
        for (const [fileIndex, file] of skill.examples.files.entries()) {
          const fileWhere = `${where} examples.files[${fileIndex}]`;
          if (!isPlainObject(file)) {
            fail(`${fileWhere} must be an object`);
            continue;
          }
          if (!/^scripts\/[A-Za-z0-9._-]+\.lua$/.test(file.path ?? "")) {
            fail(`${fileWhere} path must be scripts/<name>.lua`);
          }
          if (scriptPaths.has(file.path)) fail(`${fileWhere} duplicates ${file.path}`);
          scriptPaths.add(file.path);
          if (!SCRIPT_STATUSES.has(file.status)) fail(`${fileWhere} status must be experimental, reviewed, or tested`);
        }
        if (skill.examples.status === "none" && skill.examples.files.length > 0) {
          fail(`${where} examples.status none cannot list script files`);
        }
      }
    }
  }

  const grouped = [];
  const groupIds = new Set();
  for (const [groupIndex, group] of (catalog.groups ?? []).entries()) {
    const where = `catalog group[${groupIndex}] (${group?.id ?? group?.title ?? "missing id"})`;
    if (!isPlainObject(group)) {
      fail(`${where} must be an object`);
      continue;
    }
    for (const field of ["id", "title", "description"]) {
      if (typeof group[field] !== "string" || !group[field].trim()) fail(`${where} needs a nonempty ${field}`);
    }
    if (groupIds.has(group.id)) fail(`${where} duplicates group id`);
    groupIds.add(group.id);
    if (!Array.isArray(group.skills) || group.skills.length === 0) {
      fail(`${where} needs a nonempty skills array`);
    } else {
      grouped.push(...group.skills);
    }
  }
  for (const slug of slugs) {
    const count = grouped.filter((item) => item === slug).length;
    if (count !== 1) fail(`${slug} occurs ${count} times in catalog groups`);
  }
  for (const slug of grouped) {
    if (!slugs.has(slug)) fail(`catalog groups reference unknown skill ${slug}`);
  }
}

function stripLuaComments(source) {
  const output = [];
  let inBlockComment = false;
  for (const line of source.split(/\r?\n/)) {
    let stripped = "";
    let index = 0;
    let quote = null;
    while (index < line.length) {
      if (inBlockComment) {
        const end = line.indexOf("]]", index);
        if (end === -1) {
          index = line.length;
          break;
        }
        inBlockComment = false;
        index = end + 2;
        continue;
      }
      const char = line[index];
      const pair = line.slice(index, index + 2);
      if (quote) {
        stripped += char;
        if (char === "\\") {
          stripped += line[index + 1] ?? "";
          index += 2;
          continue;
        }
        if (char === quote) quote = null;
        index += 1;
        continue;
      }
      if (pair === "--") {
        if (line.slice(index + 2, index + 4) === "[[") {
          inBlockComment = true;
          index += 4;
          continue;
        }
        break;
      }
      if (char === '"' || char === "'") quote = char;
      stripped += char;
      index += 1;
    }
    output.push(stripped);
  }
  return output.join("\n");
}

const DEPRECATED_PATTERNS = [
  ["ReserveServerAsync", /\bReserveServerAsync\s*\(/, "use server-generated GUIDs with TeleportOptions.ReservedServerId"],
  ["ReservedServerAccessCode", /\bReservedServerAccessCode\b/, "do not write new examples around legacy access-code routing"],
  ["ShouldReserveServer", /\bShouldReserveServer\b/, "use explicit ReservedServerId routing"],
  ["bare wait()", /(^|[^.%:A-Za-z0-9_])wait\s*\(/m, "use task.wait"],
  ["bare spawn()", /(^|[^.%:A-Za-z0-9_])spawn\s*\(/m, "use task.spawn"],
  ["bare delay()", /(^|[^.%:A-Za-z0-9_])delay\s*\(/m, "use task.delay"],
  ["BodyPosition", /\bBodyPosition\b/, "use AlignPosition"],
  ["BodyVelocity", /\bBodyVelocity\b/, "use LinearVelocity"],
  ["BodyGyro", /\bBodyGyro\b/, "use AlignOrientation"],
];

function checkDeprecation(relativePath, source) {
  const code = stripLuaComments(source);
  for (const [label, pattern, replacement] of DEPRECATED_PATTERNS) {
    if (pattern.test(code)) fail(`${relativePath} uses deprecated ${label}; ${replacement}`);
  }
}

function validateMaturityHeader(relativePath, source, expectedStatus) {
  const firstLine = source.split(/\r?\n/, 1)[0];
  if (firstLine !== "--!strict") fail(`${relativePath} must start with --!strict`);
  for (const field of ["Status", "Last verified", "Test coverage", "Intended use"]) {
    if (!new RegExp(`^-- ${field}: .+$`, "m").test(source)) fail(`${relativePath} is missing '-- ${field}:' maturity metadata`);
  }
  const actualStatus = source.match(/^-- Status: (experimental|reviewed|tested)\s*$/m)?.[1];
  if (!actualStatus) {
    fail(`${relativePath} has no valid maturity status header`);
  } else if (actualStatus !== expectedStatus) {
    fail(`${relativePath} status ${actualStatus} disagrees with catalog status ${expectedStatus}`);
  }
  const verified = source.match(/^-- Last verified: (\d{4}-\d{2}-\d{2})\s*$/m)?.[1];
  if (!isIsoDate(verified ?? "")) fail(`${relativePath} Last verified must be a real YYYY-MM-DD date`);
  if ((expectedStatus === "reviewed" || expectedStatus === "tested") && /no automated coverage/i.test(source)) {
    fail(`${relativePath} is marked ${expectedStatus} but declares no automated coverage`);
  }
}

async function validateSkills(catalog) {
  const today = todayUtc();
  const nowMs = new Date(`${today}T00:00:00Z`).getTime();
  let markdownCount = 0;
  let scriptCount = 0;

  for (const skill of catalog.skills ?? []) {
    if (!skill?.slug) continue;
    const slug = skill.slug;
    const skillPath = path.join(root, slug, "SKILL.md");
    const files = [{ absolute: skillPath, relative: `${slug}/SKILL.md`, kind: "skill" }];
    try {
      const refsDir = path.join(root, slug, "references");
      for (const entry of await readdir(refsDir, { withFileTypes: true })) {
        if (entry.isFile() && entry.name.endsWith(".md")) {
          files.push({
            absolute: path.join(refsDir, entry.name),
            relative: `${slug}/references/${entry.name}`,
            kind: "reference",
          });
        }
      }
    } catch {
      // References are optional for the hub and small specialist skills.
    }

    const verification = [];
    for (const file of files) {
      markdownCount += 1;
      let text;
      try {
        text = await readFile(file.absolute, "utf8");
      } catch {
        fail(`${file.relative} is missing or unreadable`);
        continue;
      }
      const frontmatter = parseFrontmatter(text, file.relative);
      if (!frontmatter) continue;
      const reviewed = String(frontmatter.last_reviewed ?? "");
      if (!isIsoDate(reviewed)) {
        fail(`${file.relative} last_reviewed must be a real YYYY-MM-DD date`);
      } else {
        verification.push({ date: reviewed, file: file.relative });
      }
      if (file.kind === "skill") {
        if (frontmatter.name !== slug) fail(`${file.relative} frontmatter name must match catalog slug ${slug}`);
        if (typeof frontmatter.description !== "string" || !frontmatter.description.trim()) {
          fail(`${file.relative} needs a nonempty description`);
        }
      } else {
        const rawReadWhen = text.match(/^read_when: (.+)$/m)?.[1];
        let readWhenValid = false;
        try {
          readWhenValid = typeof JSON.parse(rawReadWhen ?? "") === "string";
        } catch {
          readWhenValid = false;
        }
        if (!readWhenValid || typeof frontmatter.read_when !== "string" || !frontmatter.read_when.trim()) {
          fail(`${file.relative} read_when must be a nonempty JSON-quoted string`);
        } else if (frontmatter.read_when.trim().endsWith(".")) {
          fail(`${file.relative} read_when must not end with a period`);
        }
      }

      if (file.kind === "skill") {
        const lineCount = text.endsWith("\n") ? text.split(/\r?\n/).length - 1 : text.split(/\r?\n/).length;
        const byteCount = Buffer.byteLength(text, "utf8");
        if (lineCount > 200 || byteCount > 16 * 1024) {
          warn(`${file.relative} is ${lineCount} lines/${byteCount} bytes; keep entry points lean and move branch detail into references`);
        }
      }
    }

    if (verification.length) {
      for (const item of verification) {
        const itemMs = new Date(`${item.date}T00:00:00Z`).getTime();
        if (itemMs > nowMs) fail(`${item.file} last_reviewed ${item.date} is in the future`);
      }
      verification.sort((a, b) => a.date.localeCompare(b.date));
      const oldest = verification[0];
      const oldestMs = new Date(`${oldest.date}T00:00:00Z`).getTime();
      const ageDays = Math.floor((nowMs - oldestMs) / DAY_MS);
      if (ageDays >= 0) {
        const maxAgeDays = skill.risk === "critical" ? 120 : 180;
        if (ageDays > maxAgeDays) {
          fail(
            `expired ${skill.risk} skill ${slug}: oldest guidance verification is ${oldest.file} at ${oldest.date} ` +
              `(${ageDays} days old; REVIEW_POLICY.md limit ${maxAgeDays})`,
          );
        }
      }
    }

    const scriptsDir = path.join(root, slug, "scripts");
    let diskScripts = [];
    try {
      diskScripts = (await readdir(scriptsDir)).filter((name) => name.endsWith(".lua")).sort();
    } catch {
      diskScripts = [];
    }
    const catalogFiles = (skill.examples?.files ?? []).map((file) => file.path).sort();
    const catalogScripts = catalogFiles.map((file) => path.posix.basename(file));
    if (JSON.stringify(diskScripts) !== JSON.stringify(catalogScripts)) {
      fail(`${slug} catalog example file list [${catalogScripts.join(", ")}] does not match scripts/ [${diskScripts.join(", ")}]`);
    }

    const statuses = (skill.examples?.files ?? []).map((file) => file.status).filter((status) => SCRIPT_STATUSES.has(status));
    if (statuses.length) {
      const aggregate = statuses.reduce((lowest, status) => (STATUS_RANK[status] < STATUS_RANK[lowest] ? status : lowest), statuses[0]);
      if (skill.examples?.status !== aggregate) {
        fail(`${slug} examples.status ${skill.examples?.status} should be conservative aggregate ${aggregate}`);
      }
    } else if (skill.examples?.status !== "none") {
      fail(`${slug} examples.status must be none when no script files are listed`);
    }

    for (const file of skill.examples?.files ?? []) {
      const relative = `${slug}/${file.path}`;
      let source;
      try {
        source = await readFile(path.join(root, relative), "utf8");
      } catch {
        fail(`${relative} is listed in catalog.json but missing`);
        continue;
      }
      scriptCount += 1;
      validateMaturityHeader(relative, source, file.status);
      checkDeprecation(relative, source);
    }

    try {
      const testsDir = path.join(root, slug, "tests");
      for (const name of await readdir(testsDir)) {
        if (!name.endsWith(".lua")) continue;
        const relative = `${slug}/tests/${name}`;
        checkDeprecation(relative, await readFile(path.join(testsDir, name), "utf8"));
      }
    } catch {
      // Regression tests are only required for behaviorally covered examples.
    }
  }

  try {
    const rootTestsDir = path.join(root, "tests");
    for (const name of await readdir(rootTestsDir)) {
      if (!name.endsWith(".lua")) continue;
      const relative = `tests/${name}`;
      checkDeprecation(relative, await readFile(path.join(rootTestsDir, name), "utf8"));
    }
  } catch {
    // The shared Studio runner is optional for documentation-only branches.
  }

  return { markdownCount, scriptCount };
}

function runNodeCheck(label, script, args = []) {
  const result = spawnSync(process.execPath, [path.join(root, script), ...args], {
    cwd: root,
    encoding: "utf8",
  });
  const output = [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
  if (result.status !== 0) {
    fail(`${label} failed${output ? `:\n${output}` : ""}`);
    return false;
  }
  if (output) console.log(output);
  return true;
}

const catalog = await readJson("catalog.json");
if (catalog) validateCatalog(catalog);

const manifest = await readJson("skills.sh.json");
const manifestSchema = await readJson("schemas/skills.sh.schema.json");
if (manifest && manifestSchema) {
  const schemaErrors = [];
  validateJsonSchema(manifestSchema, manifest, "skills.sh.json", schemaErrors);
  for (const error of schemaErrors) fail(`skills.sh.json schema violation: ${error}`);
}

let counts = { markdownCount: 0, scriptCount: 0 };
if (catalog?.skills) counts = await validateSkills(catalog);

runNodeCheck("catalog artifact synchronization check", "scripts/generate-catalog-artifacts.mjs", ["--check"]);
runNodeCheck("hub/reference routing check", "scripts/check-hub-refs.mjs");

for (const warning of warnings) console.error(`Content validation warning: ${warning}`);
if (errors.length) {
  console.error(`Content validation failed with ${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(
  `Content validation passed: ${catalog.skills.length} skills, ${counts.markdownCount} guidance files, ` +
    `${counts.scriptCount} example scripts; generated artifacts and routing synchronized.`,
);
