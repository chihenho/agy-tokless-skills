[English](./README.md) | 简体中文

# agy-tokless-skills

把 [daoif/tokless](https://github.com/daoif/tokless) 中最实用的两大核心能力（**离线账单体检 `token-audit`** 与 **代码骨架/符号切片 `code-skeleton`**）封装为零外部依赖、零常驻上下文消耗的 Antigravity 技能包，默认放入 `~/.gemini/skill-vault/`，配合 [agy-skill-router](https://github.com/chihenho/agy-skill-router) 的 Hook 体系按需自动路由调用。

## 为什么只把 1 和 2 做成 Vault Skill？

- **0 常驻上下文税**：不注入常驻 `rules/AGENTS.md` 和全局描述；放在 `~/.gemini/skill-vault/` 后，日常闲聊或简单改代码 **0 token 额外开销**，只在提问命中“查账单/缓存断层”或“看大仓骨架/符号切片”时才由 `agy-skill-router` 触发加载。
- **0 读文件阻塞延迟**：不挂载 `PreToolUse` 同步子进程钩子，保留 Antigravity 原生 `read_file` 零延迟体验。
- **内置成本止损规则**：`code-skeleton` 明确约定“冷启动扫陌生大目录 / >500~800 行大文件 / 符号切片”时才用；高水位长会话查小文件时直接 `read_file` 或搜索定位，避免多跑一轮 `run_command` 反而多烧全量 `Cache Read`。

## 包含技能

1. **`token-audit`**（`skills/token-audit/`）：封装 `agy-audit`，0 模型 Token 离线解剖 Antigravity 会话账单（`list` / `session latest` / `compare` / `project`），定位 Top 5 滚雪球膨胀步、模型切换/短窗口 TTL 缓存断层、自动压缩节点与 MCP 空载税。
2. **`code-skeleton`**（`skills/code-skeleton/`）：封装 `repo-skeleton`，支持 `--map` 全仓鸟瞰、目录/单文件 `[L起-L止]` 语法骨架提取以及抗行号漂移 `--symbol` 符号切片（JS/TS、Vue/Svelte、Python、Go、Rust、Java、Kotlin、C/C++、C#、Markdown）。

## 快速安装

### 方式 1：发给其他客户端的 Antigravity 自动安装（推荐）

在新电脑或另一台客户端（需已安装 **Node.js >= 18** 和 **Git**）直接把下面这段话发给 Antigravity：

```text
请帮我安装并验证 https://github.com/chihenho/agy-tokless-skills ：
1. 将仓库克隆到 ~/.gemini/antigravity/scratch/agy-tokless-skills（若已存在则 git pull --ff-only）；
2. 运行 `node install.mjs` 将 `token-audit` 和 `code-skeleton` 安装到 `~/.gemini/skill-vault/` 并刷新 `agy-skill-router` 索引；
3. 运行 `node --test test/smoke.test.mjs` 与 `agy-skill-router` 的 `audit` / `test` 校验两个技能状态健康且路由正常。
```

### 方式 2：手动命令行安装

```bash
git clone https://github.com/chihenho/agy-tokless-skills.git ~/.gemini/antigravity/scratch/agy-tokless-skills
cd ~/.gemini/antigravity/scratch/agy-tokless-skills

# 默认模式：安装到 ~/.gemini/skill-vault/（配合 agy-skill-router 实现 0 常驻开销）
node install.mjs

# 若未使用 agy-skill-router：安装到 ~/.gemini/config/skills/
node install.mjs --mode installed

# 一键卸载
node install.mjs --uninstall
```

`install.mjs` 会自动检测本机是否安装了 `agy-skill-router` 并立即刷新索引缓存（在 Windows PowerShell 下直接调用 `node`，不依赖被执行策略拦截的 `npx.ps1`）。

## 同步上游更新

运行时脚本直接取自 `daoif/tokless`（MIT 协议）且保留原始目录结构。如需拉取上游新增的语言解析器或审计校准逻辑（不会覆盖本地 `SKILL.md`）：

```bash
node sync-upstream.mjs
node install.mjs
```

## 开源协议与致谢

- 技能封装、安装器、测试与说明文档：[MIT](./LICENSE) © 2026 chihenho。
- 内置运行时工具（`agy-audit`、`repo-skeleton`）：[MIT](./THIRD_PARTY_NOTICES.md)，源自 [daoif/tokless](https://github.com/daoif/tokless)。
