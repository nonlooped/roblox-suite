#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateResponse, hashText, validateTaskSet } from "./lib/evaluate.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const runDir = path.resolve(process.argv[2] ?? "");
if (!process.argv[2]) {
  console.error("usage: node evals/check.mjs evals/runs/<run-id>");
  process.exit(2);
}
const taskSource = await readFile(path.join(root, "tasks.json"), "utf8");
const taskSet = JSON.parse(taskSource);
const taskSetErrors = validateTaskSet(taskSet, "evals/tasks.json");
if (taskSetErrors.length) {
  console.error(`Task validation failed:\n- ${taskSetErrors.join("\n- ")}`);
  process.exit(2);
}
const metadata = JSON.parse(await readFile(path.join(runDir, "metadata.json"), "utf8"));
const currentTaskHash = hashText(taskSource);
if (metadata.task_sha256 !== currentTaskHash) {
  console.error(
    `metadata task_sha256 ${metadata.task_sha256 ?? "<missing>"} does not match evals/tasks.json ${currentTaskHash}`,
  );
  process.exit(2);
}
const results = [];

for (const task of taskSet.tasks) {
  const responsePath = path.join(runDir, "responses", `${task.id}.md`);
  let response = "";
  try {
    response = await readFile(responsePath, "utf8");
  } catch {
    results.push({ id: task.id, passed: false, failures: ["missing response"] });
    continue;
  }
  const failures = evaluateResponse(task, response, taskSet.schema_version);
  results.push({
    id: task.id,
    passed: failures.length === 0,
    failures,
    response_sha256: hashText(response),
  });
}

const passed = results.filter((result) => result.passed).length;
const report = {
  schema_version: 1,
  ...metadata,
  passed,
  total: results.length,
  pass_rate: results.length ? passed / results.length : 0,
  results,
};
await writeFile(path.join(runDir, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
const markdown = [
  `# Evaluation: ${metadata.run_id}`,
  "",
  `- Agent: ${metadata.agent}`,
  `- Model: ${metadata.model}`,
  `- Suite enabled: ${metadata.suite_enabled}`,
  `- Commit: ${metadata.commit}`,
  `- Score: **${passed}/${results.length}**`,
  "",
  "| Task | Result | Machine-check failures |",
  "| --- | --- | --- |",
  ...results.map((result) => `| ${result.id} | ${result.passed ? "pass" : "fail"} | ${result.failures.join("; ") || "—"} |`),
  "",
  "> Pattern checks are a reproducible first gate, not proof of runtime correctness. Critical tasks also require human and Roblox integration review.",
  "",
].join("\n");
await writeFile(path.join(runDir, "REPORT.md"), markdown);
console.log(`${metadata.run_id}: ${passed}/${results.length}`);
process.exitCode = passed === results.length ? 0 : 1;
