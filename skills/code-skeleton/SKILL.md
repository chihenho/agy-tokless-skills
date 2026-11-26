---
name: code-skeleton
tags: [skeleton, slice, repo-map, symbols, ast, 代码骨架, 符号切片, 目录地图, 大文件, 函数签名]
description: "Zero-dependency multi-language code skeleton extractor and drift-resistant symbol slicer for Antigravity: generate compact [Lstart-Lend] maps, directory overviews, and exact symbol slices for unfamiliar codebases and large files. 提取多语言代码骨架、目录地图与按符号精准切片源码。"
---

# Code Skeleton & Symbol Slicer (Antigravity)

Zero-dependency lexical/syntax skeletonizer powered by [cli.js](./scripts/repo-skeleton/cli.js) (vendored from `daoif/tokless`). Extracts class/function/interface/macro/heading signatures with exact `[Lstart-Lend]` ranges or slices a single symbol directly.

## Cost-Aware Rules (When to Use vs. Skip)

- **USE** when:
  - Cold-starting exploration on an unfamiliar medium/large directory (`--depth 2` or `--map`) to replace 10+ blind directory/file reads with one map.
  - Navigating a large single file (`>500`–`800` lines) where you only need specific functions or sections.
  - Extracting a known symbol (`--symbol "Class.method" --line-numbers`) immune to concurrent line-number drift.
- **SKIP** when:
  - You are deep in a high-context session (`>60K` tokens) and only checking a small/medium file (`<400` lines) — an extra `run_command` round-trip triggers another full `Cache Read` that costs more than reading directly with `read_file`.
  - You already know the exact identifier or error string — a single `rg -n` search is faster.

## Locating the CLI

Resolve `cli.js` relative to this `SKILL.md` folder (`./scripts/repo-skeleton/cli.js`):

- **Windows (PowerShell)**:
  ```powershell
  $skelCli = "$env:USERPROFILE\.gemini\skill-vault\code-skeleton\scripts\repo-skeleton\cli.js"
  if (-not (Test-Path $skelCli)) { $skelCli = "$env:USERPROFILE\.gemini\config\skills\code-skeleton\scripts\repo-skeleton\cli.js" }
  ```
- **macOS / Linux (bash / zsh)**:
  ```bash
  SKEL_CLI="$HOME/.gemini/skill-vault/code-skeleton/scripts/repo-skeleton/cli.js"
  [ -f "$SKEL_CLI" ] || SKEL_CLI="$HOME/.gemini/config/skills/code-skeleton/scripts/repo-skeleton/cli.js"
  ```

Always invoke via `node` directly (avoids Windows PowerShell ExecutionPolicy blocks on `npx.ps1`).

## Core Commands & Workflow

1. **Repo bird's-eye map** (line & char counts across all supported files):
   - PowerShell: `node $skelCli <dir> --map`
   - POSIX: `node "$SKEL_CLI" <dir> --map`
2. **Directory skeleton** (signatures + `[Lstart-Lend]` ranges; auto-excludes `node_modules`, `.git`, `dist`, `build`, `target`, etc.):
   - PowerShell: `node $skelCli <dir> --depth 2` (optional `--exclude third_party`)
   - POSIX: `node "$SKEL_CLI" <dir> --depth 2`
3. **Single large file skeleton**:
   - PowerShell: `node $skelCli <file>`
   - POSIX: `node "$SKEL_CLI" <file>`
4. **Drift-resistant symbol slice** (function, `Class.method`, or Markdown heading; returns nearby candidates on miss):
   - PowerShell: `node $skelCli <file> --symbol "<Class.method>" --line-numbers`
   - POSIX: `node "$SKEL_CLI" <file> --symbol "<Class.method>" --line-numbers`
5. **Follow up with targeted read**: Use `[Lstart-Lend]` from the skeleton to call `read_file(Path, StartLine, EndLine)` on only the needed block.

## Supported Languages

JS/TS/JSX/TSX (`.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`), Vue/Svelte (`.vue`, `.svelte`), Python (`.py`), Go (`.go`), Rust (`.rs`), Java (`.java`), Kotlin (`.kt`, `.kts`), C/C++ (`.c`, `.h`, `.cpp`, `.hpp`, `.cc`, `.cxx`, `.hh`), C# (`.cs`), and Markdown (`.md`, `.mdx`).
