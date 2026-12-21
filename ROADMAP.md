# 路线图 · 功能分支认领表

> 每一项都是**可认领的功能分支**。认领即拿到该分支的 owner 署名，合并后进 Release Notes 与 `CONTRIBUTORS` 致谢。
>
> 认领方式：在对应 Issue 评论 `/claim`，或按 [COMMUNITY.md](COMMUNITY.md) 的模板开 PR。维护者 24h 内响应。

## 认领状态图例

- 🟢 可认领（无 owner）
- 🟡 进行中（有 owner）
- ✅ 已合并
- ⏸️ 暂缓（需先解决前置项）

---

## A. 稳定性 / 兼容性（最高优先，最适合首次贡献）

| 分支 | 做什么 | 验收标准 | 难度 | 状态 |
|---|---|---|---|---|
| `feat/selector-sync` | 选择器随 CSDN 改版自动适配 | 提供 selectors 版本化配置 + 过期告警；`references/selectors.md` 记录改版日期 | 中 | 🟢 |
| `feat/dryrun-diff` | dry-run 时输出「将要执行的具体动作」而非仅计数 | 每条写脚本 dry-run 打印目标元素/文本（脱敏），不落地 | 低 | 🟢 |
| `feat/retry-policy` | 统一失败重试：同一操作最多 1 次，风控不重试 | 所有脚本共用 `cdp.mjs` 的 `retryOnce()`；测试覆盖 | 低 | 🟢 |
| `fix/captcha-guard` | 命中滑块/安全验证时统一停并落状态行 | 任一脚本检测到验证码 → `RESULT=... FAIL=CAPTCHA`，浏览器不关 | 低 | 🟢 |

## B. 学习能力增强

| 分支 | 做什么 | 验收标准 | 难度 | 状态 |
|---|---|---|---|---|
| `feat/ab-title` | 标题 A/B：同题材不同标题对比收藏率 | `learn.mjs` 输出 title_pattern 细分权重；样本 < 3 跳过 | 中 | 🟢 |
| `feat/cover-ctr` | 封面点击率纳入权重 | 抓封面曝光/点击，写入 `memory/strategy.json` 的 cover 维度 | 中 | 🟢 |
| `feat/decay-weight` | 权重时间衰减（旧数据降权） | 指数衰减半衰期可配；离线测试证明近期样本权重更高 | 中 | 🟢 |
| `feat/backtest` | 用历史数据回测策略优于固定策略 | 提供 `scripts/backtest.mjs`，输出 baseline vs learned 对比 | 高 | 🟢 |

## C. 经营能力扩展

| 分支 | 做什么 | 验收标准 | 难度 | 状态 |
|---|---|---|---|---|
| `feat/multi-account` | 多账号并行经营 | `config.local.json` 支持 accounts 数组，彼此 vault/memory 隔离 | 高 | 🟢 |
| `feat/comment-ops` | 自动评论维护（今日新文优先，5-8 条上限） | `engage.mjs` 增 comment 子命令，含信息量校验、广告过滤 | 中 | 🟢 |
| `feat/coupon-expiry` | 临期券优先 + 券数核验 | `promote.mjs` 读有效期，投后核验券数 -1 且推广记录新增 | 中 | 🟢 |
| `feat/old-article-iterate` | 旧文迭代（不批量改，单篇按数据触发） | 仅高收藏低阅读文章改标题；推广中文不动 | 高 | 🟢 |

## D. 部署 / 生态

| 分支 | 做什么 | 验收标准 | 难度 | 状态 |
|---|---|---|---|---|
| `feat/i18n-en` | 英文 README / SKILL.md / 核心 references | 中英对照，命令示例不翻译 | 低 | 🟢 |
| `feat/docker` | Docker 化常驻 Chrome + CDP | `docker compose up` 一条命令起浏览器；凭据 volume 隔离 | 中 | 🟢 |
| `feat/github-action` | GitHub Action 定时跑 run-cycle | 提供 action.yml；密钥走 secrets，不外泄 | 中 | 🟢 |
| `feat/obsidian-sync` | 草稿/策略同步到 Obsidian 库 | 双向同步，冲突不覆盖 | 低 | 🟢 |

---

## 认领流程

1. 选上面一项 🟢 分支，或开 Issue 提新分支（用 `功能分支提案` 模板）。
2. 在 Issue 评论 `/claim @你的用户名`，写明预计交付范围。
3. 维护者 24h 内置为 🟡 并回 `LGTM,分支归你`。
4. 从 `main` 切分支，命名严格用表里的名字（如 `feat/ab-title`）。
5. 按 [CONTRIBUTING.md](CONTRIBUTING.md) 提交 PR，附脱敏 `RESULT=` 与验证页面版本。
6. 合并后进 `CHANGELOG.md` + Release Notes + `COMMUNITY.md` 致谢墙。

**分支所有权规则**：认领后 7 天无进展自动释放（评论说明可延期一次）。不代写、不抢分支。
