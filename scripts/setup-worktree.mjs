// Prepares a new worktree: copies the main checkout's local env files, then installs dependencies.
// T3 Code runs it through t3.json and sets T3CODE_PROJECT_ROOT to the main checkout.
import { execFileSync, spawnSync } from "node:child_process";
import { constants, copyFileSync, existsSync, mkdirSync, readdirSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const worktree = realpathSync(resolve(import.meta.dirname, ".."));
if (!process.env.T3CODE_PROJECT_ROOT) {
  console.error("T3CODE_PROJECT_ROOT is not set. Set it to the main checkout's path.");
  process.exit(1);
}
const root = realpathSync(process.env.T3CODE_PROJECT_ROOT);

const skipped = new Set([
  ".git",
  "node_modules",
  "target",
  "dist",
  "build",
  "out",
  "vendor",
  "scratch",
  ".venv",
]);
const isEnvFile = (name) =>
  /^\.(env|dev\.vars)(\.|$)/.test(name) && !/\.(example|sample|template)$/.test(name);

function* envFiles(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isFile() && isEnvFile(entry.name)) yield path;
    // Links are not followed. A folder with its own .git is another repository or worktree.
    else if (entry.isDirectory() && !skipped.has(entry.name) && !existsSync(join(path, ".git")))
      yield* envFiles(path);
  }
}

if (root !== worktree) {
  let found = 0;
  for (const source of envFiles(root)) {
    const file = relative(root, source);
    const target = join(worktree, file);
    found++;
    mkdirSync(dirname(target), { recursive: true });
    try {
      copyFileSync(source, target, constants.COPYFILE_EXCL);
      console.log(`Copied ${file}`);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      console.log(`Kept the existing ${file}`);
    }
  }
  if (found === 0) console.log("The main checkout has no env files to copy.");
}

const installers = {
  "bun.lock": ["bun", "install", "--frozen-lockfile"],
  "bun.lockb": ["bun", "install", "--frozen-lockfile"],
  "pnpm-lock.yaml": ["pnpm", "install", "--frozen-lockfile"],
  "package-lock.json": ["npm", "ci"],
  "yarn.lock": ["yarn", "install", "--immutable"],
  "Cargo.lock": ["cargo", "fetch", "--locked"],
};
const works = (command) =>
  spawnSync(`${command} --version`, { cwd: worktree, shell: true, stdio: "ignore" }).status === 0;

// Only committed lockfiles count, and one covers every folder below it.
const lockfiles = execFileSync(
  "git",
  ["ls-files", "-z", ...Object.keys(installers).map((name) => `:(glob)**/${name}`)],
  {
    cwd: worktree,
    encoding: "utf8",
  },
)
  .split("\0")
  .filter(Boolean)
  .sort((a, b) => a.split("/").length - b.split("/").length);
const done = [];
for (const lockfile of lockfiles) {
  const folder = dirname(lockfile);
  const [tool, ...args] = installers[lockfile.split("/").at(-1)];
  const kind = tool === "cargo" ? "cargo" : "node";
  if (
    done.some(
      (d) =>
        d.kind === kind && (d.folder === "." || folder === d.folder || folder.startsWith(`${d.folder}/`)),
    )
  )
    continue;
  done.push({ kind, folder });
  // Corepack comes with Node and can run pnpm and yarn when they aren't installed.
  const command = (tool === "pnpm" || tool === "yarn") && !works(tool) ? `corepack ${tool}` : tool;
  const line = [command, ...args].join(" ");
  console.log(`Running "${line}" in ${folder}`);
  // The shell finds .cmd shims on Windows. No part of the command comes from outside this file.
  const { status } = spawnSync(line, {
    cwd: join(worktree, folder),
    shell: true,
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
  });
  if (status !== 0) process.exit(status ?? 1);
}
console.log("Worktree is ready.");
