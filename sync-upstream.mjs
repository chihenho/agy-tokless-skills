#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const UPSTREAM_REPO = "https://github.com/daoif/tokless.git";
const UPSTREAM_BRANCH = "main";

function runGit(args, cwd) {
  return spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function parseArgs(argv) {
  const opts = {
    repo: UPSTREAM_REPO,
    branch: UPSTREAM_BRANCH,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--repo" && argv[i + 1]) {
      opts.repo = argv[i + 1];
      i += 1;
    } else if (arg === "--branch" && argv[i + 1]) {
      opts.branch = argv[i + 1];
      i += 1;
    } else if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: node sync-upstream.mjs [--repo <git-url>] [--branch <branch>]\n" +
          "Vendors tools/agy-audit and tools/repo-skeleton from daoif/tokless without touching SKILL.md."
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const tmpBase = mkdtempSync(join(tmpdir(), "agy-tokless-sync-"));
  const cloneDir = join(tmpBase, "upstream");

  try {
    let res = runGit(
      ["clone", "--depth", "1", "--branch", opts.branch, "--filter=blob:none", "--sparse", opts.repo, cloneDir],
      tmpBase
    );
    if (res.status === 0) {
      const sparseRes = runGit(
        ["sparse-checkout", "set", "tools/agy-audit", "tools/repo-skeleton", "package.json", "LICENSE"],
        cloneDir
      );
      if (sparseRes.status !== 0) {
        rmSync(cloneDir, { recursive: true, force: true });
        res = runGit(["clone", "--depth", "1", "--branch", opts.branch, opts.repo, cloneDir], tmpBase);
      }
    } else {
      res = runGit(["clone", "--depth", "1", "--branch", opts.branch, opts.repo, cloneDir], tmpBase);
    }

    if (res.status !== 0) {
      throw new Error(`Failed to clone ${opts.repo} (${opts.branch}): ${(res.stderr || "").trim()}`);
    }

    const srcAudit = join(cloneDir, "tools", "agy-audit");
    const srcSkeleton = join(cloneDir, "tools", "repo-skeleton");
    const srcPkg = join(cloneDir, "package.json");

    if (!existsSync(join(srcAudit, "cli.js"))) {
      throw new Error("Upstream tools/agy-audit/cli.js not found after clone.");
    }
    if (!existsSync(join(srcSkeleton, "cli.js"))) {
      throw new Error("Upstream tools/repo-skeleton/cli.js not found after clone.");
    }

    const destAudit = join(REPO_ROOT, "skills", "token-audit", "scripts", "agy-audit");
    const destSkeleton = join(REPO_ROOT, "skills", "code-skeleton", "scripts", "repo-skeleton");

    mkdirSync(dirname(destAudit), { recursive: true });
    mkdirSync(dirname(destSkeleton), { recursive: true });

    rmSync(destAudit, { recursive: true, force: true });
    cpSync(srcAudit, destAudit, { recursive: true });
    writeFileSync(join(dirname(destAudit), "package.json"), '{\n  "type": "commonjs"\n}\n', "utf8");

    rmSync(destSkeleton, { recursive: true, force: true });
    cpSync(srcSkeleton, destSkeleton, { recursive: true });
    writeFileSync(join(dirname(destSkeleton), "package.json"), '{\n  "type": "commonjs"\n}\n', "utf8");

    const upstreamPkg = existsSync(srcPkg)
      ? JSON.parse(readFileSync(srcPkg, "utf8"))
      : {};
    const revRes = runGit(["rev-parse", "HEAD"], cloneDir);
    const commit = revRes.status === 0 ? revRes.stdout.trim() : "";

    const metadata = {
      repo: opts.repo,
      branch: opts.branch,
      version: upstreamPkg.version || "unknown",
      commit,
      syncedAt: new Date().toISOString(),
    };

    writeFileSync(
      join(REPO_ROOT, "UPSTREAM.json"),
      `${JSON.stringify(metadata, null, 2)}\n`,
      "utf8"
    );

    console.log(
      `Synced daoif/tokless v${metadata.version} (${metadata.commit.slice(0, 7)}) into vendored skill scripts.`
    );
  } finally {
    rmSync(tmpBase, { recursive: true, force: true });
  }
}

main();
