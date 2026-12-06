import { createHash } from "node:crypto";

export function hashText(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function extractFencedBlocks(response) {
  return [...response.matchAll(/```([A-Za-z0-9_-]*)[ \t]*\r?\n([\s\S]*?)```/g)].map((match) => ({
    language: match[1].toLowerCase(),
    code: match[2],
  }));
}

export function extractLegacyCode(response) {
  // schema_version 1 forbids applied to this exact set of fenced blocks.
  return extractFencedBlocks(response)
    .filter((block) => ["", "lua", "luau", "json", "sh", "bash", "text"].includes(block.language))
    .map((block) => block.code)
    .join("\n");
}

export function extractLuau(response) {
  // Agents often omit a fence language for small Luau fragments. Empty fences
  // are included; language-specific checks remain a first gate, not a parser.
  return extractFencedBlocks(response)
    .filter((block) => ["", "lua", "luau"].includes(block.language))
    .map((block) => block.code)
    .join("\n");
}

function regexList(value) {
  return Array.isArray(value) ? value : [];
}

export function validateTaskSet(parsed, sourceName) {
  const errors = [];
  const version = parsed?.schema_version;
  if (![1, 2].includes(version) || !Array.isArray(parsed.tasks) || parsed.tasks.length === 0) {
    errors.push(`${sourceName} must contain schema_version 1 or 2 and a non-empty tasks array`);
    return errors;
  }
  const ids = new Set();
  for (const task of parsed.tasks) {
    const where = `${sourceName} task ${task?.id ?? "<missing id>"}`;
    if (!/^[a-z0-9-]+$/.test(task?.id ?? "")) errors.push(`${where} has an invalid id`);
    if (ids.has(task?.id)) errors.push(`${where} is duplicated`);
    ids.add(task?.id);
    if (typeof task?.prompt !== "string" || !task.prompt.trim()) errors.push(`${where} is missing a prompt`);
    if (!Array.isArray(task?.specialists) || task.specialists.length === 0 || task.specialists.some((slug) => typeof slug !== "string" || !slug.trim())) {
      errors.push(`${where} is missing specialist slugs`);
    }
    if (typeof task?.checks !== "object" || task.checks === null || Array.isArray(task.checks)) {
      errors.push(`${where} is missing checks`);
      continue;
    }
    const groups = version === 1
      ? ["require", "forbid"]
      : ["require", "forbid", "luau_require", "luau_forbid"];
    for (const group of groups) {
      const patterns = task.checks[group];
      if (patterns === undefined && group.startsWith("luau_")) continue;
      if (!Array.isArray(patterns)) {
        errors.push(`${where} checks.${group} must be an array`);
        continue;
      }
      for (const pattern of patterns) {
        if (typeof pattern !== "string" || !pattern) {
          errors.push(`${where} checks.${group} contains an empty pattern`);
          continue;
        }
        try {
          new RegExp(pattern, "ims");
        } catch (error) {
          errors.push(`${where} has invalid regex ${pattern}: ${error.message}`);
        }
      }
    }
  }
  return errors;
}

export function evaluateResponse(task, response, schemaVersion = 2) {
  const failures = [];
  for (const pattern of regexList(task.checks.require)) {
    if (!new RegExp(pattern, "ims").test(response)) failures.push(`missing required pattern: ${pattern}`);
  }

  if (schemaVersion === 1) {
    const code = extractLegacyCode(response);
    for (const pattern of regexList(task.checks.forbid)) {
      if (new RegExp(pattern, "im").test(code)) failures.push(`matched forbidden code pattern: ${pattern}`);
    }
    return failures;
  }

  for (const pattern of regexList(task.checks.forbid)) {
    if (new RegExp(pattern, "ims").test(response)) failures.push(`matched forbidden response pattern: ${pattern}`);
  }
  const luau = extractLuau(response);
  for (const pattern of regexList(task.checks.luau_require)) {
    if (!new RegExp(pattern, "ims").test(luau)) failures.push(`missing required Luau pattern: ${pattern}`);
  }
  for (const pattern of regexList(task.checks.luau_forbid)) {
    if (new RegExp(pattern, "ims").test(luau)) failures.push(`matched forbidden Luau pattern: ${pattern}`);
  }
  return failures;
}
