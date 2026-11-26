import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInstaller } from "../install.mjs";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

function parseFrontmatter(raw) {
  const norm = raw.replace(/\r\n/g, "\n");
  const m = norm.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  assert.ok(m, "SKILL.md must start with YAML frontmatter");
  const fields = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return { fields, body: m[2] };
}

test("both SKILL.md files have valid frontmatter, Antigravity adaptation, and intact relative links", () => {
  const badMarkers = /\b(deprecated|obsolete|do not use|legacy only)\b|已废弃|已过时|不建议使用/i;
  const foreignMarkers = /~\/\.cursor\/rules\/|\.cursor\/rules\/|\bAskQuestion\b|\bTodoWrite\b|\bBugbot\b/;

  for (const skillName of ["token-audit", "code-skeleton"]) {
    const skillDir = join(REPO_ROOT, "skills", skillName);
    const skillPath = join(skillDir, "SKILL.md");
    assert.ok(existsSync(skillPath), `Missing ${skillPath}`);

    const raw = readFileSync(skillPath, "utf8");
    const { fields, body } = parseFrontmatter(raw);
    assert.equal(fields.name, skillName);
    assert.ok(fields.description && fields.description.length >= 20);
    assert.ok(fields.tags && fields.tags.startsWith("[") && fields.tags.endsWith("]"));
    assert.match(body, /\bAntigravity\b/i);
    assert.equal(badMarkers.test(raw), false, `${skillName} should not trigger deprecated markers`);
    assert.equal(foreignMarkers.test(raw), false, `${skillName} should not contain foreign harness tools`);

    for (const [, href] of body.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const clean = href.replace(/[#?].*$/, "").trim();
      if (!clean || /^[a-z][a-z0-9+.-]*:/i.test(clean)) continue;
      assert.ok(existsSync(resolve(skillDir, clean)), `${skillName} broken link: ${clean}`);
    }
  }
});

test("vendored repo-skeleton CLI extracts file skeleton, directory map, and symbol slice", () => {
  const cliPath = join(REPO_ROOT, "skills", "code-skeleton", "scripts", "repo-skeleton", "cli.js");
  assert.ok(existsSync(cliPath), "repo-skeleton/cli.js must exist");

  const fileRes = spawnSync(process.execPath, [cliPath, join(REPO_ROOT, "install.mjs")], {
    encoding: "utf8",
  });
  assert.equal(fileRes.status, 0, fileRes.stderr);
  assert.match(fileRes.stdout, /runInstaller/);

  const mapRes = spawnSync(process.execPath, [cliPath, REPO_ROOT, "--map"], {
    encoding: "utf8",
  });
  assert.equal(mapRes.status, 0, mapRes.stderr);
  assert.match(mapRes.stdout, /install\.mjs/);

  const sliceRes = spawnSync(
    process.execPath,
    [cliPath, join(REPO_ROOT, "install.mjs"), "--symbol", "parseArgs", "--line-numbers"],
    { encoding: "utf8" }
  );
  assert.equal(sliceRes.status, 0, sliceRes.stderr);
  assert.match(sliceRes.stdout, /export function parseArgs/);
});

test("vendored agy-audit CLI audits project static overhead cleanly", () => {
  const cliPath = join(REPO_ROOT, "skills", "token-audit", "scripts", "agy-audit", "cli.js");
  assert.ok(existsSync(cliPath), "agy-audit/cli.js must exist");

  const projRes = spawnSync(process.execPath, [cliPath, "project", REPO_ROOT], {
    encoding: "utf8",
  });
  assert.equal(projRes.status, 0, projRes.stderr);
  assert.ok(projRes.stdout.trim().length > 0);
});

test("install.mjs installs and uninstalls cleanly without touching sibling folders", () => {
  const tmpRoot = mkdtempSync(join(tmpdir(), "agy-tokless-install-"));
  const siblingDir = join(tmpRoot, "keep-me-intact");
  mkdirSync(siblingDir, { recursive: true });
  writeFileSync(join(siblingDir, "SKILL.md"), "---\nname: keep-me-intact\ndescription: keep\n---\n", "utf8");

  try {
    const installRes = runInstaller(["--target", tmpRoot], {
      skipRouterRefresh: true,
      silent: true,
    });
    assert.deepEqual(installRes.installed, ["token-audit", "code-skeleton"]);
    assert.ok(existsSync(join(tmpRoot, "token-audit", "scripts", "agy-audit", "cli.js")));
    assert.ok(existsSync(join(tmpRoot, "code-skeleton", "scripts", "repo-skeleton", "cli.js")));
    assert.ok(existsSync(join(siblingDir, "SKILL.md")));

    const uninstallRes = runInstaller(["--target", tmpRoot, "--uninstall"], {
      skipRouterRefresh: true,
      silent: true,
    });
    assert.deepEqual(uninstallRes.removed, ["token-audit", "code-skeleton"]);
    assert.equal(existsSync(join(tmpRoot, "token-audit")), false);
    assert.equal(existsSync(join(tmpRoot, "code-skeleton")), false);
    assert.ok(existsSync(join(siblingDir, "SKILL.md")));
  } finally {
    rmSync(tmpRoot, { recursive: true, force: true });
  }
});
