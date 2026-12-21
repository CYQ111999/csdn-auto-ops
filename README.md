# csdn-auto-ops

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](#一键部署3-步)

> **通用 CSDN 博客全托管运营 Agent Skill。** 首轮对话确认你的账号与文章方向，之后每天一条命令完成发文、点赞收藏、投券、评论、三连私信自动回链接、数据复盘。
>
> Hands-free CSDN blog operations for AI agents. Account-agnostic, token-efficient, zero dependencies.

**零第三方依赖** · Node 22+ · 直连本地 Chrome CDP（9222）· 写操作默认 dry-run · 私有配置永不外传

---

## 为什么做这个

CSDN 没有开放发布 API（对非浏览器客户端返回 HTTP 521），只能驱动真实浏览器。但把「读 DOM → 判断 → 下一步」放进 Agent 对话里，每天烧掉上万 token，还容易因为重读资料断网漏发。

这套 skill 把确定性操作封进脚本：Agent 只看一条命令和一行 `RESULT=`，单次每日运营上下文 **≤ 800 tokens**。账号方向、专栏、标签、回复链接全部由首轮对话写入私有配置，**不绑定任何特定账号** —— Java 后端、Python 数据、前端、算法号都能用。

```mermaid
flowchart LR
    A["每天一句话<br/>帮我打理 CSDN"] --> B["SKILL.md<br/>路由 + 门禁"]
    B --> C["Node 脚本<br/>直连 Chrome CDP"]
    C --> D["CSDN 真实页面<br/>发文 / 互动 / 私信"]
    D --> E["末行 RESULT=<br/>仅 1 行进 Agent 上下文"]
```

| 维度 | 纯 Agent 逐 eval | csdn-auto-ops |
|---|---|---|
| 每日上下文 | 10k+ tokens / 20+ 轮往返 | **≤ 800 tokens / 6 行结果** |
| 断网续跑 | 重读全部资料，19 分钟零操作 | 读 state 一行，从断点续 |
| 账号适配 | 硬编码在自己账号上 | 首轮对话配置，任意方向 |
| 误发风险 | 高（无闸门） | 写操作默认 dry-run，`--yes` 才落地 |
| 登录态 | 交给第三方 | 本地浏览器 profile，不出本机 |

## 能力

| 功能 | 状态 | 脚本 |
|---|---|---|
| 首轮对话配置（账号 / 方向 / 专栏 / 链接） | [x] | `onboard.mjs` |
| 环境自检 / 登录检查 | [x] | `doctor.mjs` |
| **自己点赞 + 收藏** | [x] | `self-like.mjs` |
| **三连私信自动回链接** | [x] | `dm-reply.mjs` |
| 发文 / 备稿 / 投券 / 评论 / 回填 / 一条龙 | [ ] 骨架 | `publish/prepare/coupon/comment/metrics/daily.mjs` |

> `[ ]` = 骨架占位，接口与已落地脚本一致，需在你的账号上首跑校准选择器。**欢迎 PR 补齐**（见 `CONTRIBUTING.md`）。

## 适合谁 / 不适合谁

**适合**：有原创技术博客、想让 agent 代劳日常互动与私信回复；关心 token 成本；不想把 cookie 或登录态交给任何第三方服务。

**不适合**：想刷量、批量群发、自动过验证码 —— 这些一律不做，见 `references/compliance.md`。

---

## 一键部署（3 步）

### 1. 装 skill

```bash
git clone https://github.com/CYQ111999/csdn-auto-ops.git
cd csdn-auto-ops
# Windows PowerShell:
.\install\install.ps1
# 或 macOS / Linux / Git Bash:
bash install/install.sh
```

安装脚本把整个目录复制到 `~/.workbuddy/skills/csdn-auto-ops/`（WorkBuddy / Claude Code 兼容的 skill 位置）。

### 2. 首轮对话（在 WorkBuddy 里）

> 用 csdn-auto-ops 帮我打理 CSDN 账号

Agent 会问 6 个问题：用户名 / 文章方向 / 专栏 / 排期 / 回复链接 / 本机路径。答完自动写 `config.local.json`，**之后不再重复问**。站外链接自动过滤，只留 `blog.csdn.net`。

### 3. 启动常驻 Chrome

双击 `scripts/start-chrome.bat`（Windows），或运行 `scripts/start-chrome.sh`。首次需在弹出的 Chrome 里扫码登录 CSDN。

```bash
node scripts/doctor.mjs
# RESULT=DOCTOR ok=1  => 就绪
```

## 用法示例

```bash
# 给自己刚发的文章点赞收藏（dry-run 预览）
node scripts/self-like.mjs latest
# 真正执行
node scripts/self-like.mjs latest --yes

# 三连私信自动回链接（先 dry-run 看将回给谁）
node scripts/dm-reply.mjs
# 真正发送（每个命令只看末行 RESULT=）
node scripts/dm-reply.mjs --yes
```

## Token 经济性

详见 `references/token-budget.md`。核心：脚本封装浏览器操作，Agent 只读末行结果；调试输出走 stderr；SKILL.md 只做路由，细节按需加载。

| 操作 | 旧（逐 eval） | 本 skill |
|---|---|---|
| 每日运营 | 20+ 次模型往返 | 6 行 `RESULT=` |
| 私信回复 | 每轮读页面 HTML | 1 行结果 |
| 断网重续 | 19 分钟零操作 | 1 行 state |

## 合规与风险（必读）

- 只用于你自己的原创内容，遵守 CSDN 用户协议。
- **不自动过验证码**、**不刷量**、**不发站外链接 / 联系方式**。
- 私信有 24h 陌生人上限（5 个），脚本内置去重与随机间隔，命中拦截立刻停。
- 私信发出不可撤回，脚本默认 dry-run，加 `--yes` 才发送。
- 自动化操作属灰色地带，风险自负。详见 `references/compliance.md`。

## 目录结构

```
csdn-auto-ops/
├── SKILL.md                  # 路由 + 门禁 + 铁律（唯一必读）
├── config.local.json         # 私有配置（gitignore，绝不提交）
├── references/               # 按需加载，不一次读完
│   ├── onboarding.md / token-budget.md / compliance.md
│   └── selectors.md / workflows.md / commands.md
├── scripts/                  # 零依赖 CDP 脚本
│   ├── cdp.mjs / doctor.mjs / onboard.mjs
│   ├── self-like.mjs / dm-reply.mjs
│   └── start-chrome.bat / start-chrome.sh
├── assets/config.example.json
└── install/install.ps1 / install.sh
```

## 路线图

- [ ] 补齐 `publish / prepare / coupon / comment / metrics / daily` 骨架脚本
- [ ] 多账号切换
- [ ] 英文文档与更多平台适配

## 贡献

欢迎 PR 补齐骨架脚本、适配 CSDN 改版选择器、加新功能。要求：stdout 只输出一行 `RESULT=`、写操作默认 dry-run、附脱敏后的真实运行结果。详见 `CONTRIBUTING.md`。

如果这个项目帮你省了时间，给个 **Star** 就是最好的支持。

## License

MIT — 见 [LICENSE](LICENSE)。
