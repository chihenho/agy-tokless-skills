English | [简体中文](./README.zh-CN.md)

# agy-tokless-skills

Zero-dependency, zero-constant-context Antigravity skills packaging the two highest-value capabilities from [daoif/tokless](https://github.com/daoif/tokless) (`token-audit` and `code-skeleton`), designed to live in `~/.gemini/skill-vault/` and be routed on demand by [agy-skill-router](https://github.com/chihenho/agy-skill-router).

## Why Package Only These Two as Vault Skills?

- **Zero always-on context tax**: Installing the full upstream plugin loads `rules/AGENTS.md` (~1K tokens) and skill descriptions into every conversation turn—even casual chat or small edits. Putting `token-audit` and `code-skeleton` into `~/.gemini/skill-vault/` keeps per-turn prompt overhead at **0 tokens** until needed.
- **Zero `PreToolUse` `read_file` latency**: Antigravity already bounds `read_file` at 800 lines / 46KB; skipping the synchronous Node hook avoids ~100ms process-spawn overhead on file reads.
- **Cost-aware skeleton guidance**: `code-skeleton` encodes when to extract skeletons (unfamiliar medium/large directories, >500–800 line files, symbol slicing) and when to skip (small files in deep high-context turns where an extra `run_command` round-trip costs more in `Cache Read`).

## Included Skills

1. **`token-audit`** (`skills/token-audit/`): Wraps `agy-audit` for offline 0-token auditing of Antigravity sessions (`list`, `session latest`, `compare`, `project`), surfacing Top 5 snowball bloat steps, Prefix Cache cliffs (model-switch vs. idle TTL), auto-compactions, and MCP base tax.
2. **`code-skeleton`** (`skills/code-skeleton/`): Wraps `repo-skeleton` for fast multi-language `[Lstart-Lend]` skeleton extraction, `--map` bird's-eye views, and drift-resistant `--symbol` slicing (JS/TS, Vue/Svelte, Python, Go, Rust, Java, Kotlin, C/C++, C#, Markdown).

## Quick Start

### Option 1: Let Antigravity Install It (Copy-Paste on Any Machine)

Send this prompt to Antigravity (requires **Node.js >= 18** and **Git**):

```text
Please install https://github.com/chihenho/agy-tokless-skills:
Clone it to ~/.gemini/antigravity/scratch/agy-tokless-skills (or git pull --ff-only if present), run `node install.mjs`, verify `token-audit` and `code-skeleton` pass `agy-skill-router` audit and routing tests, and summarize the result.
```

### Option 2: Manual CLI Install

```bash
git clone https://github.com/chihenho/agy-tokless-skills.git ~/.gemini/antigravity/scratch/agy-tokless-skills
cd ~/.gemini/antigravity/scratch/agy-tokless-skills

# Recommended: install into ~/.gemini/skill-vault/ (0 per-turn context with agy-skill-router)
node install.mjs

# Alternative (if you do NOT use agy-skill-router): install directly into ~/.gemini/config/skills/
node install.mjs --mode installed

# Uninstall cleanly
node install.mjs --uninstall
```

`install.mjs` automatically refreshes the `agy-skill-router` index when installed.

## Syncing Upstream Parser & Auditor Updates

The bundled runtime scripts under `skills/*/scripts/` are vendored unmodified from `daoif/tokless` (MIT). To pull newer upstream language parsers or auditor calibrations without overwriting `SKILL.md`:

```bash
node sync-upstream.mjs
node install.mjs
```

## License & Attribution

- Wrapper, installer, tests, and Antigravity skill definitions: [MIT](./LICENSE) © 2026 chihenho.
- Vendored runtime tools (`agy-audit`, `repo-skeleton`): [MIT](./THIRD_PARTY_NOTICES.md) from [daoif/tokless](https://github.com/daoif/tokless).
