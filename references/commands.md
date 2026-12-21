# 命令参数全集

统一前缀：`node <skill>/scripts/<脚本>`。所有脚本 stdout 只输出一行 `RESULT=...`，错误也是 `RESULT=... FAIL=...`，退出码 0（方便 Agent 只读末行）。

| 脚本 | 参数 | 例子 |
|---|---|---|
| `onboard.mjs` | `--profile '<json>'` | 见 onboarding.md |
| `doctor.mjs` | 无 | `node scripts/doctor.mjs` |
| `self-like.mjs` | `<articleId\|latest> [--yes]` | `node scripts/self-like.mjs latest --yes` |
| `dm-reply.mjs` | `[--limit N] [--yes]` | `node scripts/dm-reply.mjs --limit 5 --yes` |
| `publish.mjs` | `<aid> <专栏名> [--yes]` | 占位骨架，待目标账号校准 |
| `prepare.mjs` | `NEW <md> <封面> <标题> <摘要> <tag...> [--yes]` | 同上 |
| `coupon.mjs` | `[<关键词> <券数>] [--yes]` | 同上 |
| `comment.mjs` | `[<条数>] [--yes]` | 同上 |
| `metrics.mjs` | 无 | 同上 |
| `daily.mjs` | 无 | 同上 |

## 扩展脚本

`publish/prepare/coupon/comment/metrics/daily` 为**骨架占位**，实现方式与本仓库已落地的 `self-like.mjs` / `dm-reply.mjs` 一致（cdp.mjs + waitFor + 末行 RESULT）。欢迎 PR 补齐你账号上的实测选择器。每个 PR 请附：脚本 + 一段真实运行的 `RESULT=` 末行（脱敏）+ 选择器来源页面。
