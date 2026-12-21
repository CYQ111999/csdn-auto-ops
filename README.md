# csdn-auto-ops

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](#一键部署)

> **告诉它你的账号和创作方向，然后永远不用再管 CSDN。**
>
> An autonomous agent that learns to run your CSDN blog: it writes, publishes, organizes, promotes by performance, and improves itself from real data.

**零第三方依赖** · Node 22+ · 直连本地 Chrome CDP · 凭据 AES-256-GCM 加密 · 写操作默认 dry-run

---

## 它和「自动发布脚本」的根本区别

普通脚本每天要人下命令。这个 agent **自己经营**：

1. **你只配一次**：账号密码 + 创作方向 + 专栏映射 + 回复链接
2. **之后每天自动**：登录 → 选题 → 写文 → 发文 → 建专栏归类 → 自点赞收藏 → 三连私信回链 → 抓热度 → 按热度投券 → 学习
3. **越跑越懂你**：每轮用真实收藏率更新题材/标题/标签/时段权重，下一篇按学到的权重选题

```mermaid
flowchart LR
    A["一次配置<br/>账号+方向"] --> B["brain<br/>按学习权重选题"]
    B --> C["你的 AI<br/>自动写文"]
    C --> D["publish<br/>建专栏/归类/发文"]
    D --> E["engage + metrics<br/>互动 + 抓真实热度"]
    E --> F["promote<br/>按热度投券"]
    F --> G["learn<br/>更新策略权重"]
    G --> B
```

## 能力

| 环节 | 实现 | 脚本 |
|---|---|---|
| 自动登录 / 会话保活 | 密码加密存 vault，失效自动重登 | `auth.mjs` `vault.mjs` |
| 自主选题 | 按学习权重采样，避开近 10 篇重复题材 | `brain.mjs` |
| 自动写文 | agent 按 brief 生成草稿（任意模型） | 宿主 Agent |
| 自动发文 | 自动建专栏 → 归类 → 导入 Markdown → 渲染门禁 → 标签/封面/摘要 → 发布 | `publish.mjs` |
| 自动互动 | 自己点赞收藏 + 三连私信回链 | `engage.mjs` |
| 数据驱动投券 | 热度分排序，只投高于基线的近期新文，临期优先 | `promote.mjs` |
| 自我学习 | 收藏率 lift → 指数加权更新策略 | `learn.mjs` |
| 编排 / 托管 | 每天两步，WorkBuddy automation 定时 | `run-cycle.mjs` |

## 一键部署

```bash
git clone https://github.com/CYQ111999/csdn-auto-ops.git
cd csdn-auto-ops
# Windows PowerShell: .\install\install.ps1
# macOS / Linux / Git Bash: bash install/install.sh
```

在 WorkBuddy 里：

> 用 csdn-auto-ops 帮我打理 CSDN 账号

Agent 一次性问清账号 / 方向 / 专栏映射 / 链接 / 路径，答完写私有配置。**之后不再问你任何问题。**

启动常驻 Chrome（首次扫码登录），然后设置每天定时任务（详见 `references/automation.md`）。从那天起，账号自己经营。

## 安全

- 密码走 AES-256-GCM 加密的 `private/vault.bin`，密钥文件 0600；永不进配置、stdout、对话。
- 所有私有数据（`config.local.json` / `private/` / `memory/` / `data/`）全部 gitignore。
- 不自动过验证码、不刷量、不发站外链接。命中风控立刻停。
- 支持 `node scripts/vault.mjs forget` 一键清除凭据。

详见 `references/security.md` 与 `references/compliance.md`。

## Token 经济性

脚本封装所有浏览器操作，Agent 只读末行 `RESULT=`；调试走 stderr；SKILL.md 只做路由。每日运营约 6 行结果，不读页面 HTML。

## 目录结构

```
csdn-auto-ops/
├── SKILL.md                 # 路由 + 铁律（唯一必读）
├── scripts/
│   ├── cdp.mjs / vault.mjs / auth.mjs / onboard.mjs
│   ├── brain.mjs / learn.mjs / metrics.mjs
│   ├── publish.mjs / engage.mjs / promote.mjs / run-cycle.mjs
│   └── doctor.mjs / start-chrome.*
├── references/              # 按需加载
│   ├── onboarding.md / architecture.md / learning-loop.md
│   ├── security.md / automation.md / selectors.md / compliance.md
├── assets/config.example.json
├── install/install.ps1 / install.sh
└── private/, memory/, data/ # 运行时生成，gitignore
```

## 路线图

- [ ] 文章页选择器随 CSDN 改版自动适配
- [ ] 多账号并行经营
- [ ] 学习算法加入标题 A/B 与封面点击率
- [ ] 英文文档

## 贡献

欢迎 PR：补选择器、改进学习算法、加平台适配。要求 stdout 只输出一行 `RESULT=`、写操作默认 dry-run、附脱敏的真实运行结果。详见 `CONTRIBUTING.md`。

如果它帮你省了心力，给个 **Star**。

## License

MIT — 见 [LICENSE](LICENSE)。
