<div align="center">

![csdn-auto-ops banner](assets/banner.svg)

# csdn-auto-ops

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org/)
[![Release](https://img.shields.io/badge/release-v0.3.0-blue.svg)](https://github.com/CYQ111999/csdn-auto-ops/releases)
[![SkillHub](https://img.shields.io/badge/SkillHub-%E4%B8%80%E9%94%AE%E5%AE%89%E8%A3%85-6366f1?style=flat-square)](https://skillhub.cn/skills/csdn-auto-ops)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](#一键部署)
[![Stars](https://img.shields.io/github/stars/CYQ111999/csdn-auto-ops?style=social)](https://github.com/CYQ111999/csdn-auto-ops/stargazers)

> **告诉它你的账号和创作方向，然后永远不用再管 CSDN。**
>
> An autonomous agent that learns to run your CSDN blog — writes, publishes, organizes, promotes by performance, and improves itself from real data.

**零第三方依赖** · Node 22+ · 本地 Chrome CDP · AES-256-GCM 凭据加密 · 写操作默认 dry-run

[快速开始](#一键部署) · [工作原理](#工作原理) · [能力矩阵](#能力矩阵) · [路线图与认领](ROADMAP.md) · [邀请贡献者](COMMUNITY.md)

</div>

---

## 为什么不是又一个「自动发布脚本」

普通脚本每天要人下命令，且 forever 用同一套策略。这个 agent **自己经营、自己学习**：

| 维度 | 自动发布脚本 | csdn-auto-ops |
|---|---|---|
| 使用者每天的活 | 选稿、下命令、盯数据 | **无** |
| 选题 | 人工定或固定轮换 | 按学习权重采样，避开近 10 篇重复 |
| 专栏归类 | 人工指定 | 从题材→专栏映射自动建专栏、自动归类 |
| 流量券 | 手动投 / 固定时间投 | 热度分排序，只投高于基线的近期新文，临期优先 |
| 策略进化 | 无 | 收藏率 lift → 指数加权更新题材/标题/标签/时段 |
| 凭据 | 明文 cookie / 第三方托管 | 本地 AES-256-GCM vault，密钥 0600，不出机 |
| 误发风险 | 无闸门 | 所有写操作 dry-run 默认，`--yes` 才落地 |

## 工作原理

```mermaid
flowchart LR
    A["一次性配置<br/>账号 + 方向"] --> B["brain<br/>按学习权重选题"]
    B --> C["宿主 AI<br/>按 brief 自动写文"]
    C --> D["publish<br/>建专栏 / 归类 / 发文"]
    D --> E["engage + metrics<br/>互动 + 抓真实热度"]
    E --> F["promote<br/>按热度投券"]
    F --> G["learn<br/>更新策略权重"]
    G --> B
```

一次循环 = 两条命令。Agent 上下文只读末行 `RESULT=`，不读页面 HTML。

## 能力矩阵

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

更多运行示例见 [SHOWCASE.md](SHOWCASE.md)。

## 一键部署

```bash
git clone https://github.com/CYQ111999/csdn-auto-ops.git
cd csdn-auto-ops
# Windows PowerShell: .\install\install.ps1
# macOS / Linux / Git Bash: bash install/install.sh
```

**SkillHub / WorkBuddy 市场**：在 WorkBuddy 技能市场搜索「CSDN 自主经营 Agent」，或一行命令安装：

```bash
skillhub install csdn-auto-ops --dir ~/.workbuddy/skills/
```

在 WorkBuddy / Claude Code 里：

> 用 csdn-auto-ops 帮我打理 CSDN 账号

Agent 一次性问清账号 / 方向 / 专栏映射 / 链接 / 路径，答完写私有配置。**之后不再问你任何问题。**

启动常驻 Chrome（首次扫码登录），设置每天定时任务（详见 `references/automation.md`）。从那天起，账号自己经营。

启动 Chrome 的统一入口（Windows / macOS / Linux 通用，读取 `config.local.json` 的 `paths.chrome_path`）：

```bash
node scripts/start-chrome.mjs
```

## 安全与边界

- 密码走 AES-256-GCM 加密的 `private/vault.bin`，密钥文件 0600；永不进配置、stdout、对话。
- 所有私有数据（`config.local.json` / `private/` / `memory/` / `data/`）全部 gitignore。
- 不自动过验证码、不刷量、不发站外链接。命中风控立刻停。
- 支持 `node scripts/vault.mjs forget` 一键清除凭据。
- 自动化操作属灰色地带，风险自负。详见 `references/security.md`、`references/compliance.md`、`SECURITY.md`。

## Token 经济性

脚本封装所有浏览器操作，Agent 只读末行 `RESULT=`；调试走 stderr；SKILL.md 只做路由。每日运营约 6 行结果，不读页面 HTML。细节见 `references/architecture.md`。

## 目录结构

```
csdn-auto-ops/
├── SKILL.md                 # 路由 + 铁律（唯一必读）
├── scripts/                 # 零依赖 CDP 脚本
│   ├── cdp.mjs / vault.mjs / auth.mjs / onboard.mjs
│   ├── brain.mjs / learn.mjs / metrics.mjs
│   ├── publish.mjs / engage.mjs / promote.mjs / run-cycle.mjs
│   └── doctor.mjs / start-chrome.*
├── references/              # 按需加载，不一次读完
├── assets/                  # 示例配置 + banner
├── install/                 # 一键安装
├── ROADMAP.md               # 可认领的功能分支
├── COMMUNITY.md             # 邀请贡献者 / 大佬
└── private/, memory/, data/ # 运行时生成，gitignore
```

## 路线图 / 邀请

路线图上的每一项都是**可认领的功能分支**，带验收标准与 owner 槽位：[ROADMAP.md](ROADMAP.md)。

想以 Reviewer / Advisor / Feature Owner 身份参与：[COMMUNITY.md](COMMUNITY.md)。贡献规范：[CONTRIBUTING.md](CONTRIBUTING.md)。

> 这是一个新项目，首批贡献者会在 README 与 Release Notes 永久署名。给个 **Star** 就是最好的第一份支持。

## License

MIT — 见 [LICENSE](LICENSE)。
