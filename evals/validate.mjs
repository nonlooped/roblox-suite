#!/usr/bin/env node
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateResponse, hashText, validateTaskSet } from "./lib/evaluate.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const errors = [];

async function readTaskSet(relativePath) {
  let source;
  try {
    source = await readFile(path.join(root, relativePath), "utf8");
  } catch (error) {
    errors.push(`evals/${relativePath} is unreadable: ${error.message}`);
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch (error) {
    errors.push(`evals/${relativePath} is invalid JSON: ${error.message}`);
    return null;
  }
  errors.push(...validateTaskSet(parsed, `evals/${relativePath}`));
  return { relativePath, source, parsed, hash: hashText(source) };
}

const taskSets = new Map();
function addTaskSet(taskSet) {
  if (taskSet && !taskSets.has(taskSet.hash)) taskSets.set(taskSet.hash, taskSet);
}

const current = await readTaskSet("tasks.json");
addTaskSet(current);

let archivedEntries = [];
try {
  archivedEntries = await readdir(path.join(root, "tasksets"), { withFileTypes: true });
} catch {
  errors.push("evals/tasksets is missing; archive immutable task definitions before changing tasks.json");
}
for (const entry of archivedEntries) {
  if (entry.isFile() && entry.name.endsWith(".json")) {
    addTaskSet(await readTaskSet(path.posix.join("tasksets", entry.name)));
  }
}

let runEntries = [];
try {
  runEntries = await readdir(path.join(root, "runs"), { withFileTypes: true });
} catch {
  errors.push("evals/runs is missing or unreadable");
}

for (const entry of runEntries) {
  if (!entry.isDirectory()) continue;
  const runName = entry.name;
  const run = path.join(root, "runs", runName);
  let metadata;
  let report;
  try {
    metadata = JSON.parse(await readFile(path.join(run, "metadata.json"), "utf8"));
    report = JSON.parse(await readFile(path.join(run, "report.json"), "utf8"));
  } catch (error) {
    errors.push(`${runName} metadata/report is unreadable: ${error.message}`);
    continue;
  }

  const taskSet = taskSets.get(metadata.task_sha256);
  if (!taskSet) {
    errors.push(`${runName} metadata references unknown task hash ${metadata.task_sha256}; archive that task set under evals/tasksets/`);
    continue;
  }
  if (report.task_sha256 !== metadata.task_sha256) errors.push(`${runName} report task hash does not match metadata`);
  for (const field of ["run_id", "agent", "model", "commit", "protocol", "tool_access", "suite_context_sha256"]) {
    if (!metadata[field]) errors.push(`${runName} metadata is missing ${field}`);
    if (report[field] !== metadata[field]) errors.push(`${runName} report metadata does not match ${field}`);
  }
  if (report.suite_enabled !== metadata.suite_enabled) {
    errors.push(`${runName} report metadata does not match suite_enabled`);
  }

  const tasks = taskSet.parsed.tasks;
  const ids = new Set(tasks.map((task) => task.id));
  const reportedResults = new Map((report.results ?? []).map((result) => [result.id, result]));
  let passed = 0;
  for (const task of tasks) {
    const responsePath = path.join(run, "responses", `${task.id}.md`);
    try {
      const response = await readFile(responsePath, "utf8");
      const failures = evaluateResponse(task, response, taskSet.parsed.schema_version);
      const expectedPassed = failures.length === 0;
      const result = reportedResults.get(task.id);
      if (!result) {
        errors.push(`${runName} report is missing result ${task.id}`);
        continue;
      }
      if (result.response_sha256 !== hashText(response)) {
        errors.push(`${runName} report has a stale response hash for ${task.id}`);
      }
      if (result.passed !== expectedPassed || JSON.stringify(result.failures) !== JSON.stringify(failures)) {
        errors.push(`${runName} report has stale checks for ${task.id} using ${taskSet.relativePath}`);
      }
      if (expectedPassed) passed += 1;
    } catch {
      errors.push(`${runName} is missing response ${task.id}`);
    }
  }
  if (reportedResults.size !== ids.size) errors.push(`${runName} report result count does not match tasks`);
  if (report.passed !== passed || report.total !== ids.size || report.pass_rate !== passed / ids.size) {
    errors.push(`${runName} report summary is stale`);
  }
}

if (errors.length) {
  console.error(`Evaluation validation failed:\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`Evaluation validation passed for ${current.parsed.tasks.length} current tasks and ${taskSets.size} task set version(s).`);
