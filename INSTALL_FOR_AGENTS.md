# Installing `agy-tokless-skills` for Antigravity

When a user asks you to install `https://github.com/chihenho/agy-tokless-skills` (or `agy-tokless-skills`), follow these steps:

1. **Check prerequisites**: Verify `git` and `node` (>= 18) are available.
2. **Clone or pull**:
   - Target repo path: `~/.gemini/antigravity/scratch/agy-tokless-skills`
   - If `.git` exists there, run `git pull --ff-only`; otherwise run `git clone https://github.com/chihenho/agy-tokless-skills.git` into that directory.
3. **Install skills**:
   - If `~/.gemini/config/plugins/agy-skill-router` is installed (default/recommended), run `node install.mjs` (installs `token-audit` and `code-skeleton` into `~/.gemini/skill-vault/` and refreshes the `agy-skill-router` index).
   - If `agy-skill-router` is NOT installed, ask or default to `node install.mjs --mode installed` so Antigravity discovers them in `~/.gemini/config/skills/`.
4. **Verify**:
   - Run `node --test test/smoke.test.mjs` inside the repo.
   - If `agy-skill-router` is installed, run:
     - `node ~/.gemini/config/plugins/agy-skill-router/src/cli.mjs audit`
     - `node ~/.gemini/config/plugins/agy-skill-router/src/cli.mjs test "查一下最近会话的 token 账单和缓存断层"`
     - `node ~/.gemini/config/plugins/agy-skill-router/src/cli.mjs test "提取这个大仓库的代码骨架和目录地图"`
   - Confirm both `token-audit` and `code-skeleton` appear healthy (`vault`) and route cleanly.
5. **Reply to user**:
   - Report installed skill paths, upstream `daoif/tokless` version from `UPSTREAM.json`, test pass status, and `agy-skill-router` routing status.
