---
name: token-audit
tags: [token, audit, billing, cache-cliff, compaction, mcp-tax, 账单, 消耗, 缓存断层, 额度, 烧钱]
description: "Offline 0-token Antigravity session bill & Prefix Cache cliff auditor: inspect top bloat steps, model-switch cache breaks, auto-compaction checkpoints, A/B session compare, and project AGENTS.md/MCP static cost. 离线零消耗审计会话 Token 账单、缓存断层、最烧钱步骤与 MCP 底座开销。"
---

# Token & Cache-Cliff Auditor (Antigravity)

Offline, zero-model-token analyzer powered by [cli.js](./scripts/agy-audit/cli.js) (vendored from `daoif/tokless`). Reads local Antigravity transcripts (`transcript_full.jsonl` / `transcript.jsonl`), session databases, and workspace configs without sending anything to an LLM.

## Locating the CLI

Resolve `cli.js` relative to this `SKILL.md` folder (`./scripts/agy-audit/cli.js`):

- **Windows (PowerShell)**:
  ```powershell
  $auditCli = "$env:USERPROFILE\.gemini\skill-vault\token-audit\scripts\agy-audit\cli.js"
  if (-not (Test-Path $auditCli)) { $auditCli = "$env:USERPROFILE\.gemini\config\skills\token-audit\scripts\agy-audit\cli.js" }
  ```
- **macOS / Linux (bash / zsh)**:
  ```bash
  AUDIT_CLI="$HOME/.gemini/skill-vault/token-audit/scripts/agy-audit/cli.js"
  [ -f "$AUDIT_CLI" ] || AUDIT_CLI="$HOME/.gemini/config/skills/token-audit/scripts/agy-audit/cli.js"
  ```

Always invoke via `node` directly (avoids Windows PowerShell ExecutionPolicy blocks on `npx.ps1`).

## Core Commands

1. **List recent sessions** (`app`, `cli`, `ide`, or `all`):
   - PowerShell: `node $auditCli list --source all --limit 10`
   - POSIX: `node "$AUDIT_CLI" list --source all --limit 10`
2. **Audit a session** (`latest`, `latest~1`, short ID prefix, or `.jsonl` path):
   - PowerShell: `node $auditCli session latest`
   - POSIX: `node "$AUDIT_CLI" session latest`
   - Surfaces: Input / Output / Cache Read totals, Cache Hit Rate, Top 5 snowball bloat steps (`output × remainingPlannerSteps`), Prefix Cache cliffs (model-switch vs. idle TTL vs. short-window eviction), `CHECKPOINT` auto-compactions, slowest steps, and mounted vs. invoked MCP tax.
3. **Compare two sessions (A/B diff)**:
   - PowerShell: `node $auditCli compare latest~1 latest`
   - POSIX: `node "$AUDIT_CLI" compare latest~1 latest`
4. **Audit project static overhead** (`AGENTS.md`, `GEMINI.md`, rules, skills, MCP configs):
   - PowerShell: `node $auditCli project <project-dir>`
   - POSIX: `node "$AUDIT_CLI" project <project-dir>`

## Reporting Guidelines

- Report root causes concisely with exact numbers from CLI output:
  1. **Snowball bloat**: which `read_file` or `run_command` step bloated early and multiplied across remaining turns.
  2. **Cache cliffs**: distinguish cross-model switches (`model_switch`), >50m TTL expiration (`idle_ttl_expired`), ~5m short-window eviction (`short_idle_cache_evicted`), and compaction checkpoints.
  3. **MCP base tax**: note that `audit project` estimates an eager-schema upper bound (`1,500`–`3,000` tokens/step) from static config files, whereas `audit session` inspects the session DB to distinguish Lazy vs. Eager MCP servers accurately.
