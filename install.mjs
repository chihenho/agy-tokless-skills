#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const SKILL_NAMES = ["token-audit", "code-skeleton"];

function getDefaultVaultDir() {
  return join(homedir(), ".gemini", "skill-vault");
}

function getDefaultInstalledDir() {
  return join(homedir(), ".gemini", "config", "skills");
}

function getRouterCliPath() {
  return join(homedir(), ".gemini", "config", "plugins", "agy-skill-router", "src", "cli.mjs");
}

function printHelp() {
  console.log(
    "Usage: node install.mjs [--mode vault|installed] [--target <dir>] [--uninstall]\n" +
      "  --mode vault       Install into ~/.gemini/skill-vault (default; 0-token off-prompt for agy-skill-router)\n" +
      "  --mode installed   Install into ~/.gemini/config/skills (for Antigravity without agy-skill-router)\n" +
      "  --target <dir>     Install into a custom directory (overrides --mode)\n" +
      "  --uninstall        Remove token-audit and code-skeleton from the target directory"
  );
}

export function parseArgs(argv) {
  const opts = {
    mode: "vault",
    target: null,
    uninstall: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--uninstall") {
      opts.uninstall = true;
    } else if (arg === "--mode" && argv[i + 1]) {
      opts.mode = argv[i + 1].trim().toLowerCase();
      i += 1;
    } else if (arg.startsWith("--mode=")) {
      opts.mode = arg.slice("--mode=".length).trim().toLowerCase();
    } else if (arg === "--target" && argv[i + 1]) {
      opts.target = resolve(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith("--target=")) {
      opts.target = resolve(arg.slice("--target=".length));
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (opts.mode !== "vault" && opts.mode !== "installed") {
    throw new Error(`Unsupported --mode "${opts.mode}". Use "vault" or "installed".`);
  }

  return opts;
}

export function resolveTargetDir(opts) {
  if (opts.target) return opts.target;
  return opts.mode === "installed" ? getDefaultInstalledDir() : getDefaultVaultDir();
}

function refreshRouterIndexIfPresent(routerCliPath) {
  if (!existsSync(routerCliPath)) {
    return { refreshed: false, reason: "agy-skill-router not detected" };
  }
  const res = spawnSync(process.execPath, [routerCliPath, "index"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (res.status !== 0) {
    return {
      refreshed: false,
      reason: (res.stderr || res.stdout || `exit ${res.status}`).trim(),
    };
  }
  return { refreshed: true, summary: (res.stdout || "").trim() };
}

export function runInstaller(argv = process.argv.slice(2), overrides = {}) {
  const opts = parseArgs(argv);
  if (opts.help) {
    printHelp();
    return { help: true };
  }

  const targetDir = overrides.targetDir || resolveTargetDir(opts);
  const routerCliPath = overrides.routerCliPath ?? getRouterCliPath();
  const skipRouterRefresh = Boolean(overrides.skipRouterRefresh);
  const silent = Boolean(overrides.silent);

  if (opts.uninstall) {
    const removed = [];
    for (const name of SKILL_NAMES) {
      const dest = join(targetDir, name);
      if (existsSync(dest)) {
        rmSync(dest, { recursive: true, force: true });
        removed.push(name);
      }
    }
    const routerStatus = skipRouterRefresh
      ? { refreshed: false, reason: "skipped" }
      : refreshRouterIndexIfPresent(routerCliPath);

    if (!silent) {
      console.log(`\n=== agy-tokless-skills uninstalled ===`);
      console.log(`Target  : ${targetDir}`);
      console.log(`Removed : ${removed.length > 0 ? removed.join(", ") : "none (not installed)"}`);
      if (routerStatus.refreshed) {
        console.log(`Router  : index refreshed`);
      }
    }
    return { action: "uninstall", targetDir, removed, routerStatus };
  }

  mkdirSync(targetDir, { recursive: true });

  if (!opts.target && opts.mode === "vault") {
    const readmeTxt = join(targetDir, "README.txt");
    if (!existsSync(readmeTxt)) {
      writeFileSync(
        readmeTxt,
        "Place off-prompt skill folders (<skill-name>/SKILL.md) here so agy-skill-router discovers and routes them without loading their descriptions into every turn.\n",
        "utf8"
      );
    }
  }

  const installed = [];
  for (const name of SKILL_NAMES) {
    const src = join(REPO_ROOT, "skills", name);
    if (!existsSync(join(src, "SKILL.md"))) {
      throw new Error(`Missing source skill at ${src}`);
    }
    const dest = join(targetDir, name);
    rmSync(dest, { recursive: true, force: true });
    cpSync(src, dest, { recursive: true });
    installed.push(name);
  }

  const routerStatus = skipRouterRefresh
    ? { refreshed: false, reason: "skipped" }
    : refreshRouterIndexIfPresent(routerCliPath);

  if (!silent) {
    console.log(`\n=== agy-tokless-skills installed ===`);
    console.log(`Mode     : ${opts.target ? "custom" : opts.mode}`);
    console.log(`Target   : ${targetDir}`);
    console.log(`Skills   : ${installed.join(", ")}`);
    if (routerStatus.refreshed) {
      console.log(`Router   : ${routerStatus.summary.split(/\r?\n/)[0]}`);
    } else if (!skipRouterRefresh) {
      console.log(`Router   : skipped (${routerStatus.reason})`);
    }
  }

  return { action: "install", targetDir, installed, routerStatus };
}

const isEntry =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntry) {
  try {
    runInstaller(process.argv.slice(2));
  } catch (err) {
    console.error(`[agy-tokless-skills] ${err.message}`);
    process.exit(1);
  }
}
